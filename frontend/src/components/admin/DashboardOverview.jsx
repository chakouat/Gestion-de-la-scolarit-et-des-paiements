import React, { useState, useEffect } from 'react'
import api from '../../services/api'
import { useLanguage } from '../../context/LanguageContext'
import {
  Users,
  UserCheck,
  Receipt,
  Wallet,
  AlertTriangle,
  Clock,
  TrendingUp,
  CreditCard,
  Calendar,
  ArrowRight,
  ChevronRight,
  GraduationCap,
  Plus,
  RefreshCw,
} from 'lucide-react'

export default function DashboardOverview({ data: initialData, loading: initialLoading, onNavigate, onNavigateTab }) {
  const { t } = useLanguage()
  const [data, setData] = useState(initialData || null)
  const [loading, setLoading] = useState(initialLoading ?? !initialData)
  const [error, setError] = useState(null)

  const handleNav = onNavigateTab || onNavigate || (() => { })

  const fetchOverview = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get('/admin/dashboard/overview')
      if (res.data?.status === 'success') {
        setData(res.data.data)
      } else {
        setError('Impossible de récupérer les indicateurs.')
      }
    } catch (err) {
      console.error('Failed to load overview:', err)
      setError('Erreur lors du chargement des indicateurs en temps réel.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!initialData) {
      fetchOverview()
    } else {
      setData(initialData)
    }
  }, [initialData])

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-4">
        <div className="w-8 h-8 rounded-full border-2 border-neutral-900 dark:border-white border-t-transparent animate-spin" />
        <p className="text-xs text-neutral-500 font-medium">Chargement des indicateurs réels en base de données...</p>
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-3">
        <p className="text-xs text-red-500">{error}</p>
        <button
          onClick={fetchOverview}
          className="px-3 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-800"
        >
          Réessayer
        </button>
      </div>
    )
  }

  if (!data) return null

  const { kpis, charts, activites, prochaines_echeances, alertes_financieres } = data

  const formatMoney = (amount) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
      maximumFractionDigits: 0,
    }).format(amount || 0)
  }

  const totalStatusCount = Math.max(
    1,
    charts.repartition_statuts.payees + charts.repartition_statuts.en_attente + charts.repartition_statuts.en_retard
  )

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* En-tête de section avec bouton rafraîchir */}
      <div className="flex items-center justify-between pb-2">
        <div>
          <h1 className="text-base font-bold text-neutral-900 dark:text-white">{t('dashboard_title')}</h1>
          <p className="text-xs text-neutral-500 mt-0.5">{t('dashboard_subtitle')}</p>
        </div>
        <button
          onClick={fetchOverview}
          title={t('refresh')}
          className="p-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-900 text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* 2.2 — 8 Cartes Statistiques Clés (Données Réelles) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 : Total Étudiants */}
        <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] shadow-none space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">{t('total_students')}</span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
              {kpis.total_etudiants}
            </div>
            <p className="text-xs text-neutral-500 mt-1">{t('students_enrolled_total')}</p>
          </div>
        </div>

        {/* KPI 2 : Nombre d'Étudiants Actifs */}
        <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] shadow-none space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">{t('active_students')}</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
              {kpis.etudiants_actifs}
            </div>
            <p className="text-xs text-neutral-500 mt-1">{t('active_enrolled_accounts')}</p>
          </div>
        </div>

        {/* KPI 3 : Total Frais de Scolarité */}
        <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] shadow-none space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">{t('total_fees')}</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
              {formatMoney(kpis.total_frais)}
            </div>
            <p className="text-xs text-neutral-500 mt-1">{t('total_contracted_schedules')}</p>
          </div>
        </div>

        {/* KPI 4 : Total Paiements Encaissés */}
        <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] shadow-none space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">{t('total_collected')}</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
              {formatMoney(kpis.total_paye)}
            </div>
            <p className="text-xs text-neutral-500 mt-1 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
              <span>{kpis.taux_recouvrement}% {t('of_total_amount')}</span>
            </p>
          </div>
        </div>

        {/* KPI 5 : Montant Restant à Payer */}
        <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] shadow-none space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">{t('remaining_due')}</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-amber-600 dark:text-amber-400">
            {formatMoney(kpis.reste_a_payer)}
          </div>
          <p className="text-[11px] text-neutral-500">{t('remaining_to_collect')}</p>
        </div>

        {/* KPI 6 : Échéances en Attente */}
        <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] shadow-none space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">{t('pending_installments')}</span>
            <Clock className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-xl font-bold text-neutral-900 dark:text-white">
            {kpis.echeances_en_attente}
          </div>
          <p className="text-[11px] text-neutral-500">{t('upcoming_or_partial')}</p>
        </div>

        {/* KPI 7 : Échéances en Retard */}
        <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] shadow-none space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">{t('overdue_installments')}</span>
            <AlertTriangle className="w-4 h-4 text-red-500" />
          </div>
          <div className="text-xl font-bold text-red-600 dark:text-red-400">
            {kpis.echeances_en_retard}
          </div>
          <p className="text-[11px] text-neutral-500">{t('deadline_passed')}</p>
        </div>

        {/* KPI 8 : Nombre de Paiements Effectués */}
        <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] shadow-none space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">{t('payments_count')}</span>
            <CreditCard className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-bold text-neutral-900 dark:text-white">
            {kpis.total_paiements}
          </div>
          <p className="text-[11px] text-neutral-500">{t('validated_transactions')}</p>
        </div>
      </div>

      {/* 2.3 — Graphiques Statistiques Réels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Graphique 1 : Évolution mensuelle des encaissements */}
        <div className="lg:col-span-2 p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-sm text-neutral-900 dark:text-white">
                {t('monthly_collections_title')}
              </h3>
              <p className="text-xs text-neutral-500 mt-0.5">{t('monthly_collections_sub')}</p>
            </div>
            <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
              MAD
            </span>
          </div>

          {/* Bar Chart SVG Responsive */}
          <div className="h-56 w-full flex items-end gap-3 sm:gap-6 pt-6 pb-2 px-2 border-b border-neutral-200 dark:border-neutral-800">
            {charts.evolution_mensuelle.map((item, idx) => {
              const maxVal = Math.max(...charts.evolution_mensuelle.map((x) => x.total), 1000)
              const heightPercent = Math.max(6, Math.round((item.total / maxVal) * 100))
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group relative">
                  {/* Tooltip au survol */}
                  <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-neutral-900 text-white text-[11px] font-semibold py-1 px-2.5 rounded-lg shadow-lg pointer-events-none whitespace-nowrap z-10">
                    {formatMoney(item.total)}
                  </div>
                  <div className="w-full max-w-[42px] bg-neutral-200 dark:bg-neutral-800 hover:bg-neutral-900 dark:hover:bg-white rounded-xl transition-all duration-200 relative overflow-hidden" style={{ height: `${heightPercent}%` }}>
                    <div className="absolute inset-x-0 bottom-0 top-0 bg-blue-500/20" />
                  </div>
                  <span className="text-[11px] font-medium text-neutral-500 truncate w-full text-center">
                    {item.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Graphique 2 : Répartition des Échéances par Statut */}
        <div className="p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] space-y-6 flex flex-col justify-between">
          <div>
            <h3 className="font-semibold text-sm text-neutral-900 dark:text-white">
              {t('installments_breakdown')}
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              {t('current_status_of')} {totalStatusCount} {t('installments_in_db')}
            </p>
          </div>

          <div className="space-y-4">
            {/* Jauge Payées */}
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" /> {t('paid_label')}
                </span>
                <span className="font-bold text-neutral-900 dark:text-white">{charts.repartition_statuts.payees}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-neutral-100 dark:bg-neutral-900 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full"
                  style={{
                    width: `${(charts.repartition_statuts.payees / totalStatusCount) * 100}%`,
                  }}
                />
              </div>
            </div>

            {/* Jauge En attente */}
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-medium text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-500" /> {t('pending_label')}
                </span>
                <span className="font-bold text-neutral-900 dark:text-white">{charts.repartition_statuts.en_attente}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-neutral-100 dark:bg-neutral-900 overflow-hidden">
                <div
                  className="h-full bg-blue-500 rounded-full"
                  style={{
                    width: `${(charts.repartition_statuts.en_attente / totalStatusCount) * 100}%`,
                  }}
                />
              </div>
            </div>

            {/* Jauge En retard */}
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-medium text-red-600 dark:text-red-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-red-500" /> {t('late_label')}
                </span>
                <span className="font-bold text-neutral-900 dark:text-white">{charts.repartition_statuts.en_retard}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-neutral-100 dark:bg-neutral-900 overflow-hidden">
                <div
                  className="h-full bg-red-500 rounded-full"
                  style={{
                    width: `${(charts.repartition_statuts.en_retard / totalStatusCount) * 100}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900/40 border border-neutral-200/60 dark:border-neutral-800/60 text-xs text-neutral-600 dark:text-neutral-400 flex items-center justify-between">
            <span>{t('recovery_rate')}</span>
            <span className="font-bold text-neutral-900 dark:text-white">{kpis.taux_recouvrement}%</span>
          </div>
        </div>
      </div>

      {/* 2.6 — Prochaines Échéances à payer */}
      <div className="p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-500" />
            <h3 className="font-semibold text-sm text-neutral-900 dark:text-white">
              {t('upcoming_installments_title')}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => handleNav('installments')}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            {t('see_all')} <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="divide-y divide-neutral-100 dark:divide-neutral-900">
          {prochaines_echeances.length === 0 ? (
            <p className="text-xs text-neutral-500 py-6 text-center">{t('no_pending_installment')}</p>
          ) : (
            prochaines_echeances.map((ech) => (
              <div key={ech.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-neutral-900 dark:text-white truncate">
                    {ech.etudiant_nom}
                  </p>
                  <p className="text-[11px] text-neutral-500">
                    {ech.numero_etudiant} &bull; {t('due_date_label')} {ech.date_limite}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-bold text-neutral-900 dark:text-white">
                    {formatMoney(ech.reste_a_payer)}
                  </p>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${ech.is_late
                      ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                      : ech.is_urgent
                        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                        : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                      }`}
                  >
                    {ech.is_late ? t('status_en_retard') : ech.is_urgent ? t('urgent_label') : t('status_en_attente')}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 2.4 — Derniers Étudiants Inscrits */}
      <div className="p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-sm text-neutral-900 dark:text-white">
              {t('latest_students_title')}
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">{t('latest_students_sub')}</p>
          </div>
          <button
            type="button"
            onClick={() => handleNav('students')}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            {t('see_all_students')} <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500">
                <th className="py-3 px-2 font-medium">{t('col_matricule')}</th>
                <th className="py-3 px-2 font-medium">{t('col_student')}</th>
                <th className="py-3 px-2 font-medium">{t('col_program_level')}</th>
                <th className="py-3 px-2 font-medium">{t('col_enrollment_date')}</th>
                <th className="py-3 px-2 font-medium text-right">{t('col_status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-900">
              {(!activites.derniers_etudiants || activites.derniers_etudiants.length === 0) ? (
                <tr>
                  <td colSpan="5" className="text-center py-6 text-neutral-500">
                    {t('no_student_enrolled')}
                  </td>
                </tr>
              ) : (
                activites.derniers_etudiants.map((e) => (
                  <tr key={e.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-900/40 transition">
                    <td className="py-3 px-2 font-mono font-semibold text-neutral-700 dark:text-neutral-300">
                      {e.numero_etudiant}
                    </td>
                    <td className="py-3 px-2">
                      <p className="font-medium text-neutral-900 dark:text-white">{e.nom_complet}</p>
                      <p className="text-[10px] text-neutral-500">{e.email}</p>
                    </td>
                    <td className="py-3 px-2 text-neutral-700 dark:text-neutral-300">
                      {e.filiere} &bull; {e.niveau}
                    </td>
                    <td className="py-3 px-2 text-neutral-500">{e.created_at}</td>
                    <td className="py-3 px-2 text-right">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${e.statut === 'actif'
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                        }`}>
                        {e.statut === 'actif' ? t('status_active') : t('status_inactive')}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
