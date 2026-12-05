import React, { useState, useRef, useEffect } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import {
  LayoutDashboard,
  CalendarDays,
  CreditCard,
  Bell,
  User,
  LogOut,
} from 'lucide-react'
import appLogo from '../../assets/logo.png'

export default function StudentSidebar({
  activeTab,
  setActiveTab,
  collapsed,
  user,
  onLogout,
  remindersCount = 0,
}) {
  const { t, isRTL } = useLanguage()
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setProfileMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const navItems = [
    { id: 'overview', label: t('student_nav_overview'), icon: LayoutDashboard },
    { id: 'installments', label: t('student_nav_installments'), icon: CalendarDays },
    { id: 'payments', label: t('student_nav_payments'), icon: CreditCard },
    { id: 'reminders', label: t('student_nav_reminders'), icon: Bell, badge: remindersCount },
  ]

  const getInitials = (name) => {
    if (!name) return 'ET'
    const parts = name.trim().split(/\s+/)
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }

  const initials = getInitials(user?.nom_complet)

  return (
    <aside
      className={`fixed top-0 bottom-0 z-40 flex flex-col justify-between border-r transition-all duration-200 ease-in-out ${
        isRTL ? 'right-0 border-l border-r-0' : 'left-0'
      } ${
        collapsed ? 'w-18' : 'w-64'
      } bg-white dark:bg-[#0a0a0a] border-neutral-200 dark:border-neutral-800`}
    >
      {/* 1. Haut de la sidebar : Bouton complet Logo + Nom de l'app */}
      <div>
        <div className="px-3 pt-3 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            title={t('app_name')}
            className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-100/80 dark:bg-neutral-900/80 hover:bg-neutral-200/70 dark:hover:bg-neutral-800/80 transition cursor-pointer ${
              collapsed ? 'justify-center px-0' : ''
            }`}
          >
            <img src={appLogo} alt="Nexoria" className="h-6 w-6 object-contain shrink-0" />

            {!collapsed && (
              <span className="font-semibold text-sm tracking-tight text-neutral-800 dark:text-neutral-200 truncate">
                {t('app_name')}
              </span>
            )}
          </button>
        </div>

        {/* 2. Menu de navigation principal */}
        <div className="px-3 pt-1">
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition duration-150 cursor-pointer ${
                    isActive
                      ? 'border border-neutral-300 dark:border-neutral-700/80 bg-neutral-100 dark:bg-neutral-900/80 text-neutral-900 dark:text-white font-semibold'
                      : 'border border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900/50'
                  } ${collapsed ? 'justify-center px-0' : ''}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && (
                    <span className="truncate flex-1 text-left">{item.label}</span>
                  )}
                  {!collapsed && item.badge > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400">
                      {item.badge}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>
        </div>
      </div>

      {/* 3. Bas de la sidebar : Profil & Déconnexion */}
      <div className="p-3 relative" ref={menuRef}>
        {profileMenuOpen && (
          <div className="absolute bottom-full left-3 right-3 mb-2 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121214] p-1.5 shadow-xl animate-in fade-in zoom-in-95 duration-100 z-50">
            <button
              type="button"
              onClick={() => {
                setActiveTab('profile')
                setProfileMenuOpen(false)
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800/80 transition cursor-pointer"
            >
              <User className="w-4 h-4 text-neutral-500" />
              <span>{t('my_profile')}</span>
            </button>

            <div className="h-px bg-neutral-200 dark:bg-neutral-800 my-1" />

            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen(false)
                onLogout()
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{t('logout')}</span>
            </button>
          </div>
        )}

        <div
          onClick={() => setProfileMenuOpen(!profileMenuOpen)}
          className={`flex items-center gap-3 p-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-900/70 transition cursor-pointer select-none ${
            collapsed ? 'justify-center' : ''
          }`}
          title={t('my_account')}
        >
          <div className="w-9 h-9 rounded-full bg-neutral-200 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-xs font-bold flex items-center justify-center shrink-0">
            {initials}
          </div>

          {!collapsed && (
            <div className="flex-1 min-w-0 text-left">
              <p className="text-xs font-semibold text-neutral-900 dark:text-white truncate">
                {user?.nom_complet || 'Étudiant'}
              </p>
              <p className="text-[11px] text-neutral-500 truncate capitalize">
                {t('role_student') || 'Étudiant'}
              </p>
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}
