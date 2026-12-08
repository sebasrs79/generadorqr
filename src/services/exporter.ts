import { jsPDF } from 'jspdf';
import { svg2pdf } from 'svg2pdf.js';
import { compilePayload } from '../core/payloadBuilder';
import {
  generateComposedSvgMetrics,
  generatePureSvgString,
  generateRasterQrBlob,
  generateThumbnailQrBlob,
} from '../core/qrEngine';
import type {
  ExportFormat,
  ExportResolution,
  HistoryRecord,
  QRProjectState,
} from '../core/types';
import { saveHistoryRecord } from './storage';

export interface PdfIndividualOptions {
  sizeMm: number;
  marginMm: number;
}

export interface PdfPosterOptions {
  paper: 'a5' | 'a4';
  title: string;
  subtitleLines: string[];
}

export interface PdfStickersOptions {
  cols: number;
  rows: number;
  marginMm: number;
  showCutGuides: boolean;
}

export function triggerBrowserDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
}

export async function exportQrAndDownload(
  state: QRProjectState,
  format: ExportFormat,
  resolution: ExportResolution,
): Promise<{ fallbackBgApplied: boolean; fileName: string }> {
  const stamp = Date.now();
  if (format === 'svg') {
    const svgText = await generatePureSvgString(state, 1024);
    const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    const fileName = `codigo-qr-${stamp}.svg`;
    triggerBrowserDownload(blob, fileName);
    return { fallbackBgApplied: false, fileName };
  }

  const { blob, fallbackBgApplied } = await generateRasterQrBlob(state, format, resolution);
  const fileName = `codigo-qr-${resolution}px-${stamp}.${format}`;
  triggerBrowserDownload(blob, fileName);
  return { fallbackBgApplied, fileName };
}

export async function copyQrPngToClipboard(
  state: QRProjectState,
): Promise<'copied' | 'unsupported'> {
  if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
    return 'unsupported';
  }
  const { blob } = await generateRasterQrBlob(state, 'png', 1024);
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
  return 'copied';
}

export async function shareQrImage(
  state: QRProjectState,
): Promise<'shared' | 'unsupported' | 'cancelled'> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return 'unsupported';
  }
  const { blob } = await generateRasterQrBlob(state, 'png', 1024);
  const file = new File([blob], 'codigo-qr.png', { type: 'image/png' });
  const compiled = compilePayload(state.activeTab, state.tabData);

  if (typeof navigator.canShare === 'function' && !navigator.canShare({ files: [file] })) {
    return 'unsupported';
  }

  try {
    await navigator.share({
      title: compiled.summaryTitle,
      text: `Código QR generado con Generador QR Pro v3`,
      files: [file],
    });
    return 'shared';
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return 'cancelled';
    }
    return 'unsupported';
  }
}

export async function archiveStateToHistory(state: QRProjectState): Promise<HistoryRecord[]> {
  const compiled = compilePayload(state.activeTab, state.tabData);
  const thumbnailBlob = await generateThumbnailQrBlob(state);
  const record: HistoryRecord = {
    id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: Date.now(),
    title: compiled.summaryTitle,
    type: state.activeTab,
    thumbnailBlob,
    state: structuredClone(state),
  };
  return saveHistoryRecord(record);
}

function parseSvgElementForPdf(svgString: string): SVGElement {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgString, 'image/svg+xml');
  const root = doc.documentElement;
  if (!root || root.tagName.toLowerCase() !== 'svg') {
    throw new Error('No se pudo preparar el árbol SVG vectorial para PDF.');
  }
  return document.importNode(root, true) as unknown as SVGElement;
}

