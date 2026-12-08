# Contract: Web Workers Protocol (`verify.worker.ts` & `batch.worker.ts`)

**Modules**: `src/workers/verify.worker.ts`, `src/workers/batch.worker.ts` | **Feature**: `001-v3-modular-suite`

## 1. `verify.worker.ts` (Verificador Óptico `jsQR` + Test de Estrés)

### Mensajes Entrantes (`Main -> Worker`)
```ts
export type VerifyWorkerRequest =
  | {
      type: 'VERIFY';
      requestId: number;
      width: number;
      height: number;
      buffer: ArrayBuffer; // Transferable Uint8ClampedArray RGBA
      expectedPayload: string;
    }
  | {
      type: 'STRESS_TEST';
      requestId: number;
      width: number;
      height: number;
      buffer: ArrayBuffer; // Transferable Uint8ClampedArray RGBA
      expectedPayload: string;
    };
```

### Mensajes Salientes (`Worker -> Main`)
```ts
export type VerifyWorkerResponse =
  | {
      type: 'VERIFY_RESULT';
      requestId: number;
      verified: boolean;
      decodedText: string | null;
      exactMatch: boolean;
      durationMs: number;
    }
  | {
      type: 'STRESS_RESULT';
      requestId: number;
      passed: boolean;
      decodedText: string | null;
      exactMatch: boolean;
      durationMs: number;
    }
  | {
      type: 'ERROR';
      requestId: number;
      message: string;
    };
```

### Reglas Operativas
- Cada petición incluye un `requestId` monotónico; la UI descarta respuestas obsoletas (`response.requestId !== latestRequestId`) evitando condiciones de carrera durante edición rápida.
- El `ArrayBuffer` se transfiere por *zero-copy* (`postMessage(msg, [buffer])`).
- `STRESS_TEST` aplica convolución de desenfoque box/gaussiano 3×3 + compresión de contraste al 55% sobre los píxeles RGBA antes de invocar `jsQR`.

## 2. `batch.worker.ts` (Parser CSV Seguro + Empaquetador ZIP)

### Mensajes Entrantes (`Main -> Worker`)
```ts
export type BatchWorkerRequest =
  | {
      type: 'PARSE_INPUT';
      mode: 'csv' | 'lines';
      rawText: string;
      delimiter?: ',' | ';' | '\t';
    }
  | {
      type: 'BUILD_ZIP';
      jobId: string;
      entries: Array<{
        index: number;
        filename: string; // ya saneado y deduplicado
        mimeType: string;
        data: ArrayBuffer; // PNG/WebP/SVG bytes transferibles
      }>;
      includeManifestCsv?: boolean;
      manifestRows?: Array<{ filename: string; payload: string }>;
    }
  | {
      type: 'CANCEL';
      jobId: string;
    };
```

### Mensajes Salientes (`Worker -> Main`)
```ts
export type BatchWorkerResponse =
  | {
      type: 'PARSED';
      headers: string[];
      rows: string[][];
      formulaWarningsCount: number;
      skippedEmptyRows: number;
    }
  | {
      type: 'PROGRESS';
      jobId: string;
      completed: number;
      total: number;
      percent: number;
    }
  | {
      type: 'ZIP_READY';
      jobId: string;
      zipBuffer: ArrayBuffer; // Transferable
      fileCount: number;
    }
  | {
      type: 'CANCELLED';
      jobId: string;
    }
  | {
      type: 'ERROR';
      jobId?: string;
      message: string;
    };
```

### Reglas de Seguridad y Rendimiento
- `PARSE_INPUT` implementa parser RFC-4180 (soporta campos entrecomillados, comillas dobles escapadas `""` y saltos de línea `\r\n`/`\n`), detecta celdas con prefijos de fórmula (`=`, `+`, `-`, `@`, `\t`, `\r`) e informa `formulaWarningsCount`.
- Si `includeManifestCsv` está activo, toda celda que inicie con `=`, `+`, `-`, `@`, `\t`, `\r` se neutraliza anteponiendo comilla simple `'` dentro del CSV resumen.
- `BUILD_ZIP` usa `JSZip` dentro del worker con `generateAsync({ type: 'arraybuffer', compression: 'DEFLATE' }, onUpdate)` emitiendo progreso real sin bloquear el hilo principal y devolviendo el ZIP como `ArrayBuffer` transferible.
