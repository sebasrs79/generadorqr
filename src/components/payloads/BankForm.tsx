import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { validateCbuCvu } from '../../core/cbuValidator';
import { useQRStore } from '../../store/useQRStore';

export function BankForm() {
  const bank = useQRStore((s) => s.project.tabData.bank);
  const updateTabData = useQRStore((s) => s.updateTabData);
  const cbuCheck = validateCbuCvu(bank.cbu);

  return (
    <div role="tabpanel" id="panel-bank" aria-labelledby="tab-bank" className="space-y-4">
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label htmlFor="bank-cbu" className="text-sm font-semibold text-hmi-secondary">
            CBU o CVU (22 dígitos oficiales)
          </label>
          <span className="font-mono text-xs text-hmi-muted tabular-nums">
            {cbuCheck.digitsCount} / 22 dígitos
          </span>
        </div>
        <input
          id="bank-cbu"
          type="text"
          inputMode="numeric"
          maxLength={22}
          value={bank.cbu}
          aria-invalid={cbuCheck.status === 'invalid'}
          onChange={(e) =>
            updateTabData('bank', { cbu: e.target.value.replace(/\D/g, '').slice(0, 22) }, 'bank:cbu')
          }
          placeholder="2850590940090418135201"
          className="hmi-input font-mono tracking-wider tabular-nums"
        />

        {/* Mathematical CBU/CVU validation banner */}
        <div
          data-testid="cbu-validation-status"
          data-status={cbuCheck.status}
          className={`mt-2 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
            cbuCheck.status === 'valid'
              ? 'border-hmi-success/40 bg-emerald-500/10 text-hmi-success'
              : cbuCheck.status === 'invalid'
                ? 'border-hmi-error/40 bg-red-500/10 text-hmi-error'
                : cbuCheck.status === 'incomplete'
                  ? 'border-hmi-warning/40 bg-amber-500/10 text-hmi-warning'
                  : 'border-hmi-border bg-hmi-elevated text-hmi-muted'
          }`}
        >
          {cbuCheck.status === 'valid' && (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          {(cbuCheck.status === 'invalid' || cbuCheck.status === 'incomplete') && (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          {cbuCheck.status === 'empty' && (
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{cbuCheck.message}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="bank-alias"
            className="mb-1.5 block text-sm font-semibold text-hmi-secondary"
          >
            Alias CBU / CVU
          </label>
          <input
            id="bank-alias"
            type="text"
            value={bank.alias}
            onChange={(e) => updateTabData('bank', { alias: e.target.value }, 'bank:alias')}
            placeholder="ESTUDIO.PAGO.AR"
            className="hmi-input uppercase"
          />
        </div>
        <div>
          <label
            htmlFor="bank-titular"
            className="mb-1.5 block text-sm font-semibold text-hmi-secondary"
          >
            Titular de la Cuenta
          </label>
          <input
            id="bank-titular"
            type="text"
            value={bank.titular}
            onChange={(e) => updateTabData('bank', { titular: e.target.value }, 'bank:titular')}
            placeholder="Nombre y Apellido / Razón Social"
            className="hmi-input"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="bank-cuit" className="mb-1.5 block text-sm font-semibold text-hmi-secondary">
            CUIT / CUIL / DNI
          </label>
          <input
            id="bank-cuit"
            type="text"
            value={bank.cuit}
            onChange={(e) => updateTabData('bank', { cuit: e.target.value }, 'bank:cuit')}
            placeholder="20-12345678-9"
            className="hmi-input font-mono tabular-nums"
          />
        </div>
        <div>
          <label
            htmlFor="bank-entity"
            className="mb-1.5 block text-sm font-semibold text-hmi-secondary"
          >
            Banco / Billetera
          </label>
          <input
            id="bank-entity"
            type="text"
            value={bank.entity}
            onChange={(e) => updateTabData('bank', { entity: e.target.value }, 'bank:entity')}
            placeholder="Mercado Pago / Banco Nación"
            className="hmi-input"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="bank-payment-link"
          className="mb-1.5 block text-sm font-semibold text-hmi-secondary"
        >
          Link de Pago (Opcional)
        </label>
        <input
          id="bank-payment-link"
          type="url"
          value={bank.paymentLink}
          onChange={(e) => updateTabData('bank', { paymentLink: e.target.value }, 'bank:link')}
          placeholder="https://mpago.la/..."
          className="hmi-input"
        />
      </div>
    </div>
  );
}
