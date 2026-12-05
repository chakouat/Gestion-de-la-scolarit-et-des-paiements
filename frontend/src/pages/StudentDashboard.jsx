import React, { useState, useEffect, useMemo } from 'react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import { useToast } from '../context/ToastContext'
import HeaderControls from '../components/HeaderControls'
import StudentSidebar from '../components/student/StudentSidebar'
import {
  Wallet,
  Calendar,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Printer,
  GraduationCap,
  Building,
  Lock,
  Save,
  Eye,
  EyeOff,
  Mail,
  Phone,
  PanelLeft,
  ChevronRight,
  RefreshCw,
  X,
} from 'lucide-react'
import OfficialReceiptDocument from '../components/common/OfficialReceiptDocument'

export default function StudentDashboard() {
  const { user, logout, updateUser } = useAuth()
  const { t, isRTL } = useLanguage()
  const { toast } = useToast()

  const [activeTab, setActiveTab] = useState('overview') // 'overview' | 'installments' | 'payments' | 'reminders' | 'profile'
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const [overview, setOverview] = useState(null)
  const [profileData, setProfileData] = useState(null)
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [receiptModal, setReceiptModal] = useState(null)

  // Formulaire Mon Profil & Sécurité
  const [email, setEmail] = useState(user?.email || '')
  const [telephone, setTelephone] = useState(user?.etudiant?.telephone || user?.telephone || '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)

  const handleNavigate = (tab) => {
    setActiveTab(tab)
    setMobileOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const fetchData = async () => {
    setLoading(true)
    try {
      const [resOverview, resPayments, resProfile] = await Promise.all([
        api.get('/student/financial-overview'),
        api.get('/student/payments'),
        api.get('/student/profile'),
      ])
      if (resOverview.data?.status === 'success') {
        setOverview(resOverview.data.data)
      }
      if (resPayments.data?.status === 'success') {
        setPayments(resPayments.data.data?.data || resPayments.data.data || [])
      }
      if (resProfile.data?.status === 'success') {
        const prof = resProfile.data.data
        setProfileData(prof)
        setEmail(prof?.user?.email || '')
        setTelephone(prof?.etudiant?.telephone || prof?.user?.telephone || '')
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
    new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD', maximumFractionDigits: 2 }).format(val || 0)

  const formatDate = (d) => {
    if (!d) return '-'
    return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
  }

  const getStatusBadge = (status, isLate = false) => {
    const normalized = (status || '').toLowerCase()
    if (normalized === 'payé' || normalized === 'paye') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
          <CheckCircle2 className="w-3 h-3" />
          {t('status_paye')}
        </span>
      )
    }
    if (normalized === 'en retard' || normalized === 'en_retard' || isLate) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">
          <AlertTriangle className="w-3 h-3" />
          {t('status_en_retard')}
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
        <Clock className="w-3 h-3" />
        {t('status_en_attente')}
      </span>
    )
  }

  const summary = overview?.synthese || overview?.summary || {
    total_frais: 0,
    total_paye: 0,
    reste_a_payer: 0,
    nb_echeances_total: 0,
    nb_echeances_payees: 0,
    nb_echeances_en_attente: 0,
    nb_echeances_en_retard: 0,
  }

  const installmentsList = useMemo(() => {
    if (overview?.echeances) return overview.echeances
    if (!overview?.echeanciers) return []
    const items = []
    overview.echeanciers.forEach((ech) => {
      ;(ech.echeances || []).forEach((tranche, idx) => {
        items.push({
          ...tranche,
          trancheIndex: idx + 1,
          echeancierLibelle: ech.libelle || 'Frais de scolarité',
          formationNom: ech.formation,
          niveauNom: ech.niveau,
          anneeScolaire: ech.annee_scolaire,
        })
      })
    })
    return items.sort((a, b) => new Date(a.date_limite) - new Date(b.date_limite))
  }, [overview])

  const upcomingInstallments = useMemo(() => {
    return installmentsList.filter((e) => {
      const s = (e.statut || '').toLowerCase()
      return s !== 'payé' && s !== 'paye'
    })
  }, [installmentsList])

  const remindersList = overview?.relances || []
  const recoveryRate = summary.total_frais > 0 ? Math.round((summary.total_paye / summary.total_frais) * 100) : 0
  const overdueCount = summary.nb_echeances_en_retard ?? summary.echeances_en_retard ?? 0

  const studentInfo = {
    nomComplet:
      profileData?.user?.nom_complet ||
      user?.nom_complet ||
      `${user?.nom || ''} ${user?.prenom || ''}`.trim() ||
      'Étudiant',
    email: profileData?.user?.email || user?.email || '-',
    telephone:
      profileData?.etudiant?.telephone ||
      user?.etudiant?.telephone ||
      user?.telephone ||
      'Non renseigné',
    matricule:
      overview?.etudiant_info?.numero_etudiant ||
      profileData?.etudiant?.numero_etudiant ||
      user?.etudiant?.numero_etudiant ||
      '-',
    formation:
      overview?.etudiant_info?.formation ||
      profileData?.etudiant?.formation ||
      profileData?.etudiant?.filiere ||
      user?.etudiant?.filiere ||
      'Non renseignée',
    niveau:
      overview?.etudiant_info?.niveau ||
      profileData?.etudiant?.niveau ||
      user?.etudiant?.niveau ||
      'Non renseigné',
    anneeScolaire:
      overview?.etudiant_info?.annee_scolaire ||
      profileData?.etudiant?.annee_scolaire ||
      user?.etudiant?.annee_scolaire ||
      '2026-2027',
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    if (password && password.length < 8) {
      toast.error('Le nouveau mot de passe doit comporter au moins 8 caractères.')
      return
    }
    if (password && password !== passwordConfirmation) {
      toast.error('La confirmation du mot de passe ne correspond pas.')
      return
    }
    if (password && !currentPassword) {
      toast.error('Veuillez saisir votre mot de passe actuel.')
      return
    }

    setSavingProfile(true)
    try {
      const payload = {
        nom: profileData?.user?.nom || user?.nom,
        prenom: profileData?.user?.prenom || user?.prenom,
        email,
        telephone,
      }
      if (password) {
        payload.current_password = currentPassword
        payload.password = password
        payload.password_confirmation = passwordConfirmation
      }

      const res = await api.put('/profile', payload)
      if (res.data?.status === 'success') {
        updateUser(res.data.user)
        toast.success('Votre profil a été mis à jour.')
        setCurrentPassword('')
        setPassword('')
        setPasswordConfirmation('')
        fetchData()
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          err.response?.data?.errors?.current_password?.[0] ||
          'Erreur lors de la mise à jour du profil.'
      )
    } finally {
      setSavingProfile(false)
    }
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

      {/* Sidebar (identique à la structure Admin) */}
      <div
        className={`fixed top-0 bottom-0 z-40 transition-transform duration-200 ease-in-out ${
          isRTL ? 'right-0' : 'left-0'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <StudentSidebar
          activeTab={activeTab}
          setActiveTab={handleNavigate}
          collapsed={collapsed}
          user={{ ...user, nom_complet: studentInfo.nomComplet }}
          onLogout={logout}
          remindersCount={remindersList.length}
        />
      </div>

      {/* Main Container */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          isRTL
            ? collapsed
              ? 'lg:mr-18'
              : 'lg:mr-64'
            : collapsed
            ? 'lg:ml-18'
            : 'lg:ml-64'
        }`}
      >
        {/* Top Header : identique à AdminDashboard */}
        <header className="h-11 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0a0a0a] px-3 sm:px-4 flex items-center justify-between">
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

          <div className="flex items-center gap-2">
            <HeaderControls />
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {loading ? (
            <div className="py-24 flex flex-col items-center justify-center space-y-3">
              <div className="w-7 h-7 rounded-full border-2 border-neutral-900 dark:border-white border-t-transparent animate-spin" />
              <p className="text-xs text-neutral-500">Chargement de votre espace étudiant...</p>
            </div>
          ) : activeTab === 'overview' ? (
            <div className="space-y-6 animate-in fade-in duration-150">
              {/* En-tête Aperçu */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-neutral-900 dark:text-white">
                    Tableau de bord étudiant
                  </h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Situation financière, échéances et historique de scolarité
                  </p>
                </div>

                <button
                  type="button"
                  onClick={fetchData}
                  className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition cursor-pointer self-start sm:self-auto"
                  title="Actualiser"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>

              {/* Carte Académique */}
              <div className="p-5 sm:p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-center text-neutral-700 dark:text-neutral-200">
                      <GraduationCap className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                        {studentInfo.nomComplet}
                      </h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                        {studentInfo.email} &bull; {studentInfo.telephone}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs">
                      <span className="text-neutral-400 block text-[10px] uppercase font-semibold">Matricule</span>
                      <span className="font-mono font-bold text-neutral-900 dark:text-white">
                        {studentInfo.matricule}
                      </span>
                    </div>
                    <div className="px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs">
                      <span className="text-neutral-400 block text-[10px] uppercase font-semibold">Formation & Niveau</span>
                      <span className="font-semibold text-neutral-900 dark:text-white">
                        {studentInfo.formation} - {studentInfo.niveau}
                      </span>
                    </div>
                    <div className="px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs">
                      <span className="text-neutral-400 block text-[10px] uppercase font-semibold">Année</span>
                      <span className="font-mono font-semibold text-neutral-900 dark:text-white">
                        {studentInfo.anneeScolaire}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* KPIs Financiers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] space-y-2">
                  <div className="flex items-center justify-between text-xs text-neutral-500">
                    <span className="uppercase tracking-wider font-semibold text-[11px]">{t('total_fees')}</span>
                    <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                      <Building className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-xl font-bold text-neutral-900 dark:text-white tracking-tight">
                    {formatMoney(summary.total_frais)}
                  </div>
                  <p className="text-[11px] text-neutral-500">Total contracté dans vos échéanciers</p>
                </div>

                <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] space-y-2">
                  <div className="flex items-center justify-between text-xs text-neutral-500">
                    <span className="uppercase tracking-wider font-semibold text-[11px]">{t('total_collected')}</span>
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight">
                    {formatMoney(summary.total_paye)}
                  </div>
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                    {recoveryRate}% du montant total réglé
                  </p>
                </div>

                <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] space-y-2">
                  <div className="flex items-center justify-between text-xs text-neutral-500">
                    <span className="uppercase tracking-wider font-semibold text-[11px]">{t('remaining_due')}</span>
                    <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                      <Wallet className="w-4 h-4" />
                    </div>
                  </div>
                  <div className={`text-xl font-bold tracking-tight ${summary.reste_a_payer > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-neutral-900 dark:text-white'}`}>
                    {formatMoney(summary.reste_a_payer)}
                  </div>
                  <p className="text-[11px] text-neutral-500">Solde restant à régler</p>
                </div>

                <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] space-y-2">
                  <div className="flex items-center justify-between text-xs text-neutral-500">
                    <span className="uppercase tracking-wider font-semibold text-[11px]">Échéances en retard</span>
                    <div className="w-8 h-8 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                  </div>
                  <div className={`text-xl font-bold tracking-tight ${overdueCount > 0 ? 'text-red-600 dark:text-red-400' : 'text-neutral-900 dark:text-white'}`}>
                    {overdueCount}
                  </div>
                  <p className="text-[11px] text-neutral-500">
                    {overdueCount > 0 ? 'À régulariser rapidement' : 'Situation à jour'}
                  </p>
                </div>
              </div>

              {/* Prochaines échéances à régler */}
              <div className="p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-blue-500" />
                    <h3 className="font-semibold text-sm text-neutral-900 dark:text-white">
                      Prochaines échéances à payer
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNavigate('installments')}
                    className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    Voir tout <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="divide-y divide-neutral-100 dark:divide-neutral-900">
                  {upcomingInstallments.length === 0 ? (
                    <p className="text-xs text-neutral-500 py-6 text-center">
                      Aucune échéance en attente. Tous vos frais sont réglés !
                    </p>
                  ) : (
                    upcomingInstallments.slice(0, 5).map((ech) => (
                      <div key={ech.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold text-neutral-900 dark:text-white truncate">
                            Tranche #{ech.trancheIndex} &bull; {ech.echeancierLibelle}
                          </p>
                          <p className="text-[11px] text-neutral-500">
                            Date limite : {formatDate(ech.date_limite)}
                          </p>
                        </div>
                        <div className="text-right shrink-0 flex items-center gap-3">
                          <p className="font-bold text-neutral-900 dark:text-white">
                            {formatMoney(Math.max(0, parseFloat(ech.montant) - parseFloat(ech.montant_paye || 0)))}
                          </p>
                          {getStatusBadge(ech.statut, ech.is_late)}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : activeTab === 'installments' ? (
            <div className="space-y-6 animate-in fade-in duration-150">
              <div>
                <h2 className="text-lg font-bold text-neutral-900 dark:text-white">Mes Échéances de paiement</h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Calendrier complet de vos tranches de scolarité ({installmentsList.length} tranche(s))
                </p>
              </div>

              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] overflow-hidden">
                {installmentsList.length === 0 ? (
                  <div className="py-16 text-center text-xs text-neutral-400">
                    Aucune échéance de paiement n'a encore été attribuée à votre compte.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-900/40 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                          <th className="py-3.5 px-4">Tranche / Frais</th>
                          <th className="py-3.5 px-4">Date limite</th>
                          <th className="py-3.5 px-4">Montant total</th>
                          <th className="py-3.5 px-4">Payé</th>
                          <th className="py-3.5 px-4">Reste à payer</th>
                          <th className="py-3.5 px-4 text-right">Statut</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100 dark:divide-neutral-900 text-xs">
                        {installmentsList.map((ech, idx) => {
                          const reste = Math.max(0, parseFloat(ech.montant) - parseFloat(ech.montant_paye || 0))
                          return (
                            <tr key={ech.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition">
                              <td className="py-3.5 px-4">
                                <span className="font-semibold text-neutral-900 dark:text-white block">
                                  Tranche #{ech.trancheIndex || idx + 1}
                                </span>
                                <span className="text-[11px] text-neutral-500">
                                  {ech.echeancierLibelle || 'Frais de scolarité'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 font-mono text-neutral-600 dark:text-neutral-300">
                                {formatDate(ech.date_limite)}
                              </td>
                              <td className="py-3.5 px-4 font-medium text-neutral-900 dark:text-white">
                                {formatMoney(ech.montant)}
                              </td>
                              <td className="py-3.5 px-4 font-medium text-emerald-600 dark:text-emerald-400">
                                {formatMoney(ech.montant_paye)}
                              </td>
                              <td className="py-3.5 px-4 font-medium text-neutral-900 dark:text-white">
                                {formatMoney(reste)}
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                {getStatusBadge(ech.statut, ech.is_late)}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : activeTab === 'payments' ? (
            <div className="space-y-6 animate-in fade-in duration-150">
              <div>
                <h2 className="text-lg font-bold text-neutral-900 dark:text-white">Mes Paiements & Reçus</h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Historique de vos règlements validés et téléchargement de vos reçus officiels ({payments.length})
                </p>
              </div>

              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] overflow-hidden">
                {payments.length === 0 ? (
                  <div className="py-16 text-center text-xs text-neutral-400">
                    Aucun paiement enregistré pour le moment.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-900/40 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                          <th className="py-3.5 px-4">N° Reçu</th>
                          <th className="py-3.5 px-4">Date</th>
                          <th className="py-3.5 px-4">Mode</th>
                          <th className="py-3.5 px-4">Montant payé</th>
                          <th className="py-3.5 px-4">Référence</th>
                          <th className="py-3.5 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100 dark:divide-neutral-900 text-xs">
                        {payments.map((p) => (
                          <tr key={p.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition">
                            <td className="py-3.5 px-4 font-mono font-bold text-neutral-900 dark:text-white">
                              {p.recu?.numero_recu || `REC-${p.id}`}
                            </td>
                            <td className="py-3.5 px-4 font-mono text-neutral-600 dark:text-neutral-300">
                              {formatDate(p.date_paiement)}
                            </td>
                            <td className="py-3.5 px-4 capitalize text-neutral-700 dark:text-neutral-300">
                              {p.mode_paiement?.replace('_', ' ') || 'Virement'}
                            </td>
                            <td className="py-3.5 px-4 font-bold text-emerald-600 dark:text-emerald-400">
                              {formatMoney(p.montant)}
                            </td>
                            <td className="py-3.5 px-4 font-mono text-neutral-500">
                              {p.reference_transaction || p.reference || '-'}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <button
                                onClick={() => setReceiptModal(p)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 font-medium text-xs text-neutral-900 dark:text-white transition cursor-pointer"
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
            </div>
          ) : activeTab === 'reminders' ? (
            <div className="space-y-6 animate-in fade-in duration-150">
              <div>
                <h2 className="text-lg font-bold text-neutral-900 dark:text-white">Mes Relances</h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Notifications et rappels envoyés par l'administration concernant vos échéances
                </p>
              </div>

              <div className="p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e]">
                {remindersList.length === 0 ? (
                  <div className="py-12 text-center space-y-2">
                    <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
                    <p className="text-xs text-neutral-500">
                      Aucune relance reçue. Votre dossier est à jour.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-900">
                    {remindersList.map((rel) => (
                      <div key={rel.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                              {rel.canal || 'Relance'}
                            </span>
                            <span className="text-[11px] font-mono text-neutral-400">
                              {formatDate(rel.date_envoi)}
                            </span>
                          </div>
                          <p className="text-neutral-800 dark:text-neutral-200 font-medium">
                            {rel.message}
                          </p>
                        </div>
                        <span className="text-[11px] font-semibold text-neutral-500 shrink-0">
                          {rel.statut || 'Envoyée'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Mon Profil & Sécurité */
            <div className="max-w-4xl space-y-6 animate-in fade-in duration-150">
              <div>
                <h2 className="text-lg font-bold text-neutral-900 dark:text-white">Mon profil</h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Consultez vos informations académiques et mettez à jour vos coordonnées ou votre mot de passe.
                </p>
              </div>

              <form
                onSubmit={handleSaveProfile}
                className="p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] space-y-6"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-1">
                      Nom complet
                    </label>
                    <input
                      type="text"
                      disabled
                      value={studentInfo.nomComplet}
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-neutral-100 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-800 text-neutral-500 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-1">
                      Matricule
                    </label>
                    <input
                      type="text"
                      disabled
                      value={studentInfo.matricule}
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs font-mono bg-neutral-100 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-800 text-neutral-500 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-1">
                      Adresse e-mail
                    </label>
                    <div className="relative">
                      <Mail className="w-3.5 h-3.5 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full pl-9 pr-3.5 py-2.5 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-1">
                      Téléphone
                    </label>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={telephone}
                        onChange={(e) => setTelephone(e.target.value)}
                        placeholder="Ex: 06 12 34 56 78"
                        className="w-full pl-9 pr-3.5 py-2.5 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Sécurité / Mot de passe */}
                <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 dark:text-white">
                    <Lock className="w-4 h-4 text-neutral-500" />
                    <span>Modifier le mot de passe (optionnel)</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] text-neutral-500 mb-1">Mot de passe actuel</label>
                      <div className="relative">
                        <input
                          type={showCurrentPassword ? 'text' : 'password'}
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white focus:outline-none pr-9"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                        >
                          {showCurrentPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] text-neutral-500 mb-1">Nouveau mot de passe</label>
                      <div className="relative">
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Min. 8 caractères"
                          className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white focus:outline-none pr-9"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                        >
                          {showNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] text-neutral-500 mb-1">Confirmer le mot de passe</label>
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        value={passwordConfirmation}
                        onChange={(e) => setPasswordConfirmation(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 text-xs font-semibold hover:opacity-90 transition cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingProfile ? 'Enregistrement...' : 'Enregistrer les modifications'}</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </main>
      </div>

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
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-neutral-200 hover:bg-neutral-50 text-neutral-700 transition cursor-pointer"
              >
                Fermer
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-neutral-900 text-white hover:bg-neutral-800 transition flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimer le reçu</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
