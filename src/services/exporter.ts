import { compilePayload } from '../core/payloadBuilder';
import {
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
