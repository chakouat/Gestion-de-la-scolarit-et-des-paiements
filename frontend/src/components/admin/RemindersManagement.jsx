import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { useLanguage } from '../../context/LanguageContext'
import { useToast } from '../../context/ToastContext'
import {
  Bell,
  Search,
  Send,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Calendar,
  Mail,
  MessageSquare,
  X,
  History,
} from 'lucide-react'

export default function RemindersManagement() {
  const { t } = useLanguage()
  const { toast } = useToast()

  const [installments, setInstallments] = useState([])
  const [history, setHistory] = useState([])
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')

  const [selectedInstallment, setSelectedInstallment] = useState(null)
  const [showSendModal, setShowSendModal] = useState(false)
  const [sending, setSending] = useState(false)
  const [canal, setCanal] = useState('email')
  const [customMessage, setCustomMessage] = useState('')

  const token = localStorage.getItem('zen_token')
  const authHeader = { headers: { Authorization: `Bearer ${token}` } }

  const fetchRemindersData = async (page = 1) => {
    setLoading(true)
    try {
      const res = await axios.get('/api/admin/reminders', {
        ...authHeader,
        params: {
          page,
          filter: filter || undefined,
          search: search || undefined,
        },
      })
      const data = res.data.data
      const echeances = data.echeances_a_relancer
      setInstallments(echeances.data || [])
      setHistory(data.historique_relances || [])
      setPagination({
        current_page: echeances.current_page || 1,
        last_page: echeances.last_page || 1,
        total: echeances.total || 0,
      })
    } catch (err) {
      console.error('Erreur chargement relances:', err)
      toast({
        title: 'Erreur',
        description: 'Impossible de charger la liste des relances.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRemindersData(1)
  }, [filter, search])

  const openSendModal = (installment) => {
    setSelectedInstallment(installment)
    const etudiant = installment.echeancier?.etudiant
    const user = etudiant?.user
    const reste = Math.max(0, Number(installment.montant) - Number(installment.montant_paye || 0))
    const dateLimit = installment.date_limite ? new Date(installment.date_limite).toLocaleDateString('fr-FR') : '-'
    const frais = installment.echeancier?.fraisScolarite?.libelle || 'frais de scolarité'

    setCustomMessage(
      `Bonjour ${user?.prenom || ''},\n\nNous vous rappelons que votre échéance de ${reste} MAD relative aux ${frais} est échue le ${dateLimit}.\n\nMerci de procéder au règlement dans les plus brefs délais.`
    )
    setShowSendModal(true)
  }

  const handleSendReminder = async () => {
    if (!selectedInstallment) return
    setSending(true)
    try {
      const res = await axios.post(
        '/api/admin/reminders/send',
        {
          echeance_id: selectedInstallment.id,
          canal,
          message: customMessage,
        },
        authHeader
      )

      setShowSendModal(false)
      toast({
        title: 'Relance envoyée',
        description: res.data.message || 'Notification transmise avec succès à l\'étudiant.',
      })
      fetchRemindersData(pagination.current_page)
    } catch (err) {
      console.error('Erreur envoi relance:', err)
      toast({
        title: 'Erreur',
        description: err.response?.data?.message || 'Échec de l\'envoi de la relance.',
        variant: 'destructive',
      })
    } finally {
      setSending(false)
    }
  }

  const formatMoney = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'MAD',
      maximumFractionDigits: 2,
    }).format(amount || 0)
  }

  const calculateDaysDelay = (dateLimitStr) => {
    if (!dateLimitStr) return null
    const limit = new Date(dateLimitStr)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    limit.setHours(0, 0, 0, 0)
    const diffTime = today - limit
    return Math.floor(diffTime / (1000 * 60 * 60 * 24))
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-white flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
              <Bell className="w-5 h-5 text-neutral-700 dark:text-neutral-300" />
            </div>
            Gestion des Relances
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Suivi des échéances impayées, calcul des retards et envoi des notifications aux étudiants.
          </p>
        </div>

        <div className="text-xs font-medium px-3.5 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121214] text-neutral-600 dark:text-neutral-400 self-start sm:self-auto">
          À relancer : <span className="font-bold text-amber-600 dark:text-amber-400">{pagination.total}</span> échéance(s)
        </div>
      </div>

      {/* Barre de filtres et recherche */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un étudiant, matricule ou email..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121214] text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-400"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter('')}
            className={`px-3 py-2 text-xs font-medium rounded-xl border transition cursor-pointer ${
              filter === ''
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 border-transparent'
                : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            Toutes
          </button>
          <button
            type="button"
            onClick={() => setFilter('en_retard')}
            className={`px-3 py-2 text-xs font-medium rounded-xl border transition cursor-pointer ${
              filter === 'en_retard'
                ? 'bg-red-600 text-white border-transparent'
                : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            En retard
          </button>
          <button
            type="button"
            onClick={() => setFilter('urgent')}
            className={`px-3 py-2 text-xs font-medium rounded-xl border transition cursor-pointer ${
              filter === 'urgent'
                ? 'bg-amber-600 text-white border-transparent'
                : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            Urgentes (&lt; 7 jours)
          </button>
        </div>
      </div>

      {/* Tableau des échéances à relancer */}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121214] overflow-hidden shadow-2xs">
        {loading ? (
          <div className="p-12 text-center text-sm text-neutral-500">
            Recherche des échéances à relancer...
          </div>
        ) : installments.length === 0 ? (
          <div className="p-12 text-center text-sm text-neutral-500">
            Aucune échéance impayée ne correspond aux filtres sélectionnés.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/40 text-neutral-500 dark:text-neutral-400 font-medium">
                  <th className="py-3 px-4">Étudiant</th>
                  <th className="py-3 px-4">Frais & Tranche</th>
                  <th className="py-3 px-4">Date Limite</th>
                  <th className="py-3 px-4">Reste à payer</th>
                  <th className="py-3 px-4">Situation</th>
                  <th className="py-3 px-4">Relances déjà faites</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/60">
                {installments.map((inst) => {
                  const etudiant = inst.echeancier?.etudiant || {}
                  const user = etudiant.user || {}
                  const frais = inst.echeancier?.fraisScolarite
                  const reste = Math.max(0, Number(inst.montant) - Number(inst.montant_paye || 0))
                  const daysDelay = calculateDaysDelay(inst.date_limite)
                  const relancesCount = (inst.relances || []).length

                  return (
                    <tr
                      key={inst.id}
                      className="hover:bg-neutral-50/80 dark:hover:bg-neutral-900/30 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-semibold text-neutral-900 dark:text-white">
                          {user.nom_complet || `${user.prenom || ''} ${user.nom || ''}` || 'Non renseigné'}
                        </div>
                        <div className="text-[11px] text-neutral-500">
                          {user.email || etudiant.numero_etudiant}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="text-neutral-900 dark:text-neutral-200 font-medium">
                          {frais?.libelle || 'Frais de scolarité'}
                        </div>
                        <div className="text-[11px] text-neutral-500">
                          Échéance N° {inst.numero_echeance}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-neutral-700 dark:text-neutral-300">
                        {inst.date_limite ? new Date(inst.date_limite).toLocaleDateString('fr-FR') : '-'}
                      </td>

                      <td className="py-3 px-4 font-bold text-neutral-900 dark:text-white">
                        {formatMoney(reste)}
                      </td>

                      <td className="py-3 px-4">
                        {daysDelay !== null && daysDelay > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/40">
                            <AlertTriangle className="w-3 h-3" />
                            Retard de {daysDelay} j
                          </span>
                        ) : daysDelay !== null && daysDelay >= -7 ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/40">
                            <Clock className="w-3 h-3" />
                            Échéance dans {Math.abs(daysDelay)} j
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">
                            En attente
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span className="text-xs text-neutral-600 dark:text-neutral-400">
                          {relancesCount} relance(s)
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openSendModal(inst)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-medium hover:opacity-90 transition cursor-pointer"
                        >
                          <Send className="w-3 h-3" />
                          <span>Relancer</span>
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Section Historique des relances */}
      {history.length > 0 && (
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121214] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-neutral-500" />
            <h2 className="text-sm font-bold text-neutral-900 dark:text-white">
              Historique récent des relances envoyées
            </h2>
          </div>

          <div className="divide-y divide-neutral-200 dark:divide-neutral-800 text-xs">
            {history.slice(0, 5).map((rel) => {
              const user = rel.echeance?.echeancier?.etudiant?.user
              return (
                <div key={rel.id} className="py-2.5 flex items-center justify-between gap-4">
                  <div>
                    <span className="font-semibold text-neutral-900 dark:text-white">
                      {user?.nom_complet || 'Étudiant'}
                    </span>
                    <span className="text-neutral-400 ml-2">
                      (Canal : {rel.canal || 'email'})
                    </span>
                    <p className="text-neutral-500 dark:text-neutral-400 truncate max-w-md mt-0.5">
                      {rel.message}
                    </p>
                  </div>
                  <div className="text-right text-neutral-400 font-mono text-[11px] shrink-0">
                    {rel.date_envoi ? new Date(rel.date_envoi).toLocaleString('fr-FR') : '-'}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Modal Envoi Relance */}
      {showSendModal && selectedInstallment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="relative w-full max-w-lg bg-white dark:bg-[#121214] border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <h3 className="font-bold text-sm text-neutral-900 dark:text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-500" />
                Envoyer une relance
              </h3>
              <button
                type="button"
                onClick={() => setShowSendModal(false)}
                className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-neutral-400 mb-1">Destinataire :</label>
                <p className="font-semibold text-neutral-900 dark:text-white text-sm">
                  {selectedInstallment.echeancier?.etudiant?.user?.nom_complet}
                </p>
                <p className="text-neutral-500">
                  {selectedInstallment.echeancier?.etudiant?.user?.email}
                </p>
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">Canal de notification :</label>
                <select
                  value={canal}
                  onChange={(e) => setCanal(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1a1a1e] text-neutral-900 dark:text-white focus:outline-none"
                >
                  <option value="email">Courrier électronique (Email)</option>
                  <option value="sms">SMS</option>
                  <option value="notification">Notification Espace Étudiant</option>
                </select>
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">Message de la relance :</label>
                <textarea
                  rows={5}
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  className="w-full p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1a1a1e] text-neutral-900 dark:text-white focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={sending}
                onClick={() => setShowSendModal(false)}
                className="px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={sending}
                onClick={handleSendReminder}
                className="px-4 py-2 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-medium hover:opacity-90 transition cursor-pointer flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sending ? 'Envoi en cours...' : 'Envoyer la relance'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

