import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { useLanguage } from '../../context/LanguageContext'
import { Clock, Search, AlertTriangle, CheckCircle2, CreditCard } from 'lucide-react'

export default function InstallmentsManagement({ onRecordPaymentForInstallment }) {
  const { t } = useLanguage()
  const [installments, setInstallments] = useState([])
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [urgentsOnly, setUrgentsOnly] = useState(false)

  const token = localStorage.getItem('zen_token')
  const authHeader = { headers: { Authorization: `Bearer ${token}` } }

  const fetchInstallments = async (page = 1) => {
    setLoading(true)
    try {
      const params = {
        page,
        per_page: 15,
        search: search || undefined,
        statut: statusFilter || undefined,
        urgentes: urgentsOnly ? 1 : undefined,
      }
      const res = await axios.get('/api/admin/installments', { ...authHeader, params })
      if (res.data?.status === 'success') {
        setInstallments(res.data.data.data)
        setPagination({
          current_page: res.data.data.current_page,
          last_page: res.data.data.last_page,
          total: res.data.data.total,
        })
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchInstallments(1)
  }, [search, statusFilter, urgentsOnly])

  const formatMoney = (val) => new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD', maximumFractionDigits: 0 }).format(val || 0)

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-neutral-900 dark:text-white">{t('nav_installments')}</h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Suivi centralisé des tranches dues, dates limites et échéances en retard ({pagination.total} total)
          </p>
        </div>
      </div>

      {/* Barre de filtres et recherche */}
      <div className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par étudiant ou matricule..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-xs text-neutral-900 dark:text-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-xs text-neutral-700 dark:text-neutral-300 focus:outline-none cursor-pointer"
          >
            <option value="">Tous statuts</option>
            <option value="en_retard">En retard (Urgent)</option>
            <option value="en_attente">En attente</option>
            <option value="paye">Payées</option>
          </select>

          <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={urgentsOnly}
              onChange={(e) => setUrgentsOnly(e.target.checked)}
              className="rounded text-blue-600 cursor-pointer"
            />
            <span>Urgentes (≤ 7 jours)</span>
          </label>
        </div>
      </div>

      {/* Table des Échéances */}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] overflow-hidden shadow-none">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/30 text-neutral-500 font-medium">
                <th className="py-3 px-4">Étudiant</th>
                <th className="py-3 px-4">Frais Rattaché</th>
                <th className="py-3 px-4">Date Limite</th>
                <th className="py-3 px-4 text-right">Montant</th>
                <th className="py-3 px-4 text-right">Payé</th>
                <th className="py-3 px-4 text-right">Reste Dû</th>
                <th className="py-3 px-4 text-center">Statut</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-900">
              {loading ? (
                <tr>
                  <td colSpan="8" className="text-center py-10 text-neutral-500">
                    Chargement des échéances...
                  </td>
                </tr>
              ) : installments.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-10 text-neutral-500">
                    Aucune échéance ne correspond à ces critères.
                  </td>
                </tr>
              ) : (
                installments.map((e) => (
                  <tr key={e.id} className="hover:bg-neutral-50/80 dark:hover:bg-neutral-900/40 transition">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-neutral-900 dark:text-white">{e.etudiant_nom}</p>
                      <p className="text-[10px] text-neutral-500">{e.numero_etudiant} • {e.filiere}</p>
                    </td>
                    <td className="py-3.5 px-4 text-neutral-700 dark:text-neutral-300 font-medium">
                      {e.frais_libelle}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`font-mono ${e.is_late ? 'text-red-600 dark:text-red-400 font-bold' : ''}`}>
                        {e.date_limite}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium text-neutral-700 dark:text-neutral-300">
                      {formatMoney(e.montant)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium text-emerald-600 dark:text-emerald-400">
                      {formatMoney(e.montant_paye)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-amber-600 dark:text-amber-400">
                      {formatMoney(e.reste_a_payer)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                          e.is_late
                            ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                            : e.statut === 'Payé'
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : e.is_urgent
                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                            : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                        }`}
                      >
                        {e.statut}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {e.reste_a_payer > 0 ? (
                        <button
                          type="button"
                          onClick={() => onRecordPaymentForInstallment && onRecordPaymentForInstallment(e)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 text-xs font-semibold hover:bg-neutral-800 dark:hover:bg-neutral-200 transition cursor-pointer shadow-sm"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Payer</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center justify-end gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Soldé
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.last_page > 1 && (
          <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs text-neutral-500">
            <span>
              Page {pagination.current_page} sur {pagination.last_page} ({pagination.total} échéances)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.current_page <= 1}
                onClick={() => fetchInstallments(pagination.current_page - 1)}
                className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 disabled:opacity-40 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-900"
              >
                Précédent
              </button>
              <button
                type="button"
                disabled={pagination.current_page >= pagination.last_page}
                onClick={() => fetchInstallments(pagination.current_page + 1)}
                className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 disabled:opacity-40 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-900"
              >
                Suivant
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
