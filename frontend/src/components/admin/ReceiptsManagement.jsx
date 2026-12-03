import React, { useState, useEffect } from 'react'
import api from '../../services/api'
import { useLanguage } from '../../context/LanguageContext'
import { useToast } from '../../context/ToastContext'
import {
  FileText,
  Search,
  Eye,
  Printer,
  X,
  Calendar,
  CheckCircle2,
  Hash,
  Download,
} from 'lucide-react'
import OfficialReceiptDocument from '../common/OfficialReceiptDocument'

export default function ReceiptsManagement() {
  const { t } = useLanguage()
  const { toast } = useToast()
  const [receipts, setReceipts] = useState([])
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedReceipt, setSelectedReceipt] = useState(null)
  const [showModal, setShowModal] = useState(false)

  const fetchReceipts = async (page = 1) => {
    setLoading(true)
    try {
      const res = await api.get('/admin/receipts', {
        params: {
          page,
          search: search || undefined,
        },
      })
      const data = res.data.data
      setReceipts(data.data || [])
      setPagination({
        current_page: data.current_page || 1,
        last_page: data.last_page || 1,
        total: data.total || 0,
      })
    } catch (err) {
      console.error('Erreur chargement reçus:', err)
      toast({
        title: 'Erreur',
        description: 'Impossible de charger la liste des reçus.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReceipts(1)
  }, [search])

  const handleOpenReceipt = (receipt) => {
    setSelectedReceipt(receipt)
    setShowModal(true)
  }

  const handlePrint = () => {
    window.print()
    toast({
      title: 'Impression en cours',
      description: `Reçu ${selectedReceipt?.numero} envoyé à l'imprimante.`,
    })
  }

  const formatMoney = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'MAD',
      maximumFractionDigits: 2,
    }).format(amount || 0)
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '-'
    const d = new Date(dateStr)
    return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('fr-FR')
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-white flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
              <FileText className="w-5 h-5 text-neutral-700 dark:text-neutral-300" />
            </div>
            Gestion des Reçus
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Consultation, recherche et impression des reçus officiels de scolarité délivrés.
          </p>
        </div>

        <div className="text-xs font-medium px-3.5 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121214] text-neutral-600 dark:text-neutral-400 self-start sm:self-auto">
          Total : <span className="font-bold text-neutral-900 dark:text-white">{pagination.total}</span> reçus générés
        </div>
      </div>

      {/* Barre de filtre et recherche */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par numéro de reçu, transaction, étudiant ou matricule..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121214] text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-400"
          />
        </div>
      </div>

      {/* Tableau des reçus */}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121214] overflow-hidden shadow-2xs">
        {loading ? (
          <div className="p-12 text-center text-sm text-neutral-500">
            Chargement des reçus en cours...
          </div>
        ) : receipts.length === 0 ? (
          <div className="p-12 text-center text-sm text-neutral-500">
            Aucun reçu officiel trouvé pour le moment.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/40 text-neutral-500 dark:text-neutral-400 font-medium">
                  <th className="py-3 px-4">N° Reçu</th>
                  <th className="py-3 px-4">Date d'émission</th>
                  <th className="py-3 px-4">Étudiant</th>
                  <th className="py-3 px-4">Frais concernés</th>
                  <th className="py-3 px-4">Montant payé</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/60">
                {receipts.map((rec) => {
                  const paiement = rec.paiement || {}
                  const etudiant = paiement.etudiant || {}
                  const user = etudiant.user || {}
                  const echeance = paiement.echeance || {}
                  const frais = echeance.echeancier?.fraisScolarite

                  return (
                    <tr
                      key={rec.id}
                      className="hover:bg-neutral-50/80 dark:hover:bg-neutral-900/30 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-medium text-neutral-900 dark:text-white">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-neutral-100 dark:bg-neutral-800 text-xs">
                          <Hash className="w-3 h-3 text-neutral-400" />
                          {rec.numero}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-neutral-600 dark:text-neutral-400">
                        {formatDate(rec.date_emission || rec.created_at)}
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-neutral-900 dark:text-white">
                          {user.nom_complet || `${user.prenom || ''} ${user.nom || ''}` || 'Non renseigné'}
                        </div>
                        <div className="text-[11px] text-neutral-500 font-mono">
                          {etudiant.numero_etudiant || '-'}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-neutral-700 dark:text-neutral-300">
                        {frais?.libelle || 'Frais de scolarité'}
                      </td>

                      <td className="py-3 px-4 font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatMoney(rec.montant || paiement.montant)}
                      </td>

                      <td className="py-3 px-4 text-neutral-600 dark:text-neutral-400 capitalize">
                        {paiement.mode_paiement || 'Virement'}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenReceipt(rec)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-neutral-500" />
                          <span>Aperçu</span>
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.last_page > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-neutral-200 dark:border-neutral-800 text-xs">
            <span className="text-neutral-500">
              Page {pagination.current_page} sur {pagination.last_page}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pagination.current_page <= 1}
                onClick={() => fetchReceipts(pagination.current_page - 1)}
                className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 disabled:opacity-40 cursor-pointer"
              >
                Précédent
              </button>
              <button
                type="button"
                disabled={pagination.current_page >= pagination.last_page}
                onClick={() => fetchReceipts(pagination.current_page + 1)}
                className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 disabled:opacity-40 cursor-pointer"
              >
                Suivant
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal d'aperçu du reçu officiel */}
      {showModal && selectedReceipt && (
        <div className="receipt-print-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="receipt-print-modal-card relative w-full max-w-2xl bg-white dark:bg-[#121214] border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            {/* Boutons haut */}
            <div className="no-print flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-4">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-500" />
                <span className="font-semibold text-sm text-neutral-900 dark:text-white">
                  Reçu de Paiement #{selectedReceipt.numero}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 text-xs font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Télécharger PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-medium hover:opacity-90 transition cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimer</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="p-1.5 rounded-xl text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Document officiel du reçu avec cachet et sans logo de l'application */}
            <div className="receipt-print-scroll max-h-[75vh] overflow-y-auto">
              <OfficialReceiptDocument receiptData={selectedReceipt} printId="receipt-print-area" />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

