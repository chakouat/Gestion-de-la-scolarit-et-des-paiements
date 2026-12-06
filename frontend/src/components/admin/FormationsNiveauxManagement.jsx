import React, { useState, useEffect, useMemo } from 'react'
import api from '../../services/api'
import { useToast } from '../../context/ToastContext'
import { useLanguage } from '../../context/LanguageContext'
import {
  GraduationCap,
  Layers,
  Search,
  Plus,
  Edit2,
  Trash2,
  Power,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Filter,
  DollarSign,
  Calendar,
  Users,
  ChevronRight,
  ArrowUpDown,
  X,
  Clock,
  Sparkles,
} from 'lucide-react'

export default function FormationsNiveauxManagement() {
  const { t } = useLanguage()
  const { toast } = useToast()

  // Onglet actif : 'formations' ou 'niveaux'
  const [activeTab, setActiveTab] = useState('formations')

  // Données Formations
  const [formations, setFormations] = useState([])
  const [loadingFormations, setLoadingFormations] = useState(false)
  const [searchFormation, setSearchFormation] = useState('')
  const [statusFilterFormation, setStatusFilterFormation] = useState('all')

  // Données Niveaux
  const [niveaux, setNiveaux] = useState([])
  const [loadingNiveaux, setLoadingNiveaux] = useState(false)
  const [searchNiveau, setSearchNiveau] = useState('')
  const [formationFilterNiveau, setFormationFilterNiveau] = useState('all')
  const [statusFilterNiveau, setStatusFilterNiveau] = useState('all')

  // Modals
  const [formationModalOpen, setFormationModalOpen] = useState(false)
  const [editingFormation, setEditingFormation] = useState(null)
  const [formationForm, setFormationForm] = useState({
    nom: '',
    description: '',
    statut: 'Active',
  })

  const [niveauModalOpen, setNiveauModalOpen] = useState(false)
  const [editingNiveau, setEditingNiveau] = useState(null)
  const [niveauForm, setNiveauForm] = useState({
    formation_id: '',
    nom: '',
    statut: 'Active',
    tarif: {
      montant_total: '',
      type_paiement: 'une_fois',
      nombre_tranches: 1,
      annee_scolaire: '2026-2027',
      tranches: [
        { numero_tranche: 1, montant: '', date_echeance: '' },
      ],
    },
  })

  // Action en cours
  const [submitting, setSubmitting] = useState(false)
  const [deleteConfirmation, setDeleteConfirmation] = useState(null)

  // -------------------------------------------------------------
  // CHARGEMENT DES DONNÉES
  // -------------------------------------------------------------
  const fetchFormations = async () => {
    setLoadingFormations(true)
    try {
      const res = await api.get('/admin/formations')
      if (res.data?.status === 'success') {
        setFormations(res.data.data || [])
      }
    } catch (err) {
      console.error('Erreur chargement formations:', err)
      toast.error(t('err_load_formations'))
    } finally {
      setLoadingFormations(false)
    }
  }

  const fetchNiveaux = async () => {
    setLoadingNiveaux(true)
    try {
      const res = await api.get('/admin/niveaux')
      if (res.data?.status === 'success') {
        setNiveaux(res.data.data || [])
      }
    } catch (err) {
      console.error('Erreur chargement niveaux:', err)
      toast.error(t('err_load_niveaux'))
    } finally {
      setLoadingNiveaux(false)
    }
  }

  useEffect(() => {
    fetchFormations()
    fetchNiveaux()
  }, [])

  // -------------------------------------------------------------
  // GESTION FORMATIONS
  // -------------------------------------------------------------
  const openCreateFormationModal = () => {
    setEditingFormation(null)
    setFormationForm({
      nom: '',
      description: '',
      statut: 'Active',
    })
    setFormationModalOpen(true)
  }

  const openEditFormationModal = (formation) => {
    setEditingFormation(formation)
    setFormationForm({
      nom: formation.nom,
      description: formation.description || '',
      statut: formation.statut,
    })
    setFormationModalOpen(true)
  }

  const handleSaveFormation = async (e) => {
    e.preventDefault()
    if (!formationForm.nom.trim()) {
      toast.error(t('err_formation_name_req'))
      return
    }

    setSubmitting(true)
    try {
      if (editingFormation) {
        const res = await api.put(`/admin/formations/${editingFormation.id}`, formationForm)
        if (res.data?.status === 'success') {
          toast.success(t('msg_formation_updated'))
          setFormationModalOpen(false)
          fetchFormations()
          fetchNiveaux()
        }
      } else {
        const res = await api.post('/admin/formations', formationForm)
        if (res.data?.status === 'success') {
          toast.success(t('msg_formation_created'))
          setFormationModalOpen(false)
          fetchFormations()
        }
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Une erreur est survenue.'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleStatusFormation = async (formation) => {
    try {
      const res = await api.patch(`/admin/formations/${formation.id}/toggle-status`)
      if (res.data?.status === 'success') {
        toast.success(res.data.message)
        fetchFormations()
        fetchNiveaux()
      }
    } catch (err) {
      toast.error(err.response?.data?.message || t('err_status_change'))
    }
  }

  const handleDeleteFormation = async (id) => {
    try {
      const res = await api.delete(`/admin/formations/${id}`)
      if (res.data?.status === 'success') {
        toast.success(t('msg_formation_deleted'))
        setDeleteConfirmation(null)
        fetchFormations()
        fetchNiveaux()
      }
    } catch (err) {
      toast.error(err.response?.data?.message || t('err_delete_formation'))
    }
  }

  // -------------------------------------------------------------
  // GESTION NIVEAUX
  // -------------------------------------------------------------
  const openCreateNiveauModal = () => {
    const defaultFormationId = formations.find((f) => f.statut === 'Active')?.id || ''
    setEditingNiveau(null)
    setNiveauForm({
      formation_id: defaultFormationId,
      nom: '',
      statut: 'Active',
    })
    setNiveauModalOpen(true)
  }

  const openEditNiveauModal = (niveau) => {
    setEditingNiveau(niveau)
    setNiveauForm({
      formation_id: niveau.formation_id,
      nom: niveau.nom,
      statut: niveau.statut,
    })
    setNiveauModalOpen(true)
  }

  const handleSaveNiveau = async (e) => {
    e.preventDefault()
    if (!niveauForm.formation_id) {
      toast.error(t('err_select_formation'))
      return
    }
    if (!niveauForm.nom.trim()) {
      toast.error(t('err_level_name_req'))
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        formation_id: niveauForm.formation_id,
        nom: niveauForm.nom.trim(),
        statut: niveauForm.statut,
      }

      if (editingNiveau) {
        const res = await api.put(`/admin/niveaux/${editingNiveau.id}`, payload)
        if (res.data?.status === 'success') {
          toast.success(t('msg_level_updated'))
          setNiveauModalOpen(false)
          fetchNiveaux()
          fetchFormations()
        }
      } else {
        const res = await api.post('/admin/niveaux', payload)
        if (res.data?.status === 'success') {
          toast.success(t('msg_level_created'))
          setNiveauModalOpen(false)
          fetchNiveaux()
          fetchFormations()
        }
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Erreur lors de l\'enregistrement.'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleStatusNiveau = async (niveau) => {
    try {
      const res = await api.patch(`/admin/niveaux/${niveau.id}/toggle-status`)
      if (res.data?.status === 'success') {
        toast.success(res.data.message)
        fetchNiveaux()
      }
    } catch (err) {
      toast.error(err.response?.data?.message || t('err_status_change'))
    }
  }

  const handleDeleteNiveau = async (id) => {
    try {
      const res = await api.delete(`/admin/niveaux/${id}`)
      if (res.data?.status === 'success') {
        toast.success(t('msg_level_deleted'))
        setDeleteConfirmation(null)
        fetchNiveaux()
        fetchFormations()
      }
    } catch (err) {
      toast.error(err.response?.data?.message || t('err_delete_level'))
    }
  }

  // -------------------------------------------------------------
  // FILTRES
  // -------------------------------------------------------------
  const filteredFormations = useMemo(() => {
    return formations.filter((f) => {
      const matchesSearch =
        f.nom.toLowerCase().includes(searchFormation.toLowerCase()) ||
        (f.description && f.description.toLowerCase().includes(searchFormation.toLowerCase()))
      const matchesStatus =
        statusFilterFormation === 'all' || f.statut === statusFilterFormation
      return matchesSearch && matchesStatus
    })
  }, [formations, searchFormation, statusFilterFormation])

  const filteredNiveaux = useMemo(() => {
    return niveaux.filter((n) => {
      const matchesSearch =
        n.nom.toLowerCase().includes(searchNiveau.toLowerCase()) ||
        (n.formation?.nom && n.formation.nom.toLowerCase().includes(searchNiveau.toLowerCase()))
      const matchesFormation =
        formationFilterNiveau === 'all' || String(n.formation_id) === String(formationFilterNiveau)
      const matchesStatus =
        statusFilterNiveau === 'all' || n.statut === statusFilterNiveau
      return matchesSearch && matchesFormation && matchesStatus
    })
  }, [niveaux, searchNiveau, formationFilterNiveau, statusFilterNiveau])

  const formatMoney = (amount) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
      maximumFractionDigits: 0,
    }).format(amount || 0)
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Header principal de la section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-white flex items-center gap-2.5">
            <GraduationCap className="w-6 h-6 text-neutral-900 dark:text-white" />
            {t('programs_levels_title')}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            {t('programs_levels_sub')}
          </p>
        </div>

        {/* Bouton d'action selon l'onglet actif */}
        <div className="flex items-center gap-2">
          {activeTab === 'formations' ? (
            <button
              onClick={openCreateFormationModal}
              className="px-4 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black font-semibold text-xs flex items-center gap-2 shadow-xs hover:opacity-90 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t('add_formation')}
            </button>
          ) : (
            <button
              onClick={openCreateNiveauModal}
              disabled={formations.length === 0}
              className={`px-4 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black font-semibold text-xs flex items-center gap-2 shadow-xs hover:opacity-90 transition cursor-pointer ${formations.length === 0 ? 'opacity-50 cursor-not-allowed' : ''
                }`}
              title={formations.length === 0 ? 'Créez d\'abord au moins une formation' : ''}
            >
              <Plus className="w-4 h-4" />
              {t('add_level')}
            </button>
          )}
        </div>
      </div>

      {/* 2. Navigation par Onglets */}
      <div className="flex border-b border-neutral-200 dark:border-neutral-800 space-x-1">
        <button
          onClick={() => setActiveTab('formations')}
          className={`px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all cursor-pointer flex items-center gap-2 border-b-2 -mb-px ${activeTab === 'formations'
            ? 'border-neutral-900 dark:border-white text-neutral-900 dark:text-white bg-neutral-100 dark:bg-neutral-900/60'
            : 'border-transparent text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-50 dark:hover:bg-neutral-900/30'
            }`}
        >
          <GraduationCap className="w-4 h-4" />
          {t('tab_formations')} ({formations.length})
        </button>

        <button
          onClick={() => setActiveTab('niveaux')}
          className={`px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all cursor-pointer flex items-center gap-2 border-b-2 -mb-px ${activeTab === 'niveaux'
            ? 'border-neutral-900 dark:border-white text-neutral-900 dark:text-white bg-neutral-100 dark:bg-neutral-900/60'
            : 'border-transparent text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-50 dark:hover:bg-neutral-900/30'
            }`}
        >
          <Layers className="w-4 h-4" />
          {t('tab_niveaux')} ({niveaux.length})
        </button>
      </div>

      {/* ========================================================= */}
      {/* 3. CONTENU ONGLET 1 : FORMATIONS */}
      {/* ========================================================= */}
      {activeTab === 'formations' && (
        <div className="space-y-4">
          {/* Barre de recherche et filtres formations */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={searchFormation}
                onChange={(e) => setSearchFormation(e.target.value)}
                placeholder={t('search_formations_ph')}
                className="w-full pl-10 pr-4 py-2 rounded-xl text-xs bg-white dark:bg-[#111111] border border-neutral-200 dark:border-neutral-800 focus:outline-none focus:ring-1 focus:ring-neutral-400 dark:focus:ring-neutral-600 transition"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="w-4 h-4 text-neutral-400 shrink-0" />
              <select
                value={statusFilterFormation}
                onChange={(e) => setStatusFilterFormation(e.target.value)}
                className="px-3 py-2 rounded-xl text-xs bg-white dark:bg-[#111111] border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 focus:outline-none"
              >
                <option value="all">{t('all_statuses')}</option>
                <option value="Active">{t('filter_active_only')}</option>
                <option value="Inactive">{t('filter_inactive_only')}</option>
              </select>
            </div>
          </div>

          {/* Table des Formations */}
          {loadingFormations ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-3">
              <div className="w-7 h-7 rounded-full border-2 border-neutral-900 dark:border-white border-t-transparent animate-spin" />
              <p className="text-xs text-neutral-500">{t('loading_formations')}</p>
            </div>
          ) : filteredFormations.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-800 p-12 text-center bg-white/40 dark:bg-neutral-950/40">
              <div className="w-12 h-12 rounded-2xl bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center mx-auto mb-3">
                <GraduationCap className="w-6 h-6 text-neutral-400" />
              </div>
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
                {t('no_formation_found')}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-sm mx-auto">
                {formations.length === 0
                  ? t('no_formation_empty_desc')
                  : t('no_formation_filter_desc')}
              </p>
              {formations.length === 0 && (
                <button
                  onClick={openCreateFormationModal}
                  className="mt-4 px-4 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black font-semibold text-xs inline-flex items-center gap-2 hover:opacity-90 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {t('btn_create_first_formation')}
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0f0f0f] shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-200 dark:border-neutral-800/80 bg-neutral-50/50 dark:bg-neutral-900/50 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                      <th className="py-3 px-4">{t('col_formation')}</th>
                      <th className="py-3 px-4">{t('col_description')}</th>
                      <th className="py-3 px-4 text-center">{t('col_associated_levels')}</th>
                      <th className="py-3 px-4 text-center">{t('col_enrolled_students')}</th>
                      <th className="py-3 px-4 text-center">{t('col_status')}</th>
                      <th className="py-3 px-4 text-right">{t('col_actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/60 text-xs">
                    {filteredFormations.map((f) => (
                      <tr
                        key={f.id}
                        className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/40 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-semibold text-neutral-900 dark:text-white">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-neutral-100 dark:bg-neutral-800/80 flex items-center justify-center shrink-0">
                              <GraduationCap className="w-4 h-4 text-neutral-700 dark:text-neutral-300" />
                            </div>
                            <div>
                              <span>{f.nom}</span>
                              <div className="text-[10px] text-neutral-400 font-normal">
                                ID: #{f.id}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-neutral-600 dark:text-neutral-400 max-w-xs truncate">
                          {f.description || <span className="italic text-neutral-400">Aucune description</span>}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 font-medium text-[11px]">
                            <Layers className="w-3.5 h-3.5 text-neutral-500" />
                            {f.niveaux_count || 0} niveau(x)
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 font-medium text-[11px]">
                            <Users className="w-3.5 h-3.5 text-neutral-500" />
                            {f.etudiants_count || 0} inscrit(s)
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${f.statut === 'Active'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                              : 'bg-neutral-500/10 text-neutral-600 dark:text-neutral-400 border border-neutral-500/20'
                              }`}
                          >
                            {f.statut === 'Active' ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <XCircle className="w-3 h-3" />
                            )}
                            {f.statut}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleToggleStatusFormation(f)}
                              title={f.statut === 'Active' ? 'Désactiver la formation' : 'Activer la formation'}
                              className={`p-1.5 rounded-lg border transition cursor-pointer ${f.statut === 'Active'
                                ? 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-amber-500 hover:border-amber-500/40'
                                : 'border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10'
                                }`}
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => openEditFormationModal(f)}
                              title="Modifier la formation"
                              className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeleteConfirmation({ type: 'formation', item: f })}
                              disabled={f.etudiants_count > 0 || f.niveaux_count > 0}
                              title={
                                f.etudiants_count > 0 || f.niveaux_count > 0
                                  ? 'Impossible de supprimer car des niveaux ou étudiants y sont attachés'
                                  : 'Supprimer'
                              }
                              className={`p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-400 transition ${f.etudiants_count > 0 || f.niveaux_count > 0
                                ? 'opacity-40 cursor-not-allowed'
                                : 'hover:text-red-500 hover:border-red-500/40 cursor-pointer'
                                }`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. CONTENU ONGLET 2 : NIVEAUX & FRAIS ASSOCIÉS */}
      {/* ========================================================= */}
      {activeTab === 'niveaux' && (
        <div className="space-y-4">
          {/* Barre de recherche et filtres niveaux */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={searchNiveau}
                onChange={(e) => setSearchNiveau(e.target.value)}
                placeholder="Rechercher un niveau..."
                className="w-full pl-10 pr-4 py-2 rounded-xl text-xs bg-white dark:bg-[#111111] border border-neutral-200 dark:border-neutral-800 focus:outline-none focus:ring-1 focus:ring-neutral-400 dark:focus:ring-neutral-600 transition"
              />
            </div>

            {/* Filtre par formation */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <GraduationCap className="w-4 h-4 text-neutral-400 shrink-0" />
              <select
                value={formationFilterNiveau}
                onChange={(e) => setFormationFilterNiveau(e.target.value)}
                className="px-3 py-2 rounded-xl text-xs bg-white dark:bg-[#111111] border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 focus:outline-none"
              >
                <option value="all">{t('all_formations')}</option>
                {formations.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.nom}
                  </option>
                ))}
              </select>
            </div>

            {/* Filtre par statut */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="w-4 h-4 text-neutral-400 shrink-0" />
              <select
                value={statusFilterNiveau}
                onChange={(e) => setStatusFilterNiveau(e.target.value)}
                className="px-3 py-2 rounded-xl text-xs bg-white dark:bg-[#111111] border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 focus:outline-none"
              >
                <option value="all">{t('all_statuses')}</option>
                <option value="Active">{t('filter_active_only')}</option>
                <option value="Inactive">{t('filter_inactive_only')}</option>
              </select>
            </div>
          </div>

          {/* Table des Niveaux */}
          {loadingNiveaux ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-3">
              <div className="w-7 h-7 rounded-full border-2 border-neutral-900 dark:border-white border-t-transparent animate-spin" />
              <p className="text-xs text-neutral-500">{t('loading_levels')}</p>
            </div>
          ) : filteredNiveaux.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-800 p-12 text-center bg-white/40 dark:bg-neutral-950/40">
              <div className="w-12 h-12 rounded-2xl bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center mx-auto mb-3">
                <Layers className="w-6 h-6 text-neutral-400" />
              </div>
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
                {t('no_level_found')}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-sm mx-auto">
                {niveaux.length === 0
                  ? t('no_level_empty_desc')
                  : t('no_level_filter_desc')}
              </p>
              {niveaux.length === 0 && formations.length > 0 && (
                <button
                  onClick={openCreateNiveauModal}
                  className="mt-4 px-4 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black font-semibold text-xs inline-flex items-center gap-2 hover:opacity-90 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {t('btn_create_first_level')}
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0f0f0f] shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-200 dark:border-neutral-800/80 bg-neutral-50/50 dark:bg-neutral-900/50 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                      <th className="py-3 px-4">{t('col_level')}</th>
                      <th className="py-3 px-4">{t('col_parent_formation')}</th>
                      <th className="py-3 px-4 text-center">{t('col_enrolled_students')}</th>
                      <th className="py-3 px-4 text-center">{t('col_status')}</th>
                      <th className="py-3 px-4 text-right">{t('col_actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/60 text-xs">
                    {filteredNiveaux.map((n) => {
                      return (
                        <tr
                          key={n.id}
                          className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/40 transition-colors"
                        >
                          <td className="py-3.5 px-4 font-semibold text-neutral-900 dark:text-white">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-xl bg-neutral-100 dark:bg-neutral-800/80 flex items-center justify-center shrink-0">
                                <Layers className="w-4 h-4 text-neutral-700 dark:text-neutral-300" />
                              </div>
                              <div>
                                <span>{n.nom}</span>
                                <div className="text-[10px] text-neutral-400 font-normal">
                                  ID: #{n.id}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-medium text-neutral-900 dark:text-neutral-200">
                              {n.formation?.nom || 'Inconnue'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 font-medium text-[11px]">
                              <Users className="w-3.5 h-3.5 text-neutral-500" />
                              {n.etudiants_count || 0} inscrit(s)
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${n.statut === 'Active'
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                : 'bg-neutral-500/10 text-neutral-600 dark:text-neutral-400 border border-neutral-500/20'
                                }`}
                            >
                              {n.statut === 'Active' ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : (
                                <XCircle className="w-3 h-3" />
                              )}
                              {n.statut}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleToggleStatusNiveau(n)}
                                title={n.statut === 'Active' ? 'Désactiver le niveau' : 'Activer le niveau'}
                                className={`p-1.5 rounded-lg border transition cursor-pointer ${n.statut === 'Active'
                                  ? 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-amber-500 hover:border-amber-500/40'
                                  : 'border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10'
                                  }`}
                              >
                                <Power className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => openEditNiveauModal(n)}
                                title="Modifier le niveau et ses frais"
                                className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setDeleteConfirmation({ type: 'niveau', item: n })}
                                disabled={n.etudiants_count > 0}
                                title={
                                  n.etudiants_count > 0
                                    ? 'Impossible de supprimer car des étudiants y sont inscrits'
                                    : 'Supprimer'
                                }
                                className={`p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-400 transition ${n.etudiants_count > 0
                                  ? 'opacity-40 cursor-not-allowed'
                                  : 'hover:text-red-500 hover:border-red-500/40 cursor-pointer'
                                  }`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. MODALE AJOUT / MODIFICATION FORMATION */}
      {/* ========================================================= */}
      {formationModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-[#121212] border border-neutral-200 dark:border-neutral-800 p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200 dark:border-neutral-800">
              <h2 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                <GraduationCap className="w-5 h-5" />
                {editingFormation ? t('modal_edit_formation_title') : t('modal_add_formation_title')}
              </h2>
              <button
                onClick={() => setFormationModalOpen(false)}
                className="text-neutral-400 hover:text-neutral-900 dark:hover:text-white p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveFormation} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {t('label_formation_name')} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder={t('ph_formation_name')}
                  value={formationForm.nom}
                  onChange={(e) => setFormationForm({ ...formationForm, nom: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 focus:outline-none focus:ring-1 focus:ring-neutral-400 dark:focus:ring-neutral-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {t('col_description')} <span className="text-neutral-400 font-normal">{t('label_optional')}</span>
                </label>
                <textarea
                  rows={3}
                  placeholder={t('ph_formation_desc')}
                  value={formationForm.description}
                  onChange={(e) => setFormationForm({ ...formationForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 focus:outline-none focus:ring-1 focus:ring-neutral-400 dark:focus:ring-neutral-600 resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {t('col_status')}
                </label>
                <select
                  value={formationForm.statut}
                  onChange={(e) => setFormationForm({ ...formationForm, statut: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 focus:outline-none"
                >
                  <option value="Active">{t('opt_active_enroll')}</option>
                  <option value="Inactive">{t('opt_inactive_susp')}</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setFormationModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 font-semibold text-xs hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black font-semibold text-xs hover:opacity-90 transition disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? t('saving') : editingFormation ? t('update_btn') : t('btn_create_formation')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 6. MODALE AJOUT / MODIFICATION NIVEAU & CONFIGURATION FRAIS */}
      {/* ========================================================= */}
      {niveauModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-2xl bg-white dark:bg-[#121212] border border-neutral-200 dark:border-neutral-800 p-6 shadow-2xl animate-in zoom-in-95 duration-150 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200 dark:border-neutral-800">
              <h2 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                <Layers className="w-5 h-5" />
                {editingNiveau ? t('modal_edit_level_title') : t('modal_add_level_title')}
              </h2>
              <button
                onClick={() => setNiveauModalOpen(false)}
                className="text-neutral-400 hover:text-neutral-900 dark:hover:text-white p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNiveau} className="space-y-5 mt-4">
              {/* Informations de base */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {t('label_parent_formation')} <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={niveauForm.formation_id}
                    onChange={(e) => setNiveauForm({ ...niveauForm, formation_id: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 focus:outline-none"
                  >
                    <option value="" disabled>
                      {t('select_formation_ph')}
                    </option>
                    {formations.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.nom} {f.statut === 'Inactive' ? `(${t('status_inactive')})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {t('label_level_name')} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={t('ph_level_name')}
                    value={niveauForm.nom}
                    onChange={(e) => setNiveauForm({ ...niveauForm, nom: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 focus:outline-none focus:ring-1 focus:ring-neutral-400 dark:focus:ring-neutral-600"
                  />
                </div>
              </div>

              {/* Statut du niveau */}
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {t('label_level_status')}
                </label>
                <select
                  value={niveauForm.statut}
                  onChange={(e) => setNiveauForm({ ...niveauForm, statut: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 focus:outline-none"
                >
                  <option value="Active">{t('opt_level_active')}</option>
                  <option value="Inactive">{t('opt_level_inactive')}</option>
                </select>
              </div>

              {/* Boutons actions modale */}
              <div className="flex items-center justify-end gap-2 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setNiveauModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 font-semibold text-xs hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black font-semibold text-xs hover:opacity-90 transition disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? t('saving') : editingNiveau ? t('btn_update_level') : t('btn_create_level')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 7. MODALE DE CONFIRMATION DE SUPPRESSION */}
      {/* ========================================================= */}
      {deleteConfirmation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="relative w-full max-w-sm rounded-2xl bg-white dark:bg-[#121212] border border-neutral-200 dark:border-neutral-800 p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="w-10 h-10 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-center text-neutral-900 dark:text-white">
              {t('confirm_delete_title')}
            </h3>
            <p className="text-xs text-center text-neutral-500 dark:text-neutral-400 mt-1">
              {t('confirm_delete_msg')}{' '}
              <strong className="text-neutral-900 dark:text-white">
                {deleteConfirmation.item.nom}
              </strong>{' '}
              ?
            </p>
            <div className="flex items-center justify-center gap-2 mt-5">
              <button
                onClick={() => setDeleteConfirmation(null)}
                className="px-3.5 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 font-semibold text-xs hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                {t('cancel')}
              </button>
              <button
                onClick={() => {
                  if (deleteConfirmation.type === 'formation') {
                    handleDeleteFormation(deleteConfirmation.item.id)
                  } else {
                    handleDeleteNiveau(deleteConfirmation.item.id)
                  }
                }}
                className="px-3.5 py-1.5 rounded-xl bg-red-600 text-white font-semibold text-xs hover:bg-red-700 transition"
              >
                {t('delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

