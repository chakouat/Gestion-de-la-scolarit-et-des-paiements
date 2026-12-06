import React, { useState, useEffect, useMemo } from 'react'
import api from '../../services/api'
import { useLanguage } from '../../context/LanguageContext'
import { useToast } from '../../context/ToastContext'
import {
  DollarSign,
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  AlertCircle,
  CheckCircle2,
  XCircle,
  GraduationCap,
  Layers,
  Filter,
  Calendar,
  Sparkles,
} from 'lucide-react'
import SearchableSelect from '../common/SearchableSelect'

export default function FeesManagement() {
  const { t } = useLanguage()
  const { toast } = useToast()

  const [fees, setFees] = useState([])
  const [formations, setFormations] = useState([])
  const [niveaux, setNiveaux] = useState([])
  const [loading, setLoading] = useState(true)

  // Filtres
  const [search, setSearch] = useState('')
  const [formationFilter, setFormationFilter] = useState('all')
  const [niveauFilter, setNiveauFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  // Modale création / édition
  const [showModal, setShowModal] = useState(false)
  const [editingFee, setEditingFee] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState(null)

  const [formData, setFormData] = useState({
    formation_id: '',
    niveau_id: '',
    libelle: '',
    montant: '',
    annee_scolaire: '2026-2027',
    description: '',
    statut: 'actif',
  })

  // Suggestions rapides pour le nom du frais
  const feePresets = [
    t('fee_preset_tuition'),
    t('fee_preset_reg'),
    t('fee_preset_ins'),
    t('fee_preset_workshops'),
    t('fee_preset_pfe'),
    t('fee_preset_exam'),
  ]

  // 1. Chargement des données
  const fetchFees = async () => {
    setLoading(true)
    try {
      const res = await api.get('/admin/fees', {
        params: {
          search: search || undefined,
          formation_id: formationFilter !== 'all' ? formationFilter : undefined,
          niveau_id: niveauFilter !== 'all' ? niveauFilter : undefined,
          statut: statusFilter !== 'all' ? statusFilter : undefined,
        },
      })
      if (res.data?.status === 'success') {
        setFees(res.data.data || [])
      }
    } catch (err) {
      console.error(err)
      toast.error(t('err_load_fees'))
    } finally {
      setLoading(false)
    }
  }

  const fetchFormationsAndNiveaux = async () => {
    try {
      const [formRes, nivRes] = await Promise.all([
        api.get('/admin/formations'),
        api.get('/admin/niveaux'),
      ])
      if (formRes.data?.status === 'success') {
        setFormations(formRes.data.data || [])
      }
      if (nivRes.data?.status === 'success') {
        setNiveaux(nivRes.data.data || [])
      }
    } catch (err) {
      console.error('Erreur chargement formations/niveaux:', err)
    }
  }

  useEffect(() => {
    fetchFormationsAndNiveaux()
  }, [])

  useEffect(() => {
    fetchFees()
  }, [search, formationFilter, niveauFilter, statusFilter])

  // Niveaux disponibles dans le modal selon la formation sélectionnée
  const availableNiveauxForForm = useMemo(() => {
    if (!formData.formation_id) return []
    return niveaux.filter(
      (n) => String(n.formation_id) === String(formData.formation_id) && n.statut === 'Active'
    )
  }, [niveaux, formData.formation_id])

  // Niveaux disponibles pour le filtre selon la formation sélectionnée
  const availableNiveauxForFilter = useMemo(() => {
    if (formationFilter === 'all') return niveaux
    return niveaux.filter((n) => String(n.formation_id) === String(formationFilter))
  }, [niveaux, formationFilter])

  const handleOpenCreate = () => {
    setEditingFee(null)
    const activeForm = formations.find((f) => f.statut === 'Active') || formations[0]
    const activeFormId = activeForm ? String(activeForm.id) : ''

    const matchingNiveaux = activeFormId
      ? niveaux.filter((n) => String(n.formation_id) === String(activeFormId) && n.statut === 'Active')
      : []
    const defaultNiveauId = matchingNiveaux.length > 0 ? String(matchingNiveaux[0].id) : ''

    setFormData({
      formation_id: activeFormId,
      niveau_id: defaultNiveauId,
      libelle: '',
      montant: '',
      annee_scolaire: '2026-2027',
      description: '',
      statut: 'actif',
    })
    setFormError(null)
    setShowModal(true)
  }

  const handleOpenEdit = (fee) => {
    setEditingFee(fee)
    setFormData({
      formation_id: fee.formation_id ? String(fee.formation_id) : '',
      niveau_id: fee.niveau_id ? String(fee.niveau_id) : '',
      libelle: fee.libelle,
      montant: fee.montant,
      annee_scolaire: fee.annee_scolaire || '2026-2027',
      description: fee.description || '',
      statut: fee.statut || 'actif',
    })
    setFormError(null)
    setShowModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.formation_id) {
      setFormError('Veuillez sélectionner la formation correspondante.')
      return
    }
    if (!formData.niveau_id) {
      setFormError('Veuillez sélectionner le niveau académique correspondant.')
      return
    }
    if (!formData.libelle.trim()) {
      setFormError('Veuillez saisir le nom ou libellé du frais.')
      return
    }
    if (!formData.montant || parseFloat(formData.montant) <= 0) {
      setFormError('Le montant du frais doit être supérieur à 0 MAD.')
      return
    }

    setSubmitting(true)
    setFormError(null)

    try {
      const payload = {
        formation_id: formData.formation_id,
        niveau_id: formData.niveau_id,
        libelle: formData.libelle.trim(),
        montant: parseFloat(formData.montant),
        annee_scolaire: formData.annee_scolaire,
        description: formData.description?.trim() || null,
        statut: formData.statut,
      }

      if (editingFee) {
        await api.put(`/admin/fees/${editingFee.id}`, payload)
        toast.success(t('msg_fee_updated'))
      } else {
        await api.post('/admin/fees', payload)
        toast.success(t('msg_fee_created'))
      }
      setShowModal(false)
      fetchFees()
    } catch (err) {
      const msg = err.response?.data?.message || 'Erreur lors de l\'enregistrement du frais.'
      setFormError(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce frais de scolarité ?')) return
    try {
      const res = await api.delete(`/admin/fees/${id}`)
      toast.success(res.data?.message || t('msg_fee_deleted'))
      fetchFees()
    } catch (err) {
      toast.error(err.response?.data?.message || t('err_delete_fee'))
    }
  }

  const formatMoney = (val) =>
    new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
      maximumFractionDigits: 2,
    }).format(val || 0)

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Header principal */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-white flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
              <DollarSign className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            {t('fees_title')}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            {t('fees_desc')}
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="px-4 py-2.5 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black font-semibold text-xs flex items-center gap-2 hover:opacity-90 transition cursor-pointer self-start sm:self-auto shadow-sm"
        >
          <Plus className="w-4 h-4" />
          {t('add_fee')}
        </button>
      </div>

      {/* 2. Barre de filtres et recherche */}
      <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111111] flex flex-wrap items-center gap-3">
        {/* Recherche textuelle */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder={t('search_fees_ph')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-none"
          />
        </div>

        {/* Filtre Formation */}
        <div className="flex items-center gap-2">
          <GraduationCap className="w-4 h-4 text-neutral-400 shrink-0" />
          <select
            value={formationFilter}
            onChange={(e) => {
              setFormationFilter(e.target.value)
              setNiveauFilter('all')
            }}
            className="px-3 py-2 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 focus:outline-none"
          >
            <option value="all">{t('all_formations')}</option>
            {formations.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nom}
              </option>
            ))}
          </select>
        </div>

        {/* Filtre Niveau */}
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-neutral-400 shrink-0" />
          <select
            value={niveauFilter}
            onChange={(e) => setNiveauFilter(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 focus:outline-none"
          >
            <option value="all">{t('all_levels')}</option>
            {availableNiveauxForFilter.map((n) => (
              <option key={n.id} value={n.id}>
                {n.nom} {n.formation ? `(${n.formation.nom})` : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Filtre Statut */}
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-neutral-400 shrink-0" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 focus:outline-none"
          >
            <option value="all">{t('all_statuses')}</option>
            <option value="actif">{t('filter_active_only')}</option>
            <option value="inactif">{t('filter_inactive_only')}</option>
          </select>
        </div>
      </div>

      {/* 4. Table des Frais */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-3">
          <div className="w-7 h-7 rounded-full border-2 border-neutral-900 dark:border-white border-t-transparent animate-spin" />
          <p className="text-xs text-neutral-500">{t('loading_fees')}</p>
        </div>
      ) : fees.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-800 p-12 text-center bg-white/40 dark:bg-neutral-950/40">
          <div className="w-12 h-12 rounded-2xl bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center mx-auto mb-3">
            <DollarSign className="w-6 h-6 text-neutral-400" />
          </div>
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
            {t('no_fee_configured')}
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-sm mx-auto">
            {t('no_fee_desc')}
          </p>
          <button
            onClick={handleOpenCreate}
            className="mt-4 px-4 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black font-semibold text-xs inline-flex items-center gap-2 hover:opacity-90 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t('btn_create_first_fee')}
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0f0f0f] shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800/80 bg-neutral-50/50 dark:bg-neutral-900/50 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                  <th className="py-3 px-4">{t('col_fee_name')}</th>
                  <th className="py-3 px-4">{t('col_formation')}</th>
                  <th className="py-3 px-4">{t('col_level')}</th>
                  <th className="py-3 px-4">{t('col_year')}</th>
                  <th className="py-3 px-4">{t('col_amount')}</th>
                  <th className="py-3 px-4 text-center">{t('col_status')}</th>
                  <th className="py-3 px-4 text-right">{t('col_actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/60 text-xs">
                {fees.map((f) => (
                  <tr
                    key={f.id}
                    className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/40 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-neutral-900 dark:text-white">
                        {f.libelle}
                      </div>
                      {f.description && (
                        <div className="text-[11px] text-neutral-400 mt-0.5 line-clamp-1 max-w-xs">
                          {f.description}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      {f.formation ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 font-medium text-[11px]">
                          <GraduationCap className="w-3.5 h-3.5 text-neutral-500" />
                          {f.formation.nom}
                        </span>
                      ) : (
                        <span className="text-neutral-400 italic text-[11px]">Général (non lié)</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      {f.niveau ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 font-medium text-[11px]">
                          <Layers className="w-3.5 h-3.5 text-neutral-500" />
                          {f.niveau.nom}
                        </span>
                      ) : (
                        <span className="text-neutral-400 italic text-[11px]">Tous niveaux</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-neutral-500 dark:text-neutral-400 font-mono text-[11px]">
                      {f.annee_scolaire || '2026-2027'}
                    </td>

                    <td className="py-3.5 px-4 font-bold text-emerald-600 dark:text-emerald-400">
                      {formatMoney(f.montant)}
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          f.statut === 'actif'
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                            : 'bg-neutral-500/10 text-neutral-600 dark:text-neutral-400 border border-neutral-500/20'
                        }`}
                      >
                        {f.statut === 'actif' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <XCircle className="w-3 h-3" />
                        )}
                        {f.statut === 'actif' ? 'Actif' : 'Inactif'}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleOpenEdit(f)}
                          className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                          title="Modifier ce frais"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(f.id)}
                          className="p-1.5 rounded-lg text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition cursor-pointer"
                          title="Supprimer ce frais"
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

      {/* 5. Modale Création / Modification d'un Frais */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-xl rounded-2xl bg-white dark:bg-[#121212] border border-neutral-200 dark:border-neutral-800 p-6 shadow-2xl animate-in zoom-in-95 duration-150 my-8">
            {/* Header modale */}
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200 dark:border-neutral-800">
              <h2 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-emerald-500" />
                {editingFee ? t('modal_edit_fee_title') : t('modal_new_fee_title')}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-neutral-400 hover:text-neutral-900 dark:hover:text-white p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              {formError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Sélection Formation (Auto-select avec recherche, triée par date de création décroissante) */}
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {t('fee_step_1_formation')} <span className="text-red-500">*</span>
                </label>
                <SearchableSelect
                  items={formations}
                  value={formData.formation_id}
                  getLabel={(f) => `${f.nom}${f.statut === 'Inactive' ? ` (${t('status_inactive')})` : ''}`}
                  placeholder={t('fee_search_formation_ph')}
                  required
                  onChange={(nextFormId) => {
                    const matching = niveaux
                      .filter((n) => String(n.formation_id) === String(nextFormId) && n.statut === 'Active')
                      .sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0))
                    setFormData({
                      ...formData,
                      formation_id: nextFormId,
                      niveau_id: matching.length > 0 ? String(matching[0].id) : '',
                    })
                  }}
                />
              </div>

              {/* Sélection Niveau (en cascade, auto-select avec recherche, trié par date de création décroissante) */}
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {t('fee_step_2_level')} <span className="text-red-500">*</span>
                </label>
                <SearchableSelect
                  items={availableNiveauxForForm}
                  value={formData.niveau_id}
                  disabled={!formData.formation_id}
                  getLabel={(n) => n.nom}
                  placeholder={
                    !formData.formation_id
                      ? t('fee_select_formation_above')
                      : availableNiveauxForForm.length === 0
                      ? t('fee_no_active_level')
                      : t('fee_search_level_ph')
                  }
                  required
                  onChange={(nextNiveauId) => setFormData({ ...formData, niveau_id: nextNiveauId })}
                />
                {formData.formation_id && availableNiveauxForForm.length === 0 && (
                  <p className="text-[11px] text-amber-500 mt-1">
                    {t('fee_no_active_level_hint')}
                  </p>
                )}
              </div>

              {/* Nom / Libellé du frais */}
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {t('fee_step_3_name')} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder={t('fee_name_ph')}
                  value={formData.libelle}
                  onChange={(e) => setFormData({ ...formData, libelle: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 focus:outline-none focus:ring-1 focus:ring-neutral-400 dark:focus:ring-neutral-600"
                />

                {/* Suggestions en un clic */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {feePresets.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setFormData({ ...formData, libelle: preset })}
                      className="px-2 py-0.5 rounded-md text-[10px] bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Montant & Année académique */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {t('fee_amount_mad')} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    placeholder={t('fee_amount_ph')}
                    value={formData.montant}
                    onChange={(e) => setFormData({ ...formData, montant: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 font-bold text-emerald-600 dark:text-emerald-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {t('fee_academic_year')}
                  </label>
                  <input
                    type="text"
                    placeholder="2026-2027"
                    value={formData.annee_scolaire}
                    onChange={(e) => setFormData({ ...formData, annee_scolaire: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 focus:outline-none"
                  />
                </div>
              </div>

              {/* Description & Statut */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {t('fee_desc_opt')}
                  </label>
                  <input
                    type="text"
                    placeholder={t('fee_desc_ph')}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {t('col_status')}
                  </label>
                  <select
                    value={formData.statut}
                    onChange={(e) => setFormData({ ...formData, statut: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 focus:outline-none"
                  >
                    <option value="actif">{t('status_active')}</option>
                    <option value="inactif">{t('status_inactive')}</option>
                  </select>
                </div>
              </div>

              {/* Boutons actions */}
              <div className="flex items-center justify-end gap-2 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 font-semibold text-xs hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black font-semibold text-xs hover:opacity-90 transition disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? t('saving') : editingFee ? t('update_btn') : t('btn_create_fee')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
