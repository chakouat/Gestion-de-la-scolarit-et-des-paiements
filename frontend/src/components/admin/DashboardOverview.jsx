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
  ShieldAlert,
  ChevronRight,
  CheckCircle2,
  GraduationCap,
  Plus,
  RefreshCw,
} from 'lucide-react'

export default function DashboardOverview({ data: initialData, loading: initialLoading, onNavigate, onNavigateTab }) {
  const { t } = useLanguage()
  const [data, setData] = useState(initialData || null)
  const [loading, setLoading] = useState(initialLoading ?? !initialData)
  const [error, setError] = useState(null)

  const handleNav = onNavigateTab || onNavigate || (() => {})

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
          <h1 className="text-base font-bold text-neutral-900 dark:text-white">Tableau de bord financier</h1>
          <p className="text-xs text-neutral-500 mt-0.5">Données réelles et indicateurs financiers consolidés</p>
        </div>
        <button
          onClick={fetchOverview}
          title="Rafraîchir les données réelles"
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
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Total Étudiants</span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
              {kpis.total_etudiants}
            </div>
            <p className="text-xs text-neutral-500 mt-1">Étudiants inscrits au total</p>
          </div>
        </div>

        {/* KPI 2 : Nombre d'Étudiants Actifs */}
        <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] shadow-none space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Étudiants Actifs</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
              {kpis.etudiants_actifs}
            </div>
            <p className="text-xs text-neutral-500 mt-1">Comptes actifs et scolarisés</p>
          </div>
        </div>

        {/* KPI 3 : Total Frais de Scolarité */}
        <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] shadow-none space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Total Frais Scolarité</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
              {formatMoney(kpis.total_frais)}
            </div>
            <p className="text-xs text-neutral-500 mt-1">Total contracté dans les échéanciers</p>
          </div>
        </div>

        {/* KPI 4 : Total Paiements Encaissés */}
        <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] shadow-none space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Total Encaissé</span>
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
              <span>{kpis.taux_recouvrement}% du montant total</span>
            </p>
          </div>
        </div>

        {/* KPI 5 : Montant Restant à Payer */}
        <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] shadow-none space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Reste à Payer</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-amber-600 dark:text-amber-400">
            {formatMoney(kpis.reste_a_payer)}
          </div>
          <p className="text-[11px] text-neutral-500">Solde restant à recouvrer</p>
        </div>

        {/* KPI 6 : Échéances en Attente */}
        <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] shadow-none space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Échéances en Attente</span>
            <Clock className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-xl font-bold text-neutral-900 dark:text-white">
            {kpis.echeances_en_attente}
          </div>
          <p className="text-[11px] text-neutral-500">Tranches à venir ou partielles</p>
        </div>

        {/* KPI 7 : Échéances en Retard */}
        <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] shadow-none space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Échéances en Retard</span>
            <AlertTriangle className="w-4 h-4 text-red-500" />
          </div>
          <div className="text-xl font-bold text-red-600 dark:text-red-400">
            {kpis.echeances_en_retard}
          </div>
          <p className="text-[11px] text-neutral-500">Date limite dépassée</p>
        </div>

        {/* KPI 8 : Nombre de Paiements Effectués */}
        <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] shadow-none space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Paiements Effectués</span>
            <CreditCard className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-bold text-neutral-900 dark:text-white">
            {kpis.total_paiements}
          </div>
          <p className="text-[11px] text-neutral-500">Transactions validées en comptabilité</p>
        </div>
      </div>

      {/* 2.3 — Graphiques Statistiques Réels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Graphique 1 : Évolution mensuelle des encaissements */}
        <div className="lg:col-span-2 p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-sm text-neutral-900 dark:text-white">
                Évolution mensuelle des encaissements
              </h3>
              <p className="text-xs text-neutral-500 mt-0.5">Encaissements réels sur les 6 derniers mois</p>
            </div>
            <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
              MAD (Dirhams)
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
              Répartition des Échéances
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">Statut actuel des {totalStatusCount} tranches en base</p>
          </div>

          <div className="space-y-4">
            {/* Jauge Payées */}
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" /> Payées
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
                  <span className="w-2 h-2 rounded-full bg-blue-500" /> En attente / Partiel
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
                  <span className="w-2 h-2 rounded-full bg-red-500" /> En retard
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
            <span>Taux de recouvrement :</span>
            <span className="font-bold text-neutral-900 dark:text-white">{kpis.taux_recouvrement}%</span>
          </div>
        </div>
      </div>

      {/* 2.6 & 2.7 — Deux Colonnes : Prochaines Échéances & Alertes Financières */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 2.6 — Prochaines Échéances */}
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
              onClick={() => handleNav('installments')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              Voir tout <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-neutral-100 dark:divide-neutral-900">
            {prochaines_echeances.length === 0 ? (
              <p className="text-xs text-neutral-500 py-6 text-center">Aucune échéance en attente.</p>
            ) : (
              prochaines_echeances.map((ech) => (
                <div key={ech.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-neutral-900 dark:text-white truncate">
                      {ech.etudiant_nom}
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      {ech.numero_etudiant} • Date limite : {ech.date_limite}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-neutral-900 dark:text-white">
                      {formatMoney(ech.reste_a_payer)}
                    </p>
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        ech.is_late
                          ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                          : ech.is_urgent
                          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                          : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                      }`}
                    >
                      {ech.is_late ? 'En retard' : ech.is_urgent ? 'Urgent' : 'En attente'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 2.7 — Alertes Financières (Impayés & Retards) */}
        <div className="p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-red-500" />
              <h3 className="font-semibold text-sm text-neutral-900 dark:text-white">
                Alertes financières critiques
              </h3>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-500/10 text-red-600 dark:text-red-400">
              {alertes_financieres.length} alerte(s)
            </span>
          </div>

          <div className="divide-y divide-neutral-100 dark:divide-neutral-900">
            {alertes_financieres.length === 0 ? (
              <div className="py-6 text-center space-y-1">
                <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto" />
                <p className="text-xs text-neutral-500">Aucun impayé critique. Situation financière saine !</p>
              </div>
            ) : (
              alertes_financieres.map((alt, idx) => (
                <div key={idx} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-neutral-900 dark:text-white">
                      {alt.etudiant_nom}
                    </p>
                    <p className="text-[11px] text-red-500">
                      Retard de {alt.jours_retard} jour(s) • Limite : {alt.date_limite}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-red-600 dark:text-red-400">
                      {formatMoney(alt.reste_a_payer)}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleNav('installments')}
                      className="text-[10px] text-blue-500 hover:underline cursor-pointer"
                    >
                      Traiter
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 2.4 — Derniers Paiements Encaissés */}
      <div className="p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-sm text-neutral-900 dark:text-white">
              Derniers encaissements validés
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">Transactions réelles enregistrées en comptabilité</p>
          </div>
          <button
            type="button"
            onClick={() => handleNav('payments')}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            Voir tous les paiements <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500">
                <th className="py-3 px-2 font-medium">Référence</th>
                <th className="py-3 px-2 font-medium">Étudiant</th>
                <th className="py-3 px-2 font-medium">Mode</th>
                <th className="py-3 px-2 font-medium">Date</th>
                <th className="py-3 px-2 font-medium text-right">Montant</th>
                <th className="py-3 px-2 font-medium text-right">Reçu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-900">
              {(!activites.derniers_paiements || activites.derniers_paiements.length === 0) ? (
                <tr>
                  <td colSpan="6" className="text-center py-6 text-neutral-500">
                    Aucun paiement enregistré pour l'instant.
                  </td>
                </tr>
              ) : (
                activites.derniers_paiements.map((p) => (
                  <tr key={p.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-900/40 transition">
                    <td className="py-3 px-2 font-mono text-neutral-700 dark:text-neutral-300 font-medium">
                      {p.reference}
                    </td>
                    <td className="py-3 px-2">
                      <p className="font-medium text-neutral-900 dark:text-white">{p.etudiant_nom}</p>
                      <p className="text-[10px] text-neutral-500">{p.numero_etudiant}</p>
                    </td>
                    <td className="py-3 px-2 capitalize">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                        {p.mode_paiement}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-neutral-500">{p.date_paiement}</td>
                    <td className="py-3 px-2 text-right font-bold text-emerald-600 dark:text-emerald-400">
                      +{formatMoney(p.montant)}
                    </td>
                    <td className="py-3 px-2 text-right font-mono text-[11px] text-neutral-500">
                      {p.recu_numero || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2.5 — Dernières charges créées (Échéanciers récents) */}
      <div className="p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-sm text-neutral-900 dark:text-white">
              Dernières charges créées
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">Échéanciers contractuels enregistrés pour les étudiants</p>
          </div>
          <button
            type="button"
            onClick={() => handleNav('fees')}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            Voir tout <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500">
                <th className="py-3 px-2 font-medium">Intitulé</th>
                <th className="py-3 px-2 font-medium">Type de frais</th>
                <th className="py-3 px-2 font-medium">Étudiant</th>
                <th className="py-3 px-2 font-medium">Date création</th>
                <th className="py-3 px-2 font-medium text-right">Montant</th>
                <th className="py-3 px-2 font-medium text-right">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-900">
              {(!activites.dernieres_charges || activites.dernieres_charges.length === 0) ? (
                <tr>
                  <td colSpan="6" className="text-center py-6 text-neutral-500">
                    Aucune charge ou échéancier enregistré.
                  </td>
                </tr>
              ) : (
                activites.dernieres_charges.map((ch) => (
                  <tr key={ch.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-900/40 transition">
                    <td className="py-3 px-2 font-semibold text-neutral-900 dark:text-white">
                      {ch.intitule}
                    </td>
                    <td className="py-3 px-2 text-neutral-500">
                      {ch.type_frais}
                    </td>
                    <td className="py-3 px-2">
                      <p className="font-medium text-neutral-900 dark:text-white">{ch.etudiant_nom}</p>
                      <p className="text-[10px] text-neutral-500">{ch.numero_etudiant}</p>
                    </td>
                    <td className="py-3 px-2 text-neutral-500">
                      {ch.date_creation}
                    </td>
                    <td className="py-3 px-2 text-right font-bold text-neutral-900 dark:text-white">
                      {formatMoney(ch.montant)}
                    </td>
                    <td className="py-3 px-2 text-right">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        {ch.statut}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2.4 — Derniers Étudiants Inscrits */}
      <div className="p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-sm text-neutral-900 dark:text-white">
              Derniers étudiants inscrits
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">Dernières inscriptions administratives</p>
          </div>
          <button
            type="button"
            onClick={() => handleNav('students')}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            Voir tous les étudiants <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500">
                <th className="py-3 px-2 font-medium">Matricule</th>
                <th className="py-3 px-2 font-medium">Étudiant</th>
                <th className="py-3 px-2 font-medium">Filière / Niveau</th>
                <th className="py-3 px-2 font-medium">Date inscription</th>
                <th className="py-3 px-2 font-medium text-right">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-900">
              {(!activites.derniers_etudiants || activites.derniers_etudiants.length === 0) ? (
                <tr>
                  <td colSpan="5" className="text-center py-6 text-neutral-500">
                    Aucun étudiant inscrit pour l'instant.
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
                      {e.filiere} • {e.niveau}
                    </td>
                    <td className="py-3 px-2 text-neutral-500">{e.created_at}</td>
                    <td className="py-3 px-2 text-right">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                        e.statut === 'actif'
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                      }`}>
                        {e.statut === 'actif' ? 'Actif' : 'Inactif'}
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
