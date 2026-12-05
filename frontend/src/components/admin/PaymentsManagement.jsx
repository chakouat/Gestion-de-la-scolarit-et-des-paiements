import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { useLanguage } from '../../context/LanguageContext'
import { useToast } from '../../context/ToastContext'
import {
  CreditCard,
  Plus,
  Search,
  Receipt,
  Eye,
  X,
  AlertCircle,
  CheckCircle2,
  Printer,
  Calendar,
} from 'lucide-react'
import OfficialReceiptDocument from '../common/OfficialReceiptDocument'

export default function PaymentsManagement({ preselectedInstallment, onClearPreselected, initialOpenModal = false }) {
  const { t } = useLanguage()
  const { toast } = useToast()
  const [payments, setPayments] = useState([])
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modeFilter, setModeFilter] = useState('')

  // Modales
  const [showAddModal, setShowAddModal] = useState(false)
  const [showReceiptModal, setShowReceiptModal] = useState(false)
  const [selectedReceipt, setSelectedReceipt] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState(null)

  // Données pour le formulaire de paiement
  const [studentsList, setStudentsList] = useState([])
  const [studentInstallments, setStudentInstallments] = useState([])
  const [loadingInstallments, setLoadingInstallments] = useState(false)

  const [formData, setFormData] = useState({
    etudiant_id: '',
    echeance_id: '',
    montant: '',
    mode_paiement: 'virement',
    date_paiement: new Date().toISOString().split('T')[0],
    reference: '',
    note: '',
  })

  const token = localStorage.getItem('zen_token')
  const authHeader = { headers: { Authorization: `Bearer ${token}` } }

  const fetchPayments = async (page = 1) => {
    setLoading(true)
    try {
      const params = {
        page,
        per_page: 15,
        search: search || undefined,
        mode_paiement: modeFilter || undefined,
      }
      const res = await axios.get('/api/admin/payments', { ...authHeader, params })
      if (res.data?.status === 'success') {
        setPayments(res.data.data.data)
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

  const fetchStudents = async () => {
    try {
      const res = await axios.get('/api/admin/students?per_page=100', authHeader)
      if (res.data?.status === 'success') {
        setStudentsList(res.data.data.data)
      }
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => {
    fetchPayments(1)
    fetchStudents()
  }, [search, modeFilter])

  // Prise en charge du pré-remplissage depuis l'onglet Échéances
  useEffect(() => {
    if (preselectedInstallment) {
      setFormData({
        etudiant_id: preselectedInstallment.etudiant_id || '',
        echeance_id: preselectedInstallment.id,
        montant: preselectedInstallment.reste_a_payer || '',
        mode_paiement: 'virement',
        date_paiement: new Date().toISOString().split('T')[0],
        reference: 'PAY-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + Math.random().toString(36).substring(2, 6).toUpperCase(),
        note: '',
      })
      setShowAddModal(true)
      if (preselectedInstallment.etudiant_id) {
        fetchStudentInstallments(preselectedInstallment.etudiant_id)
      }
      if (onClearPreselected) onClearPreselected()
    }
  }, [preselectedInstallment])

  const fetchStudentInstallments = async (etudiantId) => {
    setLoadingInstallments(true)
    try {
      const res = await axios.get('/api/admin/installments', {
        ...authHeader,
        params: { etudiant_id: etudiantId, per_page: 50 },
      })
      if (res.data?.status === 'success') {
        // Garder uniquement celles avec un reste à payer > 0
        const unpaid = res.data.data.data.filter((e) => e.reste_a_payer > 0)
        setStudentInstallments(unpaid)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingInstallments(false)
    }
  }

  const handleStudentChange = (etudiantId) => {
    setFormData({
      ...formData,
      etudiant_id: etudiantId,
      echeance_id: '',
      montant: '',
    })
    if (etudiantId) {
      fetchStudentInstallments(etudiantId)
    } else {
      setStudentInstallments([])
    }
  }

  const handleInstallmentChange = (echeanceId) => {
    const selected = studentInstallments.find((e) => String(e.id) === String(echeanceId))
    setFormData({
      ...formData,
      echeance_id: echeanceId,
      montant: selected ? (selected.montant || selected.reste_a_payer) : '',
    })
  }

  const handleAddSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setFormError(null)

    try {
      const res = await axios.post('/api/admin/payments', formData, authHeader)
      if (res.data?.status === 'success') {
        setShowAddModal(false)
        toast.success('Paiement enregistré avec succès')
        fetchPayments(1)
        // Afficher directement le reçu généré
        setSelectedReceipt({
          ...res.data.data.paiement,
          echeance: res.data.data.echeance,
          recu: res.data.data.recu,
        })
        setShowReceiptModal(true)
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Erreur lors de l\'enregistrement du paiement.'
      setFormError(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleViewReceipt = (p) => {
    setSelectedReceipt(p)
    setShowReceiptModal(true)
  }

  const formatMoney = (val) => new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD', maximumFractionDigits: 0 }).format(val || 0)

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-neutral-900 dark:text-white">{t('nav_payments')}</h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Historique des encaissements, génération des reçus officiels et vérifications comptables ({pagination.total} transactions)
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormData({
              etudiant_id: '',
              echeance_id: '',
              montant: '',
              mode_paiement: 'virement',
              date_paiement: new Date().toISOString().split('T')[0],
              reference: 'PAY-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + Math.random().toString(36).substring(2, 6).toUpperCase(),
              note: '',
            })
            setFormError(null)
            setShowAddModal(true)
          }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 text-xs font-semibold hover:bg-neutral-800 dark:hover:bg-neutral-200 transition cursor-pointer shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{t('record_payment')}</span>
        </button>
      </div>

      {/* Barre de filtres et recherche */}
      <div className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par référence, nom de l'étudiant ou matricule..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-xs text-neutral-900 dark:text-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-xs text-neutral-700 dark:text-neutral-300 focus:outline-none cursor-pointer"
          >
            <option value="">Tous les modes</option>
            <option value="virement">Virement bancaire</option>
            <option value="cheque">Chèque</option>
            <option value="especes">Espèces</option>
            <option value="en_ligne">En ligne</option>
          </select>
        </div>
      </div>

      {/* Table des paiements */}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] overflow-hidden shadow-none">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/30 text-neutral-500 font-medium">
                <th className="py-3 px-4">Réf. Transaction</th>
                <th className="py-3 px-4">Étudiant</th>
                <th className="py-3 px-4">Frais Rattaché</th>
                <th className="py-3 px-4">Mode</th>
                <th className="py-3 px-4">Date de Paiement</th>
                <th className="py-3 px-4 text-right">Montant Encaissé</th>
                <th className="py-3 px-4 text-center">N° Reçu</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-900">
              {loading ? (
                <tr>
                  <td colSpan="8" className="text-center py-10 text-neutral-500">
                    Chargement des paiements...
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-10 text-neutral-500">
                    Aucun paiement enregistré pour l'instant.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id} className="hover:bg-neutral-50/80 dark:hover:bg-neutral-900/40 transition">
                    <td className="py-3.5 px-4 font-mono font-medium text-neutral-900 dark:text-white">
                      {p.reference}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-neutral-900 dark:text-white">{p.etudiant_nom}</p>
                      <p className="text-[10px] text-neutral-500">{p.numero_etudiant} • {p.filiere}</p>
                    </td>
                    <td className="py-3.5 px-4 text-neutral-700 dark:text-neutral-300 font-medium">
                      {p.frais_libelle}
                    </td>
                    <td className="py-3.5 px-4 capitalize">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                        {p.mode_paiement}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-neutral-500">{p.date_paiement}</td>
                    <td className="py-3.5 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400">
                      +{formatMoney(p.montant)}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono text-[11px] text-neutral-600 dark:text-neutral-400 font-semibold">
                      {p.recu_numero || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleViewReceipt(p)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-[11px] font-medium transition cursor-pointer"
                        title="Consulter le reçu officiel"
                      >
                        <Receipt className="w-3.5 h-3.5 text-blue-500" />
                        <span>Reçu</span>
                      </button>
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
              Page {pagination.current_page} sur {pagination.last_page} ({pagination.total} paiements)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.current_page <= 1}
                onClick={() => fetchPayments(pagination.current_page - 1)}
                className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 disabled:opacity-40 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-900"
              >
                Précédent
              </button>
              <button
                type="button"
                disabled={pagination.current_page >= pagination.last_page}
                onClick={() => fetchPayments(pagination.current_page + 1)}
                className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 disabled:opacity-40 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-900"
              >
                Suivant
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL : Enregistrer un paiement */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-900">
              <h3 className="font-bold text-base text-neutral-900 dark:text-white">
                Enregistrement d'un encaissement
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4 pt-4 text-xs">
              {formError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Sélection Étudiant */}
              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  1. Étudiant concerné *
                </label>
                <select
                  required
                  value={formData.etudiant_id}
                  onChange={(e) => handleStudentChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white focus:outline-none"
                >
                  <option value="">Sélectionner un étudiant...</option>
                  {studentsList.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.nom_complet} ({st.numero_etudiant})
                    </option>
                  ))}
                </select>
              </div>

              {/* Sélection Échéance */}
              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  2. Échéance / Tranche à solder *
                </label>
                {loadingInstallments ? (
                  <p className="text-neutral-400 py-2">Recherche des échéances de l'étudiant...</p>
                ) : studentInstallments.length === 0 ? (
                  <p className="text-neutral-400 py-1 italic">
                    {formData.etudiant_id
                      ? 'Aucune échéance impayée pour cet étudiant.'
                      : 'Veuillez d\'abord sélectionner un étudiant.'}
                  </p>
                ) : (
                  <select
                    required
                    value={formData.echeance_id}
                    onChange={(e) => handleInstallmentChange(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white focus:outline-none"
                  >
                    <option value="">Sélectionner l'échéance à régler...</option>
                    {studentInstallments.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.frais_libelle} - Limite : {e.date_limite} | Reste dû : {formatMoney(e.reste_a_payer)}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-neutral-700 dark:text-neutral-300">
                      3. Montant à verser (MAD) *
                    </label>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                      Règlement intégral
                    </span>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    required
                    readOnly={Boolean(formData.echeance_id)}
                    value={formData.montant}
                    onChange={(e) => setFormData({ ...formData, montant: e.target.value })}
                    placeholder="Sélectionnez l'échéance"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-800/80 font-bold text-emerald-600 dark:text-emerald-400 focus:outline-none cursor-not-allowed"
                  />
                  <p className="text-[10px] text-neutral-500 mt-1">
                    Paiement partiel non autorisé. La tranche est réglée en totalité.
                  </p>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    Mode de règlement *
                  </label>
                  <select
                    value={formData.mode_paiement}
                    onChange={(e) => setFormData({ ...formData, mode_paiement: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white focus:outline-none"
                  >
                    <option value="virement">Virement bancaire</option>
                    <option value="cheque">Chèque bancaire</option>
                    <option value="especes">Espèces / Caisse</option>
                    <option value="en_ligne">Paiement en ligne</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    Référence de transaction
                  </label>
                  <input
                    type="text"
                    value={formData.reference}
                    onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                    placeholder="VIR-20261120-XXXX"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 font-mono text-neutral-900 dark:text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    Date du règlement
                  </label>
                  <input
                    type="date"
                    value={formData.date_paiement}
                    onChange={(e) => setFormData({ ...formData, date_paiement: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Note comptable / Commentaire
                </label>
                <input
                  type="text"
                  value={formData.note}
                  onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                  placeholder="N° de chèque, banque émettrice, observations..."
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white focus:outline-none"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-neutral-100 dark:border-neutral-900">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 font-semibold cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Validation...' : 'Valider l\'encaissement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL : Reçu Officiel de Paiement (Printable) */}
      {showReceiptModal && selectedReceipt && (
        <div className="receipt-print-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in overflow-y-auto">
          <div className="receipt-print-modal-card w-full max-w-2xl rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] p-6 shadow-2xl space-y-4 my-8">
            <div className="no-print flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-900">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Encaissement Validé & Reçu Officiel Émis</span>
              </div>
              <button
                type="button"
                onClick={() => setShowReceiptModal(false)}
                className="p-1 text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Corps du Reçu officiel (sans logo app, informations exactes, cadre pour cachet de l'établissement) */}
            <div className="receipt-print-scroll max-h-[75vh] overflow-y-auto">
              <OfficialReceiptDocument receiptData={selectedReceipt} printId="receipt-print-area" />
            </div>

            <div className="no-print flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimer le reçu</span>
              </button>

              <button
                type="button"
                onClick={() => setShowReceiptModal(false)}
                className="px-4 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 text-xs font-semibold cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
