import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import HeaderControls from '../components/HeaderControls'
import {
  LogOut,
  Wallet,
  FileText,
  Calendar,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Printer,
  ChevronRight,
  GraduationCap,
  Sparkles,
  CreditCard,
  Building,
  User,
  ShieldCheck,
  X,
} from 'lucide-react'
import appLogo from '../assets/logo.png'
import OfficialReceiptDocument from '../components/common/OfficialReceiptDocument'

export default function StudentDashboard() {
  const { user, logout } = useAuth()
  const { t } = useLanguage()

  const [overview, setOverview] = useState(null)
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('installments') // 'installments' | 'payments'
  const [receiptModal, setReceiptModal] = useState(null)

  const token = localStorage.getItem('zen_token')
  const authHeader = { headers: { Authorization: `Bearer ${token}` } }

  const fetchData = async () => {
    setLoading(true)
    try {
      const [resOverview, resPayments] = await Promise.all([
        axios.get('/api/student/financial-overview', authHeader),
        axios.get('/api/student/payments', authHeader),
      ])
      if (resOverview.data?.status === 'success') {
        setOverview(resOverview.data.data)
      }
      if (resPayments.data?.status === 'success') {
        setPayments(resPayments.data.data?.data || resPayments.data.data || [])
      }
    } catch (err) {
      console.error('Failed to load student data:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const formatMoney = (val) =>
    new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD', maximumFractionDigits: 0 }).format(val || 0)

  const formatDate = (d) => {
    if (!d) return '-'
    return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'paye':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3" />
            {t('status_paye')}
          </span>
        )
      case 'en_retard':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 animate-pulse">
            <AlertTriangle className="w-3 h-3" />
            {t('status_en_retard')}
          </span>
        )
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            <Clock className="w-3 h-3" />
            {t('status_en_attente')}
          </span>
        )
    }
  }

  const summary = overview?.summary || {
    total_frais: 0,
    total_paye: 0,
    reste_a_payer: 0,
    total_echeances: 0,
    echeances_payees: 0,
    echeances_en_attente: 0,
    echeances_en_retard: 0,
  }

  const recoveryRate = summary.total_frais > 0 ? Math.round((summary.total_paye / summary.total_frais) * 100) : 0

  return (
    <div className="min-h-screen bg-neutral-100 dark:bg-[#0a0a0a] text-neutral-900 dark:text-neutral-100 flex flex-col transition-colors duration-200 antialiased">
      {/* Top Header : Défile avec la page (non-sticky) */}
      <header className="h-16 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0a0a0a] px-4 sm:px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center p-1.5">
            <img src={appLogo} alt="Logo" className="h-full w-auto object-contain" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm tracking-tight text-neutral-900 dark:text-white">Nexoria</span>
              <span className="text-neutral-400 dark:text-neutral-600">•</span>
              <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">{t('student_space')}</span>
            </div>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {t('welcome')}, <span className="font-medium text-neutral-900 dark:text-white">{user?.nom_complet}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <HeaderControls />
          <button
            onClick={logout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t('logout')}</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Student Academic Card */}
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-5 sm:p-6 shadow-none">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-center text-neutral-700 dark:text-neutral-200">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-base font-bold text-neutral-900 dark:text-white">
                  {user?.etudiant?.nom} {user?.etudiant?.prenom}
                </h1>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  {user?.email} • {user?.etudiant?.telephone || 'Téléphone non renseigné'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs">
                <span className="text-neutral-400 block text-[10px] uppercase font-semibold">Matricule</span>
                <span className="font-mono font-bold text-neutral-900 dark:text-white">
                  {user?.etudiant?.numero_etudiant || '-'}
                </span>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs">
                <span className="text-neutral-400 block text-[10px] uppercase font-semibold">Filière & Niveau</span>
                <span className="font-semibold text-neutral-900 dark:text-white">
                  {user?.etudiant?.filiere || 'Génie Informatique'} - {user?.etudiant?.niveau || 'S5'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Financial KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Total Frais */}
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-5 shadow-none space-y-2">
            <div className="flex items-center justify-between text-xs text-neutral-500">
              <span>{t('total_fees')}</span>
              <div className="w-8 h-8 rounded-xl bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center text-neutral-700 dark:text-neutral-300">
                <Building className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl font-bold text-neutral-900 dark:text-white tracking-tight">
              {formatMoney(summary.total_frais)}
            </div>
            <p className="text-[11px] text-neutral-500">Montant total de la formation contractée</p>
          </div>

          {/* Total Payé */}
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-5 shadow-none space-y-2">
            <div className="flex items-center justify-between text-xs text-neutral-500">
              <span>{t('total_collected')}</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight">
              {formatMoney(summary.total_paye)}
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-neutral-500">
                <span>Progression :</span>
                <span className="font-semibold text-neutral-700 dark:text-neutral-300">{recoveryRate}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, recoveryRate)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Reste à Payer */}
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-5 shadow-none space-y-2">
            <div className="flex items-center justify-between text-xs text-neutral-500">
              <span>{t('remaining_due')}</span>
              <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <div className={`text-xl font-bold tracking-tight ${summary.reste_a_payer > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-neutral-900 dark:text-white'}`}>
              {formatMoney(summary.reste_a_payer)}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-neutral-500">
              <span>{summary.echeances_en_retard > 0 ? `${summary.echeances_en_retard} en retard` : 'Situation à jour'}</span>
            </div>
          </div>
        </div>

        {/* Tabs: Échéances / Reçus */}
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 overflow-hidden shadow-none">
          <div className="border-b border-neutral-200 dark:border-neutral-800 px-6 pt-4 flex items-center gap-6">
            <button
              onClick={() => setActiveTab('installments')}
              className={`pb-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition ${
                activeTab === 'installments'
                  ? 'border-neutral-900 text-neutral-900 dark:border-white dark:text-white'
                  : 'border-transparent text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>Échéances de paiement ({overview?.echeances?.length || 0})</span>
            </button>

            <button
              onClick={() => setActiveTab('payments')}
              className={`pb-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition ${
                activeTab === 'payments'
                  ? 'border-neutral-900 text-neutral-900 dark:border-white dark:text-white'
                  : 'border-transparent text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Historique & Reçus ({payments?.length || 0})</span>
            </button>
          </div>

          <div className="p-6">
            {loading ? (
              <div className="py-16 flex flex-col items-center justify-center space-y-3">
                <div className="w-7 h-7 rounded-full border-2 border-neutral-900 dark:border-white border-t-transparent animate-spin" />
                <p className="text-xs text-neutral-500">Chargement de votre situation financière...</p>
              </div>
            ) : activeTab === 'installments' ? (
              <div className="space-y-4">
                {(!overview?.echeances || overview.echeances.length === 0) ? (
                  <div className="py-12 text-center text-xs text-neutral-400">
                    Aucune échéance de paiement n'a encore été attribuée à votre compte.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-neutral-200 dark:border-neutral-800 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
                          <th className="py-3 px-3">N° / Description</th>
                          <th className="py-3 px-3">Date limite</th>
                          <th className="py-3 px-3">Montant total</th>
                          <th className="py-3 px-3">Payé</th>
                          <th className="py-3 px-3">Reste à payer</th>
                          <th className="py-3 px-3 text-right">Statut</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100 dark:divide-neutral-900 text-xs">
                        {overview.echeances.map((ech, idx) => {
                          const reste = Math.max(0, parseFloat(ech.montant) - parseFloat(ech.montant_paye || 0))
                          return (
                            <tr key={ech.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition">
                              <td className="py-3 px-3 font-semibold text-neutral-900 dark:text-white">
                                Tranche #{idx + 1}
                              </td>
                              <td className="py-3 px-3 font-mono text-neutral-600 dark:text-neutral-300">
                                {formatDate(ech.date_limite)}
                              </td>
                              <td className="py-3 px-3 font-medium text-neutral-900 dark:text-white">
                                {formatMoney(ech.montant)}
                              </td>
                              <td className="py-3 px-3 font-medium text-emerald-600 dark:text-emerald-400">
                                {formatMoney(ech.montant_paye)}
                              </td>
                              <td className="py-3 px-3 font-medium text-neutral-900 dark:text-white">
                                {formatMoney(reste)}
                              </td>
                              <td className="py-3 px-3 text-right">
                                {getStatusBadge(ech.statut)}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {payments.length === 0 ? (
                  <div className="py-12 text-center text-xs text-neutral-400">
                    Aucun paiement enregistré pour le moment.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-neutral-200 dark:border-neutral-800 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
                          <th className="py-3 px-3">N° Reçu</th>
                          <th className="py-3 px-3">Date</th>
                          <th className="py-3 px-3">Mode</th>
                          <th className="py-3 px-3">Montant payé</th>
                          <th className="py-3 px-3">Référence</th>
                          <th className="py-3 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100 dark:divide-neutral-900 text-xs">
                        {payments.map((p) => (
                          <tr key={p.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition">
                            <td className="py-3 px-3 font-mono font-bold text-neutral-900 dark:text-white">
                              {p.recu?.numero_recu || `REC-${p.id}`}
                            </td>
                            <td className="py-3 px-3 font-mono text-neutral-600 dark:text-neutral-300">
                              {formatDate(p.date_paiement)}
                            </td>
                            <td className="py-3 px-3 capitalize text-neutral-700 dark:text-neutral-300">
                              {p.mode_paiement?.replace('_', ' ') || 'Virement'}
                            </td>
                            <td className="py-3 px-3 font-bold text-emerald-600 dark:text-emerald-400">
                              {formatMoney(p.montant)}
                            </td>
                            <td className="py-3 px-3 font-mono text-neutral-500">
                              {p.reference_transaction || '-'}
                            </td>
                            <td className="py-3 px-3 text-right">
                              <button
                                onClick={() => setReceiptModal(p)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 font-medium text-xs text-neutral-900 dark:text-white transition"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Reçu officiel</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Official Receipt Printable Modal */}
      {receiptModal && (
        <div className="receipt-print-modal-backdrop fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="receipt-print-modal-card bg-white text-neutral-900 rounded-2xl max-w-2xl w-full p-6 shadow-2xl relative animate-in fade-in zoom-in-95 my-8">
            <button
              onClick={() => setReceiptModal(null)}
              className="no-print absolute top-4 right-4 p-1.5 rounded-lg text-neutral-400 hover:text-neutral-900"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Document officiel avec cachet de l'établissement et sans logo app */}
            <div className="receipt-print-scroll max-h-[75vh] overflow-y-auto mt-4">
              <OfficialReceiptDocument
                receiptData={{
                  ...receiptModal,
                  etudiant: {
                    ...(receiptModal.etudiant || {}),
                    ...(user?.etudiant || {}),
                    user: user || {},
                  },
                }}
                printId="student-receipt-print"
              />
            </div>

            <div className="no-print mt-5 flex items-center justify-end gap-3 pt-3 border-t border-neutral-100">
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-neutral-200 hover:bg-neutral-50 text-neutral-700 transition"
              >
                Fermer
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-neutral-900 text-white hover:bg-neutral-800 transition flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimer le reçu</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 py-4 text-center text-xs text-neutral-400">
        Nexoria • Portail Scolarité et Finances Étudiant
      </footer>
    </div>
  )
}
