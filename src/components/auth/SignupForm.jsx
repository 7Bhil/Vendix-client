import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import PhoneInput from './PhoneInput.jsx'
import PasswordInput from './PasswordInput.jsx'
import PasswordStrengthMeter from './PasswordStrengthMeter.jsx'
import { authService } from '../../api/services.js'

const initialFormData = {
  phone: '',
  password: '',
  shopName: '',
  activityType: 'DETAILLANT',
  email: '',
  acceptTerms: false,
}

export default function SignupForm() {
  const navigate = useNavigate()

  // Gestion des étapes : Étape 1 = Identifiants, Étape 2 = Boutique & Finalisation
  const [currentStep, setCurrentStep] = useState(1)
  const [formData, setFormData] = useState(initialFormData)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  function handleChange(event) {
    const { name, value, type, checked } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }))

    setErrors((previous) => ({
      ...previous,
      [name]: '',
      form: '',
    }))
  }

  // Validation spécifique à l'étape 1
  function validateStep1() {
    const stepErrors = {}
    const cleanPhone = formData.phone.replace(/[\s.-]/g, '')

    if (!/^(01\d{8}|\d{8})$/.test(cleanPhone)) {
      stepErrors.phone = 'Saisissez un numéro valide de 8 ou 10 chiffres (ex: 53633667 ou 0153633667).'
    }

    if (formData.password.length < 8) {
      stepErrors.password = 'Le mot de passe doit contenir au moins 8 caractères.'
    }

    setErrors(stepErrors)
    return Object.keys(stepErrors).length === 0
  }

  // Validation spécifique à l'étape 2
  function validateStep2() {
    const stepErrors = {}

    if (formData.shopName.trim().length < 3) {
      stepErrors.shopName = 'Le nom de la boutique doit contenir au moins 3 caractères.'
    }

    if (
      formData.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())
    ) {
      stepErrors.email = 'Veuillez saisir une adresse e-mail valide.'
    }

    if (!formData.acceptTerms) {
      stepErrors.acceptTerms = 'Vous devez accepter les conditions pour continuer.'
    }

    setErrors(stepErrors)
    return Object.keys(stepErrors).length === 0
  }

  function handleNextStep(event) {
    event.preventDefault()
    if (validateStep1()) {
      setCurrentStep(2)
    }
  }

  function handlePrevStep() {
    setErrors({})
    setCurrentStep(1)
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (isSubmitting || !validateStep2()) return

    setIsSubmitting(true)
    setErrors({})

    try {
      // Inscription réelle via l'API NestJS
      const result = await authService.register({
        phone: formData.phone,
        password: formData.password,
        shopName: formData.shopName.trim(),
        emailRecovery: formData.email.trim() || undefined,
      })

      const createdUser = {
        id: result?.user?.id,
        phone: result?.user?.phone || formData.phone,
        shopName: result?.user?.commerce?.name || formData.shopName.trim(),
        email: formData.email.trim() || null,
        activityType: formData.activityType,
      }

      localStorage.setItem('vendix_active_user', JSON.stringify(createdUser))

      navigate('/onboarding', {
        state: { user: createdUser },
      })
    } catch (err) {
      console.error("Échec de l'inscription API :", err);
      setErrors({
        form: err?.message || "Impossible de créer le compte. Vérifiez votre connexion internet ou si ce numéro n'est pas déjà utilisé.",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Jauge de progression UX en 2 étapes */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
          <span className={currentStep === 1 ? 'text-vendix-brand' : 'text-emerald-700'}>
            Étape 1 : Accès & Sécurité
          </span>
          <span className={currentStep === 2 ? 'text-vendix-brand' : 'text-slate-400'}>
            Étape 2 : Votre Boutique
          </span>
        </div>
        <div className="flex h-1.5 w-full gap-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full flex-1 rounded-full transition-all duration-300 ${
              currentStep >= 1 ? 'bg-vendix-brand' : 'bg-slate-200'
            }`}
          />
          <div
            className={`h-full flex-1 rounded-full transition-all duration-300 ${
              currentStep === 2 ? 'bg-vendix-brand' : 'bg-slate-200'
            }`}
          />
        </div>
      </div>

      {/* Étape 1 : Numéro de téléphone et Mot de passe */}
      {currentStep === 1 && (
        <form onSubmit={handleNextStep} noValidate className="space-y-5">
          {/* Numéro de téléphone */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="phone" className="text-sm font-medium text-vendix-ink">
                Numéro de téléphone (Identifiant)
              </label>
              <span className="text-xs font-semibold text-emerald-600">WhatsApp</span>
            </div>

            <PhoneInput
              value={formData.phone}
              onChange={(phone) => {
                setFormData((previous) => ({ ...previous, phone }))
                setErrors((previous) => ({
                  ...previous,
                  phone: '',
                  form: '',
                }))
              }}
              error={errors.phone}
            />
            <p className="mt-1.5 text-xs text-slate-500">
              Compatible MTN MoMo, Moov Money et Celtiis Cash
            </p>
          </div>

          {/* Mot de passe */}
          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-vendix-ink"
            >
              Mot de passe (minimum 8 caractères)
            </label>

            <PasswordInput
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              autoComplete="new-password"
            />

            <PasswordStrengthMeter password={formData.password} />

            {errors.password && (
              <p className="mt-1.5 text-xs text-red-600">
                {errors.password}
              </p>
            )}
          </div>

          {/* Bouton vers Étape 2 */}
          <button
            type="submit"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-vendix-brand px-4 text-sm font-bold text-white shadow-md transition-all duration-150 ease-in-out hover:bg-vendix-brand-dark hover:shadow-lg active:scale-[0.98] active:bg-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vendix-brand focus-visible:ring-offset-2"
          >
            <span>Continuer vers la boutique</span>
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </button>
        </form>
      )}

      {/* Étape 2 : Nom du commerce, Type d'activité & Validation */}
      {currentStep === 2 && (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* Bouton retour vers Étape 1 */}
          <button
            type="button"
            onClick={handlePrevStep}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-vendix-brand"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span>Modifier mon numéro ou mot de passe</span>
          </button>

          {/* Nom de la boutique */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="shopName" className="text-sm font-medium text-vendix-ink">
                Nom de votre commerce
              </label>
              <span className="text-xs font-semibold text-emerald-600">Obligatoire</span>
            </div>

            <input
              id="shopName"
              name="shopName"
              type="text"
              value={formData.shopName}
              onChange={handleChange}
              autoComplete="organization"
              placeholder="Ex: Boutique Le Progrès ou Tokpa Mode"
              minLength={3}
              aria-invalid={Boolean(errors.shopName)}
              className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-vendix-ink outline-none transition focus:border-vendix-brand focus:ring-2 focus:ring-blue-100"
            />

            {errors.shopName && (
              <p className="mt-1.5 text-xs text-red-600">
                {errors.shopName}
              </p>
            )}
          </div>

          {/* Type d'activité */}
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-vendix-ink">
              Type d'activité commerciale
            </legend>

            <div className="grid grid-cols-2 gap-3">
              {[
                {
                  value: 'DETAILLANT',
                  title: 'Détaillant',
                  desc: 'Boutique, vente unitaire',
                  icon: (
                    <svg className="h-5 w-5 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                    </svg>
                  ),
                },
                {
                  value: 'GROSSISTE',
                  title: 'Grossiste',
                  desc: 'Demi-gros, cartons, sacs',
                  icon: (
                    <svg className="h-5 w-5 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                  ),
                },
              ].map((option) => {
                const selected = formData.activityType === option.value

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      setFormData((previous) => ({
                        ...previous,
                        activityType: option.value,
                      }))
                    }}
                    className={`flex flex-col text-left p-3.5 rounded-2xl border transition relative ${
                      selected
                        ? 'border-vendix-brand bg-blue-50/40 ring-2 ring-vendix-brand/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-2">
                      <div className={`p-2 rounded-xl ${selected ? 'bg-blue-100 text-vendix-brand' : 'bg-slate-100'}`}>
                        {option.icon}
                      </div>
                      <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${selected ? 'border-vendix-brand bg-vendix-brand text-white' : 'border-slate-300'}`}>
                        {selected && <div className="w-2 h-2 rounded-full bg-white" />}
                      </div>
                    </div>
                    <span className="font-semibold text-sm text-vendix-ink">{option.title}</span>
                    <span className="text-xs text-slate-500 truncate mt-0.5">{option.desc}</span>
                  </button>
                )
              })}
            </div>
          </fieldset>

          {/* E-mail de secours (Optionnel) */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="email" className="text-sm font-medium text-vendix-ink">
                E-mail de secours
              </label>
              <span className="text-xs text-slate-400">Facultatif</span>
            </div>

            <input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              value={formData.email}
              onChange={handleChange}
              autoComplete="email"
              placeholder="contact@maboutique.bj"
              aria-invalid={Boolean(errors.email)}
              className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-vendix-ink outline-none transition focus:border-vendix-brand focus:ring-2 focus:ring-blue-100"
            />

            {errors.email && (
              <p className="mt-1.5 text-xs text-red-600">
                {errors.email}
              </p>
            )}
          </div>

          {/* Acceptation des conditions */}
          <div>
            <label className="flex cursor-pointer items-start gap-3 text-xs leading-5 text-slate-600">
              <input
                type="checkbox"
                name="acceptTerms"
                checked={formData.acceptTerms}
                onChange={handleChange}
                aria-invalid={Boolean(errors.acceptTerms)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-vendix-brand"
              />
              <span>
                J’accepte les{' '}
                <Link
                  to="/conditions"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-slate-900 underline hover:text-vendix-brand"
                >
                  conditions d&apos;utilisation
                </Link>{' '}
                et la{' '}
                <Link
                  to="/politique-confidentialite"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-slate-900 underline hover:text-vendix-brand"
                >
                  politique de confidentialité
                </Link>{' '}
                de Vendix Bénin.
              </span>
            </label>

            {errors.acceptTerms && (
              <p className="mt-1 text-xs text-red-600">
                {errors.acceptTerms}
              </p>
            )}
          </div>

          {/* Erreur générale API */}
          {errors.form && (
            <p
              role="alert"
              className="rounded-xl bg-red-50 p-3 text-xs text-red-700 border border-red-200"
            >
              {errors.form}
            </p>
          )}

          {/* Bouton de finalisation */}
          <button
            type="submit"
            disabled={isSubmitting || !formData.acceptTerms || formData.shopName.trim().length < 3}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-vendix-brand px-4 text-sm font-bold text-white shadow-md transition-all duration-150 ease-in-out hover:bg-vendix-brand-dark hover:shadow-lg active:scale-[0.98] active:bg-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vendix-brand focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
          >
            <span>
              {isSubmitting ? 'Création de votre boutique…' : 'Créer ma boutique gratuitement'}
            </span>
            {!isSubmitting && (
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            )}
          </button>
        </form>
      )}

      <p className="mt-5 text-center text-xs text-slate-500">
        Vous avez déjà un compte ?{' '}
        <Link
          to="/login"
          className="font-bold text-vendix-brand hover:underline"
        >
          Se connecter
        </Link>
      </p>
    </div>
  )
}