export function derivePosterDefaults(state: QRProjectState): { title: string; lines: string[] } {
  const t = state.activeTab;
  const d = state.tabData;

  if (t === 'wifi') {
    return {
      title: 'CONÉCTATE AL WI-FI',
      lines: [
        d.wifi.ssid ? `Red (SSID): ${d.wifi.ssid}` : 'Escanea para conectarte automáticamente',
        `Seguridad: ${d.wifi.encryption}${d.wifi.hidden ? ' (Red oculta)' : ''}`,
      ],
    };
  }
  if (t === 'bank') {
    const lines: string[] = [];
    if (d.bank.alias) lines.push(`Alias: ${d.bank.alias.toUpperCase()}`);
    if (d.bank.cbu) lines.push(`CBU/CVU: ${d.bank.cbu}`);
    if (d.bank.titular) lines.push(`Titular: ${d.bank.titular}`);
    if (d.bank.entity) lines.push(`Entidad: ${d.bank.entity}`);
    return {
      title: 'PAGÁ CON TRANSFERENCIA',
      lines: lines.length > 0 ? lines : ['Escanea el código para obtener los datos de cuenta'],
    };
  }
  if (t === 'whatsapp') {
    return {
      title: 'ESCRIBINOS POR WHATSAPP',
      lines: [
        d.whatsapp.phone
          ? `Teléfono: ${d.whatsapp.countryCode} ${d.whatsapp.phone}`
          : 'Escanea para iniciar un chat directo',
      ],
    };
  }
  if (t === 'vcard') {
    const fullName = [d.vcard.firstName, d.vcard.lastName].filter(Boolean).join(' ');
    const lines: string[] = [];
    if (d.vcard.company) lines.push(d.vcard.company);
    if (d.vcard.title) lines.push(d.vcard.title);
    if (d.vcard.phone) lines.push(`Tel: ${d.vcard.phone}`);
    if (d.vcard.email) lines.push(d.vcard.email);
    return {
      title: fullName || 'TARJETA DE CONTACTO',
      lines: lines.length > 0 ? lines : ['Escanea para agendar el contacto'],
    };
  }
  if (t === 'calendar') {
    return {
      title: d.calendar.summary || 'AGENDAR EVENTO',
      lines: [
        d.calendar.location ? `Lugar: ${d.calendar.location}` : '',
        d.calendar.startDateTime ? `Inicio: ${d.calendar.startDateTime.replace('T', ' ')}` : '',
      ].filter(Boolean),
    };
  }
  if (t === 'geo') {
    return {
      title: 'UBICACIÓN EN MAPA',
      lines: [
        d.geo.latitude && d.geo.longitude
          ? `Coordenadas: ${d.geo.latitude}, ${d.geo.longitude}`
          : 'Escanea para abrir en tu app de mapas',
      ],
    };
  }
  if (t === 'comms') {
    return {
      title: 'CONTACTO RÁPIDO',
      lines: [state.compiledPayload.slice(0, 80)],
    };
  }
  return {
    title: 'ESCANEA ESTE CÓDIGO QR',
    lines: [d.url.text.trim().slice(0, 72) || 'https://sebasrs79.github.io/generadorqr/'],
  };
}

/**
 * PDF Vectorial Mode 1: Individual QR with exact physical dimensions in millimeters.
 */
export async function buildPdfIndividualBlob(
  state: QRProjectState,
  options: PdfIndividualOptions,
): Promise<Blob> {
  const sizeMm = Math.min(200, Math.max(20, options.sizeMm));
  const marginMm = Math.min(20, Math.max(2, options.marginMm));

  const composed = await generateComposedSvgMetrics(state, 1024, false);
  const aspect = composed.height / composed.width;
  const qrHeightMm = Math.round(sizeMm * aspect * 100) / 100;
  const pageW = Math.round((sizeMm + marginMm * 2) * 100) / 100;
  const pageH = Math.round((qrHeightMm + marginMm * 2) * 100) / 100;

  const pdf = new jsPDF({
    orientation: pageW > pageH ? 'landscape' : 'portrait',
    unit: 'mm',
    format: [pageW, pageH],
    compress: true,
  });

  const svgEl = parseSvgElementForPdf(composed.svgString);
  await svg2pdf(svgEl, pdf, {
    x: marginMm,
    y: marginMm,
    width: sizeMm,
    height: qrHeightMm,
    loadExternalStyleSheets: false,
  });

  return pdf.output('blob');
}

/**
 * PDF Vectorial Mode 2: Printable Poster A5 or A4 (Title + Vector QR + Human-Readable Details).
 */
