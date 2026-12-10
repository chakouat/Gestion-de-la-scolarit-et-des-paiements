import React, { useState, useEffect } from 'react'
import { useLanguage } from '../context/LanguageContext'
import HeaderControls from '../components/HeaderControls'
import { Check, Eye, EyeOff, AlertCircle } from 'lucide-react'
import api from '../services/api'
import appLogo from '../assets/logo.png'

export default function ResetPasswordPage({ token, email, onBackToLogin }) {
  const { t } = useLanguage()
  const [verifying, setVerifying] = useState(true)
  const [tokenValid, setTokenValid] = useState(false)
  const [verifyError, setVerifyError] = useState('')

  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    const checkToken = async () => {
      if (!token || !email) {
        setVerifyError(t('reset_invalid_link'))
        setVerifying(false)
        return
      }

      try {
        await api.post('/verify-reset-token', { token, email })
        setTokenValid(true)
      } catch (err) {
        setVerifyError(err.response?.data?.message || t('reset_invalid_link'))
      } finally {
        setVerifying(false)
      }
    }

    checkToken()
  }, [token, email, t])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)

    if (password.length < 8) {
      setError(t('reset_min_length'))
      return
    }

    if (password !== passwordConfirmation) {
      setError(t('reset_mismatch'))
      return
    }

    setLoading(true)
    try {
      await api.post('/reset-password', {
        token,
        email,
        password,
        password_confirmation: passwordConfirmation,
      })
      setSuccess(true)
    } catch (err) {
      const apiMsg =
        err.response?.data?.message ||
        err.response?.data?.errors?.password?.[0]
      setError(apiMsg || t('err_network'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full flex flex-col justify-center items-center relative px-4 py-12 bg-white text-neutral-900 dark:bg-[#0a0a0a] dark:text-neutral-100 transition-colors duration-200">
      <div className="absolute top-5 end-6 md:top-6 md:end-8 z-30">
        <HeaderControls />
      </div>

      <div className="w-full max-w-[430px] flex flex-col items-center">
        <div className="h-12 w-12 flex items-center justify-center mb-3">
          <img
            src={appLogo}
            alt="Nexoria Logo"
            className="h-11 w-auto object-contain drop-shadow-sm select-none"
            draggable={false}
          />
        </div>

        {!success && (
          <>
            <h1 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-white mb-1">
              {t('reset_title')}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mb-8 text-center max-w-sm">
              {t('reset_subtitle')}
            </p>
          </>
        )}

        <div className="w-full rounded-2xl border border-neutral-200 dark:border-neutral-800/80 bg-white dark:bg-[#0a0a0a] p-7 md:p-8 shadow-none mt-2">
          {verifying ? (
            <div className="py-8 flex flex-col items-center justify-center gap-3">
              <span className="w-6 h-6 rounded-full border-2 border-neutral-900 dark:border-white border-t-transparent animate-spin" />
              <span className="text-xs text-neutral-500">{t('loading')}</span>
            </div>
          ) : !tokenValid ? (
            <div className="py-2 text-center space-y-5">
              <div className="flex justify-center">
                <AlertCircle className="w-7 h-7 text-red-500" />
              </div>
              <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                {verifyError}
              </p>
              <button
                type="button"
                onClick={onBackToLogin}
                className="text-sm font-semibold text-neutral-900 dark:text-white underline underline-offset-4 hover:text-neutral-600 dark:hover:text-neutral-300 transition cursor-pointer"
              >
                {t('back_to_login')}
              </button>
            </div>
          ) : success ? (
            <div className="py-2 text-center space-y-6">
              <div className="flex justify-center">
                <Check className="w-6 h-6 text-neutral-900 dark:text-white stroke-[2.5]" />
              </div>
              <p className="text-sm font-normal text-neutral-900 dark:text-white leading-relaxed px-2">
                {t('reset_success_message')}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onBackToLogin}
                  className="w-full py-2.5 px-4 text-center text-sm font-semibold text-white bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 rounded-xl transition cursor-pointer shadow-sm"
                >
                  {t('sign_in')}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-xs text-red-700 dark:text-red-300">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-neutral-900 dark:text-neutral-200 mb-2">
                  {t('new_password_label')}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121214] px-3.5 py-2.5 pr-10 text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-900 dark:text-neutral-200 mb-2">
                  {t('confirm_password_label')}
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={passwordConfirmation}
                  onChange={(e) => setPasswordConfirmation(e.target.value)}
                  required
                  minLength={8}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121214] px-3.5 py-2.5 text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600 transition"
                />
              </div>

              <div className="pt-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 text-center text-sm font-semibold text-white bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 rounded-xl transition-colors duration-150 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
                >
                  {loading ? (
                    <>
                      <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
                      <span>{t('resetting_password')}</span>
                    </>
                  ) : (
                    <span>{t('reset_submit')}</span>
                  )}
                </button>
              </div>

              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={onBackToLogin}
                  className="py-1.5 text-center text-xs font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition cursor-pointer"
                >
                  {t('back_to_login')}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
