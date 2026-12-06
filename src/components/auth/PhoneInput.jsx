import { useState } from 'react'

function extractBeninNationalDigits(raw) {
  let digits = String(raw ?? '').replace(/\D/g, '')

  // Retire l'indicatif international 00229 ou 229 s'il est saisi/collé
  if (digits.startsWith('00229')) {
    digits = digits.slice(5)
  } else if (digits.startsWith('229') && digits.length >= 11) {
    digits = digits.slice(3)
  }

  return digits.slice(0, 10)
}

export default function PhoneInput({
  value = '',
  onChange,
  error = '',
  id = 'phone',
}) {
  const [touched, setTouched] = useState(false)

  const digits = extractBeninNationalDigits(value)

  // Accepte les anciens numéros à 8 chiffres (adaptés en 01XXXXXXXX au blur)
  // ainsi que le format national actuel à 10 chiffres commençant par 01.
  let validationError = ''

  if (digits.length > 0 && touched) {
    if (digits.length === 8) {
      validationError = ''
    } else if (digits.length !== 10) {
      validationError = 'Saisissez 8 ou 10 chiffres (ex: 97000001 ou 0197000001).'
    } else if (!digits.startsWith('01')) {
      validationError = 'Un numéro à 10 chiffres doit commencer par 01.'
    }
  }

  const displayedError = error || validationError

  function handleChange(event) {
    const nextDigits = extractBeninNationalDigits(event.target.value)
    onChange?.(nextDigits)
  }

  function handleBlur() {
    setTouched(true)
    // Adapte automatiquement un ancien numéro à 8 chiffres vers 01XXXXXXXX
    if (/^\d{8}$/.test(digits)) {
      onChange?.(`01${digits}`)
    }
  }

  return (
    <div className="w-full">
      <div
        className={`flex h-12 w-full overflow-hidden rounded-lg border bg-white transition focus-within:ring-2 ${
          displayedError
            ? 'border-red-500 focus-within:ring-red-100'
            : 'border-slate-300 focus-within:border-vendix-brand focus-within:ring-blue-100'
        }`}
      >
        <span
          className="flex shrink-0 items-center gap-2 border-r border-slate-200 bg-slate-50 px-3 text-sm font-medium text-vendix-ink"
          aria-label="Indicatif du Bénin"
        >
          <span aria-hidden="true">BJ</span>
          +229
        </span>

        <input
          id={id}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="0197000001 ou 97000001"
          value={digits}
          onChange={handleChange}
          onBlur={handleBlur}
          maxLength={16}
          required
          aria-invalid={Boolean(displayedError)}
          aria-describedby={displayedError ? `${id}-error` : `${id}-hint`}
          className="h-full min-w-0 flex-1 bg-white px-3 text-sm text-vendix-ink outline-none placeholder:text-slate-400"
        />
      </div>

      {displayedError ? (
        <p
          id={`${id}-error`}
          className="mt-1.5 text-xs text-red-600"
          role="alert"
        >
          {displayedError}
        </p>
      ) : (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-slate-500">
          Indicatif +229 inclus. Formats acceptés : 8 chiffres (97XXXXXX) ou 10 chiffres (0197XXXXXX).
        </p>
      )}
    </div>
  )
}
