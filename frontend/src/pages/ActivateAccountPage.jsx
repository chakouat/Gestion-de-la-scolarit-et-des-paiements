import React, { useState, useEffect } from 'react'
import axios from 'axios'
import HeaderControls from '../components/HeaderControls'
import { useLanguage } from '../context/LanguageContext'
import { Eye, EyeOff, CheckCircle2, AlertCircle, KeyRound, Sparkles, ArrowRight } from 'lucide-react'
import appLogo from '../assets/logo.png'

export default function ActivateAccountPage({ token: initialToken }) {
  const { t } = useLanguage()
  const [token, setToken] = useState(initialToken || '')
  const [verifying, setVerifying] = useState(true)
  const [studentInfo, setStudentInfo] = useState(null)
  const [verifyError, setVerifyError] = useState('')

  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    // If token wasn't passed directly as prop, parse from URL path or query parameter
    let extracted = initialToken
    if (!extracted) {
      const pathParts = window.location.pathname.split('/activate/')
      if (pathParts.length > 1) {
        extracted = pathParts[1].split('/')[0]
      } else {
        const urlParams = new URLSearchParams(window.location.search)
        extracted = urlParams.get('token')
      }
    }
    setToken(extracted)

    if (!extracted) {
      setVerifying(false)
      setVerifyError("Lien d'activation manquant ou invalide.")
      return
    }

    const verifyToken = async () => {
      setVerifying(true)
      setVerifyError('')
      try {
        const res = await axios.post('/api/verify-activation-token', { token: extracted })
        if (res.data?.status === 'success') {
          setStudentInfo(res.data.data)
        } else {
          setVerifyError(res.data?.message || "Lien d'activation invalide ou expiré.")
        }
      } catch (err) {
        setVerifyError(
          err.response?.data?.message || "Lien d'activation invalide ou expiré (durée de validité : 7 jours)."
        )
      } finally {
        setVerifying(false)
      }
    }

    verifyToken()
  }, [initialToken])

  const handleActivate = async (e) => {
    e.preventDefault()
    setSubmitError('')

    if (password.length < 8) {
      setSubmitError('Le mot de passe doit contenir au moins 8 caractères.')
      return
    }

    if (password !== passwordConfirmation) {
      setSubmitError('Les mots de passe ne correspondent pas.')
      return
    }

    setSubmitting(true)
    try {
      const res = await axios.post('/api/activate-account', {
        token,
        password,
        password_confirmation: passwordConfirmation,
      })

      if (res.data?.status === 'success') {
        const { token: authToken } = res.data.data
        if (authToken) {
          localStorage.setItem('zen_token', authToken)
        }
        setSuccess(true)
        setTimeout(() => {
          window.location.href = '/'
        }, 1800)
      } else {
        setSubmitError(res.data?.message || "Échec de l'activation.")
      }
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Erreur lors de l'activation du compte.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-white text-neutral-900 dark:bg-[#0a0a0a] dark:text-neutral-100 flex flex-col justify-between p-6 sm:p-8 transition-colors duration-200">
      {/* Top controls */}
      <div className="flex items-center justify-between w-full max-w-5xl mx-auto">
        <div className="flex items-center gap-2.5">
          <img src={appLogo} alt="Logo" className="w-8 h-8 object-contain" />
          <span className="font-bold text-sm tracking-tight text-neutral-900 dark:text-white">Nexoria</span>
        </div>
        <HeaderControls />
      </div>

      {/* Main card */}
      <div className="w-full max-w-md mx-auto my-auto py-8">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 mb-3">
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
            Activation de votre compte étudiant
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
            Définissez votre mot de passe pour accéder à votre portail académique et financier
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6 shadow-sm">
          {verifying ? (
            <div className="flex flex-col items-center justify-center py-10 space-y-3">
              <div className="w-8 h-8 rounded-full border-2 border-neutral-900 dark:border-white border-t-transparent animate-spin" />
              <p className="text-xs text-neutral-500">Vérification du lien d'activation sécurisé...</p>
            </div>
          ) : verifyError ? (
            <div className="space-y-4 text-center py-4">
              <div className="w-10 h-10 rounded-full bg-red-500/10 border border-red-500/20 text-red-500 mx-auto flex items-center justify-center">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">Lien invalide ou expiré</h3>
                <p className="text-xs text-neutral-500 mt-1 max-w-xs mx-auto">{verifyError}</p>
              </div>
              <a
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white transition underline"
              >
                Retour à la page de connexion
              </a>
            </div>
          ) : success ? (
            <div className="space-y-4 text-center py-4 animate-in fade-in">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-neutral-900 dark:text-white">Compte activé avec succès !</h3>
                <p className="text-xs text-neutral-500 mt-1">
                  Redirection immédiate vers votre espace étudiant...
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleActivate} className="space-y-4">
              {studentInfo && (
                <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs space-y-1">
                  <div className="flex items-center justify-between text-neutral-500">
                    <span>Étudiant :</span>
                    <span className="font-semibold text-neutral-900 dark:text-white">{studentInfo.nom_complet}</span>
                  </div>
                  <div className="flex items-center justify-between text-neutral-500">
                    <span>Matricule :</span>
                    <span className="font-mono text-neutral-700 dark:text-neutral-300">{studentInfo.numero_etudiant}</span>
                  </div>
                  <div className="flex items-center justify-between text-neutral-500">
                    <span>E-mail :</span>
                    <span className="text-neutral-700 dark:text-neutral-300">{studentInfo.email}</span>
                  </div>
                </div>
              )}

              {submitError && (
                <div className="p-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-900 text-xs text-neutral-800 dark:text-neutral-200 text-center">
                  {submitError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Créer un mot de passe (min. 8 caractères)
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white text-xs placeholder-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-400 dark:focus:ring-neutral-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Confirmer le mot de passe
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={passwordConfirmation}
                  onChange={(e) => setPasswordConfirmation(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white text-xs placeholder-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-400 dark:focus:ring-neutral-600"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200 font-semibold text-xs transition duration-150 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
              >
                {submitting ? (
                  <>
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
                    <span>Activation en cours...</span>
                  </>
                ) : (
                  <>
                    <span>Activer mon compte</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="text-center text-xs text-neutral-400 dark:text-neutral-600 py-3">
        Nexoria • Système de Gestion Académique et Financière
      </footer>
    </div>
  )
}
