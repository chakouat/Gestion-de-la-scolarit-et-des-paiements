import React, { useState, useEffect, useMemo } from 'react'
import api from '../../services/api'
import { useLanguage } from '../../context/LanguageContext'
import { useToast } from '../../context/ToastContext'
import {
  CalendarDays,
  Plus,
  Search,
  Eye,
  Trash2,
  X,
  AlertCircle,
  CheckCircle2,
  GraduationCap,
  Layers,
  User,
  ArrowRight,
  Calendar,
  DollarSign,
  AlertTriangle,
  Receipt,
  Clock,
  Sparkles,
} from 'lucide-react'

export default function SchedulesManagement({ initialStudentId = null }) {
  const { t } = useLanguage()
  const { toast } = useToast()

  const [schedules, setSchedules] = useState([])
  const [studentsList, setStudentsList] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statutFilter, setStatutFilter] = useState('')

  // Modales
  const [showWizardModal, setShowWizardModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [selectedSchedule, setSelectedSchedule] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  // -------------------------------------------------------------
  // ÉTAT DU WIZARD DE GÉNÉRATION D'ÉCHÉANCIER
  // -------------------------------------------------------------
  const [selectedStudentId, setSelectedStudentId] = useState(initialStudentId || '')
  const [loadingPrepare, setLoadingPrepare] = useState(false)
  const [preparedData, setPreparedData] = useState(null)
  const [prepareError, setPrepareError] = useState(null)

  // Configuration des tranches
  const [nombreTranches, setNombreTranches] = useState(3)
  const [tranches, setTranches] = useState([])

  const fetchSchedules = async () => {
    setLoading(true)
    try {
      const res = await api.get('/admin/schedules', {
        params: {
          search: search || undefined,
          statut: statutFilter || undefined,
        },
      })
      if (res.data?.status === 'success') {
        setSchedules(res.data.data.data || [])
      }
    } catch (err) {
      console.error(err)
      toast.error('Impossible de charger les échéanciers.')
    } finally {
      setLoading(false)
    }
  }

  const fetchStudents = async () => {
    try {
      const res = await api.get('/admin/students?per_page=100&sort=alphabetical')
      if (res.data?.status === 'success') {
        setStudentsList(res.data.data.data || [])
      }
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => {
    fetchSchedules()
    fetchStudents()
  }, [search, statutFilter])

  // Ouvrir le wizard de génération
  const handleOpenWizard = (prefillStudentId = null) => {
    const sId = prefillStudentId || initialStudentId || ''
    setSelectedStudentId(sId)
    setPreparedData(null)
    setPrepareError(null)
    setTranches([])
    setShowWizardModal(true)

    if (sId) {
      handlePrepareStudent(sId)
    }
  }

  // Étape 2, 3 & 4 : Appel automatique du backend pour récupérer formation, niveau et frais
  const handlePrepareStudent = async (studentId) => {
    setSelectedStudentId(studentId)
    if (!studentId) {
      setPreparedData(null)
      setPrepareError(null)
      return
    }

    setLoadingPrepare(true)
    setPrepareError(null)
    setPreparedData(null)

    try {
      const res = await api.get('/admin/schedules/prepare-student', {
        params: { etudiant_id: studentId },
      })

      if (res.data?.status === 'success') {
        const data = res.data.data
        setPreparedData(data)
        // Initialiser 3 tranches équilibrées par défaut
        distributeTranches(data.total_montant, 3)
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        'Impossible de récupérer les frais associés à cet étudiant.'
      setPrepareError(msg)
      setPreparedData(err.response?.data?.data || null)
    } finally {
      setLoadingPrepare(false)
    }
  }

  // Étape 5 : Répartition équitable des tranches
  const distributeTranches = (total, count) => {
    const totalNum = parseFloat(total) || 0
    const nb = Math.max(1, parseInt(count, 10) || 1)
    setNombreTranches(nb)

    if (totalNum <= 0) return

    const part = Math.floor((totalNum / nb) * 100) / 100
    const remainder = Math.round((totalNum - part * nb) * 100) / 100

    const today = new Date()
    const newTranches = []

    for (let i = 0; i < nb; i++) {
      const montant = i === 0 ? part + remainder : part
      const dueDate = new Date(today)
      dueDate.setMonth(today.getMonth() + i + 1) // 1 mois d'écart entre chaque tranche

      newTranches.push({
        numero: i + 1,
        montant: montant.toFixed(2),
        date_limite: dueDate.toISOString().split('T')[0],
      })
    }

    setTranches(newTranches)
  }

  const handleAddTranche = () => {
    setTranches((prev) => {
      const nextNum = prev.length + 1
      const lastDate = prev.length > 0 ? new Date(prev[prev.length - 1].date_limite) : new Date()
      lastDate.setMonth(lastDate.getMonth() + 1)

      return [
        ...prev,
        {
          numero: nextNum,
          montant: '0.00',
          date_limite: lastDate.toISOString().split('T')[0],
        },
      ]
    })
  }

  const handleRemoveTranche = (index) => {
    if (tranches.length <= 1) return
    const filtered = tranches.filter((_, idx) => idx !== index)
    const renumbered = filtered.map((t, idx) => ({ ...t, numero: idx + 1 }))
    setTranches(renumbered)
  }

  // Calcul en direct de la somme des tranches
  const sumTranches = useMemo(() => {
    return tranches.reduce((acc, t) => acc + (parseFloat(t.montant) || 0), 0)
  }, [tranches])

  const totalFees = preparedData?.total_montant || 0
  const difference = Math.abs(sumTranches - totalFees)
  const isBalanced = totalFees > 0 && difference < 0.05

  // Étape 6 : Enregistrement de l'échéancier
  const handleSaveSchedule = async (e) => {
    e.preventDefault()

    if (!preparedData) {
      toast.error('Veuillez sélectionner un étudiant valide.')
      return
    }

    if (!isBalanced) {
      toast.error(
        `La somme des tranches (${sumTranches.toFixed(2)} MAD) doit correspondre exactement au total des frais (${totalFees.toFixed(2)} MAD).`
      )
      return
    }

    // Vérifier les dates
    for (let i = 0; i < tranches.length; i++) {
      if (!tranches[i].date_limite) {
        toast.error(`Veuillez renseigner la date limite de la tranche #${i + 1}.`)
        return
      }
    }

    setSubmitting(true)
    try {
      const payload = {
        etudiant_id: preparedData.etudiant.id,
        formation_id: preparedData.formation.id,
        niveau_id: preparedData.niveau.id,
        annee_scolaire: preparedData.annee_scolaire,
        montant_total: totalFees,
        tranches: tranches.map((t) => ({
          montant: parseFloat(t.montant),
          date_limite: t.date_limite,
        })),
      }

      const res = await api.post('/admin/schedules', payload)
      if (res.data?.status === 'success') {
        toast.success('Échéancier généré et enregistré avec succès !')
        setShowWizardModal(false)
        fetchSchedules()
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Erreur lors de la génération de l\'échéancier.'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Confirmez-vous la suppression de cet échéancier ?')) return
    try {
      const res = await api.delete(`/admin/schedules/${id}`)
      if (res.data?.status === 'success') {
        toast.success(res.data.message)
        fetchSchedules()
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de la suppression.')
    }
  }

  const formatMoney = (val) =>
    new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
      maximumFractionDigits: 2,
    }).format(val || 0)

  // Tri alphabétique des étudiants (par nom puis prénom)
  const sortedStudents = useMemo(() => {
    return [...studentsList].sort((a, b) => {
      const nomA = (a.nom || a.user?.nom || '').toLowerCase()
      const nomB = (b.nom || b.user?.nom || '').toLowerCase()
      if (nomA !== nomB) return nomA.localeCompare(nomB)
      const prenomA = (a.prenom || a.user?.prenom || '').toLowerCase()
      const prenomB = (b.prenom || b.user?.prenom || '').toLowerCase()
      return prenomA.localeCompare(prenomB)
    })
  }, [studentsList])

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Header principal */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-white flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
              <CalendarDays className="w-5 h-5 text-neutral-700 dark:text-neutral-300" />
            </div>
            Gestion des Échéanciers
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Générez automatiquement les échéances à partir des frais configurés pour chaque formation et niveau.
          </p>
        </div>

        <button
          onClick={() => handleOpenWizard()}
          className="px-4 py-2.5 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black font-semibold text-xs flex items-center gap-2 hover:opacity-90 transition cursor-pointer self-start sm:self-auto shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Générer un échéancier
        </button>
      </div>

      {/* 2. Barre de filtres et recherche */}
      <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111111] flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Rechercher par étudiant, matricule..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-none"
          />
        </div>

        <select
          value={statutFilter}
          onChange={(e) => setStatutFilter(e.target.value)}
          className="px-3 py-2 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 focus:outline-none"
        >
          <option value="">Tous les statuts</option>
          <option value="En cours">En cours</option>
          <option value="Soldé">Soldé</option>
          <option value="En retard">En retard</option>
          <option value="En attente">En attente</option>
        </select>
      </div>

      {/* 3. Table des Échéanciers */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-3">
          <div className="w-7 h-7 rounded-full border-2 border-neutral-900 dark:border-white border-t-transparent animate-spin" />
          <p className="text-xs text-neutral-500">Chargement des échéanciers...</p>
        </div>
      ) : schedules.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-800 p-12 text-center bg-white/40 dark:bg-neutral-950/40">
          <div className="w-12 h-12 rounded-2xl bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center mx-auto mb-3">
            <CalendarDays className="w-6 h-6 text-neutral-400" />
          </div>
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
            Aucun échéancier trouvé
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-sm mx-auto">
            Générez un nouvel échéancier en sélectionnant un étudiant. Les frais de sa formation et de son niveau seront automatiquement récupérés.
          </p>
          <button
            onClick={() => handleOpenWizard()}
            className="mt-4 px-4 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black font-semibold text-xs inline-flex items-center gap-2 hover:opacity-90 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Générer un échéancier
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0f0f0f] shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800/80 bg-neutral-50/50 dark:bg-neutral-900/50 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Étudiant</th>
                  <th className="py-3 px-4">Formation & Niveau</th>
                  <th className="py-3 px-4">Total Frais</th>
                  <th className="py-3 px-4">Total Payé</th>
                  <th className="py-3 px-4">Reste à payer</th>
                  <th className="py-3 px-4 text-center">Tranches</th>
                  <th className="py-3 px-4 text-center">Statut</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/60 text-xs">
                {schedules.map((sch) => (
                  <tr
                    key={sch.id}
                    onClick={() => {
                      setSelectedSchedule(sch)
                      setShowDetailModal(true)
                    }}
                    className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/40 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-4 font-semibold text-neutral-900 dark:text-white">
                      <div>{sch.etudiant_nom || 'Étudiant'}</div>
                      <div className="text-[11px] text-neutral-400 font-mono font-normal">
                        {sch.numero_etudiant}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-medium text-neutral-900 dark:text-neutral-200 flex items-center gap-1">
                          <GraduationCap className="w-3.5 h-3.5 text-neutral-400" />
                          {sch.formation_nom || 'Formation'}
                        </span>
                        <span className="text-[11px] text-neutral-500 flex items-center gap-1">
                          <Layers className="w-3 h-3 text-neutral-400" />
                          {sch.niveau_nom || 'Niveau'} &bull; {sch.annee_scolaire || '2026-2027'}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-semibold text-neutral-900 dark:text-white">
                      {formatMoney(sch.montant_total)}
                    </td>

                    <td className="py-3.5 px-4 font-semibold text-emerald-600 dark:text-emerald-400">
                      {formatMoney(sch.montant_paye)}
                    </td>

                    <td className="py-3.5 px-4 font-semibold text-amber-600 dark:text-amber-400">
                      {formatMoney(sch.reste_a_payer)}
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-[11px] font-medium text-neutral-700 dark:text-neutral-300">
                        {sch.nb_echeances} tranche(s)
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          sch.statut === 'Soldé'
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                            : sch.statut === 'En retard'
                            ? 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                        }`}
                      >
                        {sch.statut}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedSchedule(sch)
                            setShowDetailModal(true)
                          }}
                          className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                          title="Voir les détails"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {sch.montant_paye === 0 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDelete(sch.id)
                            }}
                            className="p-1.5 rounded-lg text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition cursor-pointer"
                            title="Supprimer l'échéancier"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. MODALE WIZARD : GÉNÉRATION D'UN ÉCHÉANCIER (6 ÉTAPES) */}
      {showWizardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-2xl bg-white dark:bg-[#121212] border border-neutral-200 dark:border-neutral-800 p-6 shadow-2xl animate-in zoom-in-95 duration-150 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200 dark:border-neutral-800">
              <div>
                <h2 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-emerald-500" />
                  Générer un échéancier de scolarité
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Récupération dynamique des frais selon l'inscription de l'étudiant
                </p>
              </div>
              <button
                onClick={() => setShowWizardModal(false)}
                className="text-neutral-400 hover:text-neutral-900 dark:hover:text-white p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSchedule} className="space-y-5 mt-4">
              {/* ÉTAPE 1 : SÉLECTION DE L'ÉTUDIANT */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
                  Étape 1 &bull; Sélectionner l'étudiant <span className="text-red-500">*</span>
                </label>

                <select
                  required
                  value={selectedStudentId}
                  onChange={(e) => handlePrepareStudent(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 focus:outline-none font-medium"
                >
                  <option value="" disabled>
                    -- Choisissez un étudiant dans la liste --
                  </option>
                  {sortedStudents.map((stu) => {
                    const nom = (stu.nom || stu.user?.nom || '').toUpperCase()
                    const prenom = stu.prenom || stu.user?.prenom || ''
                    const nomComplet = (stu.nom_complet || `${nom} ${prenom}`).trim() || 'Étudiant'
                    const matricule = stu.numero_etudiant || ''
                    const formation = stu.formation_nom || stu.filiere || 'Formation'
                    const niveau = stu.niveau_nom || stu.niveau || 'Niveau'

                    return (
                      <option key={stu.id} value={stu.id}>
                        {nomComplet} &bull; Matricule: {matricule} ({formation} - {niveau})
                      </option>
                    )
                  })}
                </select>
              </div>

              {/* CHARGEMENT DES FRAIS DE L'ÉTUDIANT */}
              {loadingPrepare && (
                <div className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/30 flex items-center justify-center gap-3">
                  <div className="w-5 h-5 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
                  <span className="text-xs text-neutral-600 dark:text-neutral-400 font-medium">
                    Récupération de la formation, du niveau et calcul des frais...
                  </span>
                </div>
              )}

              {/* ERREUR DE PRÉPARATION (ex: pas de frais ou déjà un échéancier) */}
              {prepareError && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 text-xs space-y-1.5">
                  <div className="flex items-center gap-2 font-bold">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Attention</span>
                  </div>
                  <p>{prepareError}</p>
                </div>
              )}

              {/* ÉTAPES 2, 3 & 4 : AFFICHAGE AUTOMATIQUE FORMATION, NIVEAU & RÉCAPITULATIF DES FRAIS */}
              {preparedData && (
                <div className="space-y-4 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                  {/* Badge d'inscription récupérée automatiquement */}
                  <div className="p-3 rounded-xl bg-neutral-100 dark:bg-neutral-900/80 border border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-emerald-500" />
                      <span className="text-xs font-bold text-neutral-900 dark:text-white">
                        {preparedData.formation.nom}
                      </span>
                      <span className="text-xs text-neutral-400">&bull;</span>
                      <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                        Niveau : {preparedData.niveau.nom}
                      </span>
                    </div>

                    <span className="px-2.5 py-0.5 rounded-full bg-neutral-200 dark:bg-neutral-800 text-[11px] font-mono text-neutral-600 dark:text-neutral-300">
                      {preparedData.annee_scolaire}
                    </span>
                  </div>

                  {preparedData.has_existing && (
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 text-xs flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>
                        Un échéancier (#{preparedData.existing_id}) est déjà enregistré pour cet étudiant pour l'année {preparedData.annee_scolaire}.
                      </span>
                    </div>
                  )}

                  {/* Tableau des frais récupérés automatiquement depuis la page Frais */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
                      <span>Étape 4 &bull; Frais récupérés automatiquement</span>
                      <span className="text-emerald-600 dark:text-emerald-400">
                        {preparedData.nb_frais} frais appliqué(s)
                      </span>
                    </div>

                    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden text-xs">
                      <table className="w-full text-left">
                        <thead className="bg-neutral-50 dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 font-semibold text-[11px]">
                          <tr>
                            <th className="py-2 px-3">Type de frais</th>
                            <th className="py-2 px-3 text-right">Montant</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/60">
                          {preparedData.frais.map((f) => (
                            <tr key={f.id} className="bg-white dark:bg-[#151515]">
                              <td className="py-2.5 px-3 font-medium text-neutral-800 dark:text-neutral-200">
                                {f.libelle}
                              </td>
                              <td className="py-2.5 px-3 text-right font-semibold text-neutral-900 dark:text-white">
                                {formatMoney(f.montant)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="bg-neutral-50 dark:bg-neutral-900 font-bold border-t border-neutral-200 dark:border-neutral-800">
                          <tr>
                            <td className="py-2.5 px-3 text-neutral-900 dark:text-white">
                              TOTAL GÉNÉRAL À RÉPARTIR
                            </td>
                            <td className="py-2.5 px-3 text-right text-emerald-600 dark:text-emerald-400 text-sm">
                              {formatMoney(preparedData.total_montant)}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>

                  {/* ÉTAPE 5 : CONFIGURATION DES TRANCHES */}
                  <div className="space-y-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
                        Étape 5 &bull; Répartition des tranches ({tranches.length})
                      </label>

                      <div className="flex items-center gap-2">
                        {/* Sélecteur rapide du nombre de tranches */}
                        <div className="flex items-center gap-1 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-lg">
                          {[1, 2, 3, 4].map((nb) => (
                            <button
                              key={nb}
                              type="button"
                              onClick={() => distributeTranches(preparedData.total_montant, nb)}
                              className={`px-2 py-0.5 rounded text-[11px] font-semibold transition ${
                                tranches.length === nb
                                  ? 'bg-white dark:bg-black text-neutral-900 dark:text-white shadow-xs'
                                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900'
                              }`}
                            >
                              {nb} {nb === 1 ? 'fois' : 'tranches'}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={handleAddTranche}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-neutral-900 text-white dark:bg-white dark:text-black hover:opacity-90 flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" />
                          Ajouter
                        </button>
                      </div>
                    </div>

                    {/* Liste des tranches modifiables */}
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {tranches.map((tranche, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-2.5 bg-neutral-50 dark:bg-neutral-900/60 p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800"
                        >
                          <div className="w-7 h-7 rounded-lg bg-white dark:bg-neutral-800 flex items-center justify-center text-xs font-bold text-neutral-700 dark:text-neutral-300 shrink-0 border border-neutral-200 dark:border-neutral-700">
                            T{idx + 1}
                          </div>

                          <div className="flex-1">
                            <label className="block text-[10px] text-neutral-500 mb-0.5">
                              Montant tranche (MAD)
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              required
                              value={tranche.montant}
                              onChange={(e) => {
                                const newT = [...tranches]
                                newT[idx].montant = e.target.value
                                setTranches(newT)
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 font-semibold focus:outline-none"
                            />
                          </div>

                          <div className="flex-1">
                            <label className="block text-[10px] text-neutral-500 mb-0.5">
                              Date d'échéance
                            </label>
                            <input
                              type="date"
                              required
                              value={tranche.date_limite}
                              onChange={(e) => {
                                const newT = [...tranches]
                                newT[idx].date_limite = e.target.value
                                setTranches(newT)
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 focus:outline-none"
                            />
                          </div>

                          {tranches.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveTranche(idx)}
                              className="p-1.5 text-neutral-400 hover:text-red-500 rounded-lg transition self-end mb-1"
                              title="Supprimer cette tranche"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Indicateur de balance financière */}
                    <div
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold ${
                        isBalanced
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                          : 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {isBalanced ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                        ) : (
                          <AlertCircle className="w-4 h-4 shrink-0" />
                        )}
                        <span>Somme des tranches : {formatMoney(sumTranches)}</span>
                      </div>
                      <div>
                        {isBalanced ? (
                          <span>Équilibré (Total: {formatMoney(totalFees)})</span>
                        ) : (
                          <span>Écart : {formatMoney(sumTranches - totalFees)}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Boutons actions */}
              <div className="flex items-center justify-end gap-2 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setShowWizardModal(false)}
                  className="px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 font-semibold text-xs hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting || !preparedData || !isBalanced || preparedData.has_existing}
                  className="px-5 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black font-semibold text-xs hover:opacity-90 transition disabled:opacity-50 cursor-pointer flex items-center gap-2"
                >
                  {submitting ? 'Génération en cours...' : 'Confirmer et générer l\'échéancier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. MODALE DE DÉTAIL D'UN ÉCHÉANCIER */}
      {showDetailModal && selectedSchedule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="relative w-full max-w-xl rounded-2xl bg-white dark:bg-[#121212] border border-neutral-200 dark:border-neutral-800 p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200 dark:border-neutral-800">
              <div>
                <h3 className="font-bold text-sm text-neutral-900 dark:text-white">
                  Échéancier #{selectedSchedule.id} &bull; {selectedSchedule.etudiant_nom}
                </h3>
                <p className="text-xs text-neutral-400">
                  {selectedSchedule.formation_nom} - {selectedSchedule.niveau_nom} ({selectedSchedule.annee_scolaire})
                </p>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="text-neutral-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 my-4 text-xs">
              {/* Synthèse financière */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-900">
                  <div className="text-[10px] text-neutral-500 font-bold uppercase">Total</div>
                  <div className="font-bold text-neutral-900 dark:text-white mt-1">
                    {formatMoney(selectedSchedule.montant_total)}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30">
                  <div className="text-[10px] text-emerald-600 font-bold uppercase">Payé</div>
                  <div className="font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                    {formatMoney(selectedSchedule.montant_paye)}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30">
                  <div className="text-[10px] text-amber-600 font-bold uppercase">Reste</div>
                  <div className="font-bold text-amber-600 dark:text-amber-400 mt-1">
                    {formatMoney(selectedSchedule.reste_a_payer)}
                  </div>
                </div>
              </div>

              {/* Instantané des frais ayant composé l'échéancier */}
              {selectedSchedule.details_frais && selectedSchedule.details_frais.length > 0 && (
                <div className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-1.5">
                  <div className="font-bold text-[11px] text-neutral-500 uppercase tracking-wider">
                    Frais constitutifs (Instantané)
                  </div>
                  <div className="space-y-1">
                    {selectedSchedule.details_frais.map((f, idx) => (
                      <div key={idx} className="flex justify-between text-neutral-700 dark:text-neutral-300">
                        <span>{f.libelle}</span>
                        <span className="font-semibold">{formatMoney(f.montant)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Liste des tranches */}
              <div className="space-y-2">
                <div className="font-bold text-[11px] text-neutral-500 uppercase tracking-wider">
                  Tranches programmées ({selectedSchedule.echeances?.length || 0})
                </div>
                <div className="space-y-1.5 max-h-60 overflow-y-auto">
                  {selectedSchedule.echeances?.map((ech, idx) => (
                    <div
                      key={ech.id}
                      className="p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 flex items-center justify-between"
                    >
                      <div>
                        <div className="font-semibold text-neutral-900 dark:text-white">
                          Tranche #{idx + 1} &bull; {formatMoney(ech.montant)}
                        </div>
                        <div className="text-[11px] text-neutral-400">
                          Échéance au {ech.date_limite}
                        </div>
                      </div>

                      <div className="text-right">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            ech.statut === 'Payé'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                              : ech.statut === 'En retard'
                              ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {ech.statut}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setShowDetailModal(false)}
                className="px-4 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black font-semibold text-xs"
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
