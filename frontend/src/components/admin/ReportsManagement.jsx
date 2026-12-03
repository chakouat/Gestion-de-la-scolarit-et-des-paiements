import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { useLanguage } from '../../context/LanguageContext'
import { BarChart3, Printer, Wallet, AlertTriangle, Users, TrendingUp } from 'lucide-react'

export default function ReportsManagement() {
  const { t } = useLanguage()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const token = localStorage.getItem('zen_token')
  const authHeader = { headers: { Authorization: `Bearer ${token}` } }

  useEffect(() => {
    const fetchReportData = async () => {
      setLoading(true)
      try {
        const res = await axios.get('/api/admin/dashboard/overview', authHeader)
        if (res.data?.status === 'success') {
          setData(res.data.data)
        }
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchReportData()
  }, [])

  const formatMoney = (val) => new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD', maximumFractionDigits: 0 }).format(val || 0)

  if (loading || !data) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-3">
        <div className="w-8 h-8 rounded-full border-2 border-neutral-900 dark:border-white border-t-transparent animate-spin" />
        <p className="text-xs text-neutral-500">Génération du rapport financier consolidé...</p>
      </div>
    )
  }

  const { kpis, charts, alertes_financieres } = data

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-neutral-900 dark:text-white">{t('nav_reports')}</h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Bilan d'encaissements, taux de recouvrement et état des créances
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer shrink-0"
        >
          <Printer className="w-4 h-4" />
          <span>Imprimer le rapport financier</span>
        </button>
      </div>

      {/* Résumé exécutif */}
      <div className="p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] space-y-6">
        <h3 className="font-bold text-sm text-neutral-900 dark:text-white">
          Synthèse globale de la trésorerie scolaire
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-900/40 border border-neutral-200 dark:border-neutral-800">
            <span className="text-[11px] text-neutral-500 uppercase font-semibold">Montant Contractualisé</span>
            <p className="text-xl font-bold text-neutral-900 dark:text-white mt-1">
              {formatMoney(kpis.total_frais)}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-900/40 border border-neutral-200 dark:border-neutral-800">
            <span className="text-[11px] text-neutral-500 uppercase font-semibold">Total Recouvré (Encaissé)</span>
            <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              {formatMoney(kpis.total_paye)}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-900/40 border border-neutral-200 dark:border-neutral-800">
            <span className="text-[11px] text-neutral-500 uppercase font-semibold">Créances Restantes</span>
            <p className="text-xl font-bold text-amber-600 dark:text-amber-400 mt-1">
              {formatMoney(kpis.reste_a_payer)}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-900/40 border border-neutral-200 dark:border-neutral-800">
            <span className="text-[11px] text-neutral-500 uppercase font-semibold">Taux de Réalisation</span>
            <p className="text-xl font-bold text-blue-600 dark:text-blue-400 mt-1">
              {kpis.taux_recouvrement}%
            </p>
          </div>
        </div>

        {/* Barre de progression visuelle */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs font-semibold">
            <span>Progression globale des encaissements</span>
            <span className="text-emerald-600 dark:text-emerald-400">{kpis.taux_recouvrement}%</span>
          </div>
          <div className="w-full h-3 rounded-full bg-neutral-100 dark:bg-neutral-900 overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, kpis.taux_recouvrement)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Répartition par filière */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] space-y-4">
          <h3 className="font-bold text-sm text-neutral-900 dark:text-white">
            Répartition des inscriptions par filière
          </h3>
          <div className="space-y-3">
            {charts.repartition_filieres.map((f, i) => (
              <div key={i} className="flex items-center justify-between text-xs py-2 border-b border-neutral-100 dark:border-neutral-900">
                <span className="font-medium text-neutral-800 dark:text-neutral-200">{f.filiere}</span>
                <span className="font-bold text-neutral-900 dark:text-white bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded-lg">
                  {f.count} étudiant(s)
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Liste des impayés à relancer */}
        <div className="p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-neutral-900 dark:text-white">
              Échéances impayées en souffrance
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-500/10 text-red-600 dark:text-red-400">
              {alertes_financieres.length} dossier(s)
            </span>
          </div>

          <div className="space-y-3">
            {alertes_financieres.length === 0 ? (
              <p className="text-xs text-neutral-500 italic py-4 text-center">Aucune créance en retard critique.</p>
            ) : (
              alertes_financieres.map((alt, i) => (
                <div key={i} className="flex items-center justify-between text-xs py-2 border-b border-neutral-100 dark:border-neutral-900">
                  <div>
                    <p className="font-semibold text-neutral-900 dark:text-white">{alt.etudiant_nom}</p>
                    <p className="text-[10px] text-red-500">Retard : {alt.jours_retard} jour(s)</p>
                  </div>
                  <span className="font-bold text-red-600 dark:text-red-400">
                    {formatMoney(alt.reste_a_payer)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
