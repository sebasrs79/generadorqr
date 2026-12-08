export function FooterHMI() {
  return (
    <footer className="mt-8 border-t border-hmi-border bg-hmi-surface px-4 py-6 pb-24 text-center text-xs leading-relaxed text-hmi-muted lg:pb-6">
      <div className="mx-auto flex max-w-[1280px] flex-col items-center gap-1">
        <p className="font-semibold text-hmi-secondary">
          &copy; 2026 Sebastian Raul Saldias. Todos los derechos reservados.
        </p>
        <p>
          Arquitectura 100% Client-Side • Cero Backend • Cero Telemetría • Motor Interoperable{' '}
          <code className="rounded bg-hmi-elevated px-1.5 py-0.5 font-mono text-hmi-primary">
            window.QRToolEngine
          </code>{' '}
          v3
        </p>
        <p>
          Conforme a simbología ISO/IEC 18004, contraste WCAG / ISO 9241-110 y ergonomía HMI ISA-101.
        </p>
      </div>
    </footer>
  );
}
