import React, { useState, useEffect } from 'react'
import { ThemeProvider } from './context/ThemeContext'
import { LanguageProvider, useLanguage } from './context/LanguageContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import LoginPage from './pages/LoginPage'
import LandingPage from './pages/LandingPage'
import AdminDashboard from './pages/AdminDashboard'
import StudentDashboard from './pages/StudentDashboard'
import ActivateAccountPage from './pages/ActivateAccountPage'
import ResetPasswordPage from './pages/ResetPasswordPage'

function MainContent() {
  const { user, loading, isAuthenticated, isAdmin, isStudent, autoLogin } = useAuth()
  const { t } = useLanguage()

  // Detection of activation URL or password reset URL
  const [activationToken, setActivationToken] = useState(null)
  const [resetParams, setResetParams] = useState(null)
  const [showLogin, setShowLogin] = useState(false)
  const [prefillEmail, setPrefillEmail] = useState('')
  const [autoLoggingIn, setAutoLoggingIn] = useState(false)

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search)

    // 0. Check password reset query params: ?reset_token=...&email=...
    const resetToken = searchParams.get('reset_token')
    const resetEmail = searchParams.get('email')
    if (resetToken && resetEmail) {
      setResetParams({ token: resetToken, email: resetEmail })
      return
    }

    // 0a. One-time Magic Link auto-login from welcome email: ?auto_login=TOKEN&email=...
    const autoLoginToken = searchParams.get('auto_login')
    if (autoLoginToken) {
      const emailParam = searchParams.get('email') || ''
      setAutoLoggingIn(true)
      autoLogin(autoLoginToken)
        .catch(() => {
          if (emailParam) setPrefillEmail(emailParam)
          setShowLogin(true)
        })
        .finally(() => {
          window.history.replaceState({}, '', window.location.pathname)
          setAutoLoggingIn(false)
        })
      return
    }

    // 0b. Direct link to login page from email: ?login=1&email=...
    if (searchParams.get('login') === '1' || window.location.pathname === '/login') {
      setShowLogin(true)
      const emailParam = searchParams.get('email')
      if (emailParam) {
        setPrefillEmail(emailParam)
      }
      return
    }

    // 1. Check pathname: /activate/TOKEN
    const pathname = window.location.pathname
    if (pathname.includes('/activate/')) {
      const parts = pathname.split('/activate/')
      if (parts[1]) {
        setActivationToken(parts[1].split('/')[0])
        return
      }
    }

    // 2. Check query params: ?token=TOKEN or ?activation_token=TOKEN
    const queryToken = searchParams.get('activation_token') || searchParams.get('token')
    if (queryToken && (pathname.includes('activate') || searchParams.has('activation_token'))) {
      setActivationToken(queryToken)
      return
    }

    // 3. Check hash: #activate/TOKEN
    const hash = window.location.hash
    if (hash.startsWith('#activate/')) {
      setActivationToken(hash.replace('#activate/', ''))
    }
  }, [])

  // If on password reset screen
  if (resetParams) {
    return (
      <ResetPasswordPage
        token={resetParams.token}
        email={resetParams.email}
        onBackToLogin={() => {
          window.history.replaceState({}, '', window.location.pathname)
          setResetParams(null)
          setShowLogin(true)
        }}
      />
    )
  }

  // If on activation screen
  if (activationToken) {
    return <ActivateAccountPage token={activationToken} />
  }

  if (loading || autoLoggingIn) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-black text-neutral-100 gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-white border-t-transparent animate-spin" />
        <span className="text-xs text-neutral-400 font-medium">{t('signing_in')}</span>
      </div>
    )
  }

  // 1. Si non authentifié -> Afficher d'abord la Landing Page puis la page de connexion
  if (!isAuthenticated) {
    if (showLogin) {
      return <LoginPage initialEmail={prefillEmail} onBackToLanding={() => setShowLogin(false)} />
    }
    return <LandingPage onGoToLogin={() => setShowLogin(true)} />
  }

  // 2. Si Administrateur -> Tableau de bord Admin
  if (isAdmin) {
    return <AdminDashboard />
  }

  // 3. Si Étudiant -> Tableau de bord Étudiant
  if (isStudent) {
    return <StudentDashboard />
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-black text-white">
      <p className="text-sm text-red-400">Profil non reconnu.</p>
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <ToastProvider>
            <MainContent />
          </ToastProvider>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  )
}