export async function buildPdfPosterBlob(
  state: QRProjectState,
  options: PdfPosterOptions,
): Promise<Blob> {
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: options.paper,
    compress: true,
  });

  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = options.paper === 'a5' ? 14 : 20;

  // Header Accent Bar
  pdf.setFillColor(15, 23, 42);
  pdf.rect(0, 0, pageW, options.paper === 'a5' ? 24 : 32, 'F');

  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(options.paper === 'a5' ? 16 : 22);
  const titleText = (options.title.trim() || 'ESCANEA ESTE CÓDIGO QR').slice(0, 48);
  pdf.text(titleText, pageW / 2, options.paper === 'a5' ? 14.5 : 19.5, { align: 'center' });

  // Centered Vector QR
  const composed = await generateComposedSvgMetrics(state, 1024, false);
  const aspect = composed.height / composed.width;
  const maxQrW = pageW - margin * 2 - (options.paper === 'a5' ? 16 : 36);
  const maxQrH = pageH * 0.54;
  let qrW = maxQrW;
  let qrH = qrW * aspect;
  if (qrH > maxQrH) {
    qrH = maxQrH;
    qrW = qrH / aspect;
  }

  const qrX = (pageW - qrW) / 2;
  const qrY = (options.paper === 'a5' ? 32 : 44);
  const svgEl = parseSvgElementForPdf(composed.svgString);
  await svg2pdf(svgEl, pdf, {
    x: qrX,
    y: qrY,
    width: qrW,
    height: qrH,
    loadExternalStyleSheets: false,
  });

  // Human-readable info box below QR
  const infoStartY = qrY + qrH + (options.paper === 'a5' ? 10 : 14);
  pdf.setDrawColor(203, 213, 225);
  pdf.setLineWidth(0.4);
  pdf.line(margin, infoStartY - 4, pageW - margin, infoStartY - 4);

  pdf.setTextColor(15, 23, 42);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(options.paper === 'a5' ? 10.5 : 13);

  let cursorY = infoStartY + 3;
  const lineStep = options.paper === 'a5' ? 6.5 : 8;
  for (const rawLine of options.subtitleLines.slice(0, 6)) {
    const cleanLine = rawLine.trim();
    if (!cleanLine) continue;
    const wrapped = pdf.splitTextToSize(cleanLine, pageW - margin * 2) as string[];
    for (const part of wrapped.slice(0, 2)) {
      if (cursorY > pageH - 16) break;
      pdf.text(part, pageW / 2, cursorY, { align: 'center' });
      cursorY += lineStep;
    }
  }

  // Subtle legal footer
  pdf.setTextColor(100, 116, 139);
  pdf.setFontSize(8);
  pdf.text(
    'Generador QR Pro v3 • ISO/IEC 18004 • © 2026 Sebastian Raul Saldias',
    pageW / 2,
    pageH - 7,
    { align: 'center' },
  );

  return pdf.output('blob');
}

/**
 * PDF Vectorial Mode 3: A4 Sticker/Label Sheet with configurable grid and dashed cut guides.
 */
export async function buildPdfStickersBlob(
  state: QRProjectState,
  options: PdfStickersOptions,
): Promise<Blob> {
  const cols = Math.min(6, Math.max(2, Math.round(options.cols)));
  const rows = Math.min(8, Math.max(2, Math.round(options.rows)));
  const margin = Math.min(20, Math.max(6, options.marginMm));

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageW = pdf.internal.pageSize.getWidth(); // 210mm
  const pageH = pdf.internal.pageSize.getHeight(); // 297mm
  const usableW = pageW - margin * 2;
  const usableH = pageH - margin * 2;
  const cellW = usableW / cols;
  const cellH = usableH / rows;
  const cellPad = 3;

  const composed = await generateComposedSvgMetrics(state, 512, false);
  const aspect = composed.height / composed.width;

  const maxDrawW = cellW - cellPad * 2;
  const maxDrawH = cellH - cellPad * 2;
  let drawW = maxDrawW;
  let drawH = drawW * aspect;
  if (drawH > maxDrawH) {
    drawH = maxDrawH;
    drawW = drawH / aspect;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cellX = margin + c * cellW;
      const cellY = margin + r * cellH;
      const x = cellX + (cellW - drawW) / 2;
      const y = cellY + (cellH - drawH) / 2;
      const svgEl = parseSvgElementForPdf(composed.svgString);
      await svg2pdf(svgEl, pdf, {
        x,
        y,
        width: drawW,
        height: drawH,
        loadExternalStyleSheets: false,
      });
    }
  }

  // Vector dashed cut guides
  if (options.showCutGuides) {
    pdf.setDrawColor(148, 163, 184);
    pdf.setLineWidth(0.25);
    pdf.setLineDashPattern([2, 2], 0);
    for (let c = 0; c <= cols; c++) {
      const x = margin + c * cellW;
      pdf.line(x, margin, x, pageH - margin);
    }
    for (let r = 0; r <= rows; r++) {
      const y = margin + r * cellH;
      pdf.line(margin, y, pageW - margin, y);
    }
    pdf.setLineDashPattern([], 0);
  }

  return pdf.output('blob');
}
