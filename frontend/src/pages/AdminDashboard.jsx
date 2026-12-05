import React, { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import HeaderControls from '../components/HeaderControls'
import Sidebar from '../components/admin/Sidebar'
import DashboardOverview from '../components/admin/DashboardOverview'
import StudentsManagement from '../components/admin/StudentsManagement'
import FormationsNiveauxManagement from '../components/admin/FormationsNiveauxManagement'
import FeesManagement from '../components/admin/FeesManagement'
import SchedulesManagement from '../components/admin/SchedulesManagement'
import InstallmentsManagement from '../components/admin/InstallmentsManagement'
import PaymentsManagement from '../components/admin/PaymentsManagement'
import ReceiptsManagement from '../components/admin/ReceiptsManagement'
import RemindersManagement from '../components/admin/RemindersManagement'
import ArchivedStudentsManagement from '../components/admin/ArchivedStudentsManagement'
import AccountsManagement from '../components/admin/AccountsManagement'
import ReportsManagement from '../components/admin/ReportsManagement'
import SettingsManagement from '../components/admin/SettingsManagement'
import { PanelLeft } from 'lucide-react'

export default function AdminDashboard() {
  const { user, logout } = useAuth()
  const { isRTL } = useLanguage()

  const [activeTab, setActiveTab] = useState('dashboard')
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  // Navigation payload for jumping directly into sub-actions
  // (e.g. from Installments table directly to Payments modal with prefilled data)
  const [navPayload, setNavPayload] = useState(null)

  const handleNavigate = (tab, payload = null) => {
    setNavPayload(payload)
    setActiveTab(tab)
    setMobileOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen bg-neutral-100 dark:bg-[#0a0a0a] text-neutral-900 dark:text-neutral-100 flex transition-colors duration-200 antialiased">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-black/60 z-30 lg:hidden backdrop-blur-xs"
        />
      )}

      {/* Sidebar (Desktop and Mobile) */}
      <div className={`
        fixed top-0 bottom-0 z-40 transition-transform duration-200 ease-in-out
        ${isRTL ? 'right-0' : 'left-0'}
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <Sidebar
          activeTab={activeTab}
          setActiveTab={(tab) => handleNavigate(tab)}
          collapsed={collapsed}
          user={user}
          onLogout={logout}
        />
      </div>

      {/* Main Container */}
      <div className={`
        flex-1 flex flex-col min-w-0 transition-all duration-200
        ${isRTL
          ? collapsed ? 'lg:mr-18' : 'lg:mr-64'
          : collapsed ? 'lg:ml-18' : 'lg:ml-64'
        }
      `}>
        {/* Top Header : Compact, fin et non-sticky */}
        <header className="h-11 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0a0a0a] px-3 sm:px-4 flex items-center justify-between">
          {/* Bouton de repli/ouverture de la sidebar avec l'icône PanelLeft réduite */}
          <button
            type="button"
            onClick={() => {
              if (window.innerWidth < 1024) {
                setMobileOpen(!mobileOpen)
              } else {
                setCollapsed(!collapsed)
              }
            }}
            title={collapsed ? 'Agrandir la sidebar' : 'Réduire la sidebar'}
            className="p-1.5 rounded-lg text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900 transition cursor-pointer"
          >
            <PanelLeft className="w-4 h-4" />
          </button>

          {/* Droite : Globe (Langue) + Thème (Clair/Sombre) */}
          <div className="flex items-center gap-2">
            <HeaderControls />
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardOverview
              onNavigateTab={(tab) => handleNavigate(tab)}
            />
          )}

          {activeTab === 'students' && (
            <StudentsManagement
              initialOpenModal={navPayload?.openCreateModal}
              onNavigate={(tab, payload) => handleNavigate(tab, payload)}
            />
          )}

          {activeTab === 'formations_niveaux' && (
            <FormationsNiveauxManagement />
          )}

          {activeTab === 'fees' && (
            <FeesManagement />
          )}

          {activeTab === 'schedules' && (
            <SchedulesManagement
              initialStudentId={navPayload?.studentId}
            />
          )}

          {activeTab === 'installments' && (
            <InstallmentsManagement
              onPayInstallment={(installment) => handleNavigate('payments', { openCreateModal: true, installment })}
            />
          )}

          {activeTab === 'payments' && (
            <PaymentsManagement
              preselectedInstallment={navPayload?.installment}
              initialOpenModal={navPayload?.openCreateModal}
            />
          )}

          {activeTab === 'receipts' && (
            <ReceiptsManagement />
          )}

          {activeTab === 'reminders' && (
            <RemindersManagement />
          )}

          {activeTab === 'archives' && (
            <ArchivedStudentsManagement />
          )}

          {activeTab === 'accounts' && (
            <AccountsManagement />
          )}

          {activeTab === 'reports' && (
            <ReportsManagement />
          )}

          {activeTab === 'settings' && (
            <SettingsManagement />
          )}
        </main>
      </div>
    </div>
  )
}
