import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import { isValidPlate, normalizePlate } from '@/data/query'

interface Props {
  value: string
  onChange: (value: string) => void
  label?: string
  /** Mensagem de erro vinda de fora (placa já no pátio, por exemplo). */
  error?: string
  autoFocus?: boolean
  id?: string
}

/**
 * Campo de placa: normaliza para maiúsculas enquanto digita e valida os dois
 * formatos brasileiros (ABC1234 e ABC1D23).
 */
export default function PlateField({ value, onChange, label, error, autoFocus, id = 'plate' }: Props) {
  const { t } = useTranslation()
  const normalized = normalizePlate(value)
  const touched = normalized.length >= 7
  const invalid = touched && !isValidPlate(normalized)
  const showError = Boolean(error) || invalid

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-heading">
        {label ?? t('yard.plate')}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-gray-400">
          <IconBase name="barcode" size={18} />
        </span>
        <input
          id={id}
          value={normalized}
          autoFocus={autoFocus}
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          maxLength={7}
          placeholder={t('yard.platePlaceholder')}
          onChange={(e) => onChange(normalizePlate(e.target.value))}
          className={`focus-ring h-11 w-full rounded-lg border bg-transparent pr-10 pl-10 font-mono text-base tracking-[0.2em] text-heading uppercase ${
            showError ? 'border-error-500' : 'border-themed'
          }`}
        />
        {normalized.length > 0 && (
          <span className="absolute top-1/2 right-3 -translate-y-1/2">
            <IconBase
              name={showError ? 'alert-triangle' : isValidPlate(normalized) ? 'check-circle' : 'edit'}
              size={18}
              className={showError ? 'text-error-500' : isValidPlate(normalized) ? 'text-success-500' : 'text-gray-400'}
            />
          </span>
        )}
      </div>
      {showError ? (
        <p className="text-xs text-error-500">{error ?? t('yard.errors.invalidPlate')}</p>
      ) : (
        <p className="text-xs text-muted">{t('yard.plateHint')}</p>
      )}
    </div>
  )
}
