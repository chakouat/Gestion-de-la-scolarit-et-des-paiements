import React, { useState, useEffect } from 'react'
import api from '../../services/api'
import { useLanguage } from '../../context/LanguageContext'
import { useToast } from '../../context/ToastContext'
import {
  Users,
  Search,
  Plus,
  Filter,
  Eye,
  Edit2,
  Archive,
  ArchiveRestore,
  Mail,
  Copy,
  Check,
  X,
  AlertCircle,
  FileText,
  Calendar,
  GraduationCap,
  Layers,
  Sparkles,
} from 'lucide-react'

export default function StudentsManagement({ initialOpenModal = false, onNavigate } = {}) {
  const { t } = useLanguage()
  const { toast } = useToast()

  const [students, setStudents] = useState([])
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [formationFilter, setFormationFilter] = useState('')
  const [statutFilter, setStatutFilter] = useState('')

  // Formations et Niveaux dynamiques depuis la base de données
  const [availableFormations, setAvailableFormations] = useState([])
  const [availableNiveaux, setAvailableNiveaux] = useState([])
  const [loadingNiveauxModal, setLoadingNiveauxModal] = useState(false)

  // Modales
  const [showAddModal, setShowAddModal] = useState(initialOpenModal)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState(null)
  const [activationResult, setActivationResult] = useState(null)
  const [copiedLink, setCopiedLink] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState(null)

  // Formulaire d'ajout
  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    email: '',
    telephone: '',
    formation_id: '',
    niveau_id: '',
    annee_scolaire: '2026-2027',
  })

  // Formulaire d'édition
  const [editFormData, setEditFormData] = useState({
    id: null,
    nom: '',
    prenom: '',
    email: '',
    telephone: '',
    numero_etudiant: '',
    formation_id: '',
    niveau_id: '',
    annee_scolaire: '2026-2027',
    statut: 'actif',
  })
  const [editNiveauxList, setEditNiveauxList] = useState([])

  // -------------------------------------------------------------
  // CHARGEMENT INITIAL DES FORMATIONS ET ÉTUDIANTS
  // -------------------------------------------------------------
  const fetchFormationsList = async () => {
    try {
      const res = await api.get('/admin/formations')
      if (res.data?.status === 'success') {
        setAvailableFormations(res.data.data || [])
      }
    } catch (err) {
      console.error('Erreur chargement formations:', err)
    }
  }

  const fetchStudents = async (page = 1) => {
    setLoading(true)
    try {
      const params = {
        page,
        per_page: 10,
        search: search || undefined,
        formation_id: formationFilter || undefined,
        statut: statutFilter || undefined,
      }
      const res = await api.get('/admin/students', { params })
      if (res.data?.status === 'success') {
        setStudents(res.data.data.data)
        setPagination({
          current_page: res.data.data.current_page,
          last_page: res.data.data.last_page,
          total: res.data.data.total,
        })
      }
    } catch (err) {
      console.error('Erreur chargement étudiants:', err)
      toast.error(t('err_load_students'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFormationsList()
  }, [])

  useEffect(() => {
    fetchStudents(1)
  }, [search, formationFilter, statutFilter])

  // -------------------------------------------------------------
  // CASCADE DYNAMIQUE : FORMATION -> NIVEAUX (AJOUT)
  // -------------------------------------------------------------
  const handleFormationChange = async (formationId) => {
    setFormData((prev) => ({
      ...prev,
      formation_id: formationId,
      niveau_id: '', // Réinitialisation automatique du niveau sélectionné
    }))
    setAvailableNiveaux([])

    if (!formationId) return

    setLoadingNiveauxModal(true)
    try {
      const res = await api.get(`/admin/formations/${formationId}/niveaux?statut=Active`)
      if (res.data?.status === 'success') {
        const list = res.data.data || []
        setAvailableNiveaux(list)
        if (list.length > 0) {
          setFormData((prev) => ({ ...prev, niveau_id: String(list[0].id) }))
        }
      }
    } catch (err) {
      console.error('Erreur chargement niveaux de la formation:', err)
      toast.error(t('err_load_levels'))
    } finally {
      setLoadingNiveauxModal(false)
    }
  }

  // -------------------------------------------------------------
  // CASCADE DYNAMIQUE : FORMATION -> NIVEAUX (ÉDITION)
  // -------------------------------------------------------------
  const handleEditFormationChange = async (formationId) => {
    setEditFormData((prev) => ({
      ...prev,
      formation_id: formationId,
      niveau_id: '',
    }))
    setEditNiveauxList([])

    if (!formationId) return

    try {
      const res = await api.get(`/admin/formations/${formationId}/niveaux?statut=Active`)
      if (res.data?.status === 'success') {
        setEditNiveauxList(res.data.data || [])
      }
    } catch (err) {
      console.error('Erreur chargement niveaux pour édition:', err)
    }
  }

  // -------------------------------------------------------------
  // AJOUT D'UN ÉTUDIANT
  // -------------------------------------------------------------
  const handleOpenAddModal = () => {
    setActivationResult(null)
    setFormError(null)
    const activeFormations = availableFormations.filter((f) => f.statut === 'Active')
    const defaultFormationId = activeFormations.length > 0 ? String(activeFormations[0].id) : ''

    setFormData({
      nom: '',
      prenom: '',
      email: '',
      telephone: '',
      formation_id: defaultFormationId,
      niveau_id: '',
      annee_scolaire: '2026-2027',
    })

    if (defaultFormationId) {
      handleFormationChange(defaultFormationId)
    }

    setShowAddModal(true)
  }

  const handleAddSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setFormError(null)

    if (!formData.formation_id) {
      setFormError('Veuillez sélectionner une formation.')
      setSubmitting(false)
      return
    }

    if (!formData.niveau_id) {
      setFormError('Veuillez sélectionner un niveau académique.')
      setSubmitting(false)
      return
    }

    try {
      const payload = {
        nom: formData.nom.trim(),
        prenom: formData.prenom.trim(),
        email: formData.email.trim(),
        telephone: formData.telephone.trim(),
        formation_id: parseInt(formData.formation_id, 10),
        niveau_id: parseInt(formData.niveau_id, 10),
        annee_scolaire: formData.annee_scolaire.trim(),
      }

      const res = await api.post('/admin/students', payload)
      if (res.data?.status === 'success') {
        setActivationResult(res.data.data)
        toast.success(t('msg_student_added'))
        fetchStudents(pagination.current_page)
        fetchFormationsList()
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Erreur lors de la création de l\'étudiant.'
      setFormError(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  // -------------------------------------------------------------
  // DÉTAIL D'UN ÉTUDIANT
  // -------------------------------------------------------------
  const handleOpenDetail = async (student) => {
    try {
      const res = await api.get(`/admin/students/${student.id}`)
      if (res.data?.status === 'success') {
        setSelectedStudent(res.data.data)
        setShowDetailModal(true)
      }
    } catch (err) {
      toast.error(t('err_load_student_details'))
    }
  }

  // -------------------------------------------------------------
  // ÉDITION D'UN ÉTUDIANT
  // -------------------------------------------------------------
  const handleOpenEdit = async (student) => {
    try {
      const res = await api.get(`/admin/students/${student.id}`)
      if (res.data?.status === 'success') {
        const etu = res.data.data.etudiant
        setEditFormData({
          id: etu.id,
          nom: etu.user?.nom || '',
          prenom: etu.user?.prenom || '',
          email: etu.user?.email || '',
          telephone: etu.telephone || '',
          numero_etudiant: etu.numero_etudiant || '',
          formation_id: etu.formation_id ? String(etu.formation_id) : '',
          niveau_id: etu.niveau_id ? String(etu.niveau_id) : '',
          annee_scolaire: etu.annee_scolaire || '2026-2027',
          statut: etu.statut || 'actif',
        })

        if (etu.formation_id) {
          const niveauxRes = await api.get(`/admin/formations/${etu.formation_id}/niveaux`)
          if (niveauxRes.data?.status === 'success') {
            setEditNiveauxList(niveauxRes.data.data || [])
          }
        } else {
          setEditNiveauxList([])
        }

        setShowEditModal(true)
      }
    } catch (err) {
      toast.error(t('err_load_student_edit'))
    }
  }

  const handleEditSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const payload = {
        nom: editFormData.nom,
        prenom: editFormData.prenom,
        email: editFormData.email,
        telephone: editFormData.telephone,
        numero_etudiant: editFormData.numero_etudiant,
        formation_id: editFormData.formation_id ? parseInt(editFormData.formation_id, 10) : null,
        niveau_id: editFormData.niveau_id ? parseInt(editFormData.niveau_id, 10) : null,
        annee_scolaire: editFormData.annee_scolaire,
        statut: editFormData.statut,
      }

      const res = await api.put(`/admin/students/${editFormData.id}`, payload)
      if (res.data?.status === 'success') {
        toast.success(t('msg_student_updated'))
        setShowEditModal(false)
        fetchStudents(pagination.current_page)
      }
    } catch (err) {
      toast.error(err.response?.data?.message || t('err_update_generic'))
    } finally {
      setSubmitting(false)
    }
  }

  // -------------------------------------------------------------
  // ARCHIVAGE / RÉACTIVATION
  // -------------------------------------------------------------
  const handleToggleArchive = async (student) => {
    const isCurrentlyActive = student.statut === 'actif'
    const confirmMsg = isCurrentlyActive
      ? 'Voulez-vous vraiment archiver cet étudiant ?'
      : 'Voulez-vous réactiver cet étudiant ?'
    if (!window.confirm(confirmMsg)) return

    try {
      const res = await api.patch(`/admin/students/${student.id}/toggle-status`)
      if (res.data?.status === 'success') {
        toast.success(res.data.message)
        fetchStudents(pagination.current_page)
      }
    } catch (err) {
      toast.error(err.response?.data?.message || t('err_status_change'))
    }
  }

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
    setCopiedLink(true)
    toast.success(t('msg_password_copied'))
    setTimeout(() => setCopiedLink(false), 2000)
  }

  const formatMoney = (amount) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
      maximumFractionDigits: 0,
    }).format(amount || 0)
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-white flex items-center gap-2.5">
            <Users className="w-6 h-6 text-neutral-900 dark:text-white" />
            {t('students_mgmt')}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            {t('students_desc')}
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAddModal}
          className="px-4 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black font-semibold text-xs flex items-center gap-2 shadow-xs hover:opacity-90 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t('add_student')}
        </button>
      </div>

      {/* Barre de recherche et filtres */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('search_students_ph')}
            className="w-full pl-10 pr-4 py-2 rounded-xl text-xs bg-white dark:bg-[#111111] border border-neutral-200 dark:border-neutral-800 focus:outline-none focus:ring-1 focus:ring-neutral-400 dark:focus:ring-neutral-600 transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {/* Filtre Formations dynamique */}
          <select
            value={formationFilter}
            onChange={(e) => setFormationFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111111] text-xs text-neutral-700 dark:text-neutral-300 focus:outline-none cursor-pointer"
          >
            <option value="">{t('all_formations')}</option>
            {availableFormations.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nom}
              </option>
            ))}
          </select>

          {/* Filtre Statut */}
          <select
            value={statutFilter}
            onChange={(e) => setStatutFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111111] text-xs text-neutral-700 dark:text-neutral-300 focus:outline-none cursor-pointer"
          >
            <option value="">{t('all_statuses')}</option>
            <option value="actif">{t('filter_active_plural')}</option>
            <option value="inactif">{t('filter_inactive_plural')}</option>
          </select>
        </div>
      </div>

      {/* Tableau des étudiants */}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0f0f0f] overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800/80 bg-neutral-50/50 dark:bg-neutral-900/50 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                <th className="py-3 px-4">{t('col_matricule')}</th>
                <th className="py-3 px-4">{t('col_student')}</th>
                <th className="py-3 px-4">{t('program_and_level')}</th>
                <th className="py-3 px-4 text-right">{t('total_fees')}</th>
                <th className="py-3 px-4 text-right">{t('col_collected_amount')}</th>
                <th className="py-3 px-4 text-right">{t('col_remaining')}</th>
                <th className="py-3 px-4 text-center">{t('col_account')}</th>
                <th className="py-3 px-4 text-center">{t('col_status')}</th>
                <th className="py-3 px-4 text-right">{t('col_actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/60">
              {loading ? (
                <tr>
                  <td colSpan="9" className="text-center py-12 text-neutral-500">
                    <div className="w-6 h-6 rounded-full border-2 border-neutral-900 dark:border-white border-t-transparent animate-spin mx-auto mb-2" />
                    {t('loading_students')}
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center py-12 text-neutral-500">
                    {t('no_student_found')}
                  </td>
                </tr>
              ) : (
                students.map((st) => (
                  <tr
                    key={st.id}
                    className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/40 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono font-semibold text-neutral-900 dark:text-neutral-200">
                      {st.numero_etudiant}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-neutral-900 dark:text-white">
                        {st.nom_complet}
                      </p>
                      <p className="text-[11px] text-neutral-400">{st.email}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-neutral-800 dark:text-neutral-200 font-semibold flex items-center gap-1.5">
                        <GraduationCap className="w-3.5 h-3.5 text-neutral-400" />
                        {st.formation_nom || st.filiere}
                      </p>
                      <p className="text-[11px] text-neutral-500 flex items-center gap-1 mt-0.5">
                        <Layers className="w-3 h-3 text-neutral-400" />
                        {st.niveau_nom || st.niveau}
                        <span className="text-neutral-400 ml-1">({st.annee_scolaire})</span>
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium text-neutral-700 dark:text-neutral-300">
                      {formatMoney(st.total_frais)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium text-emerald-600 dark:text-emerald-400">
                      {formatMoney(st.total_paye)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-amber-600 dark:text-amber-400">
                      {formatMoney(st.reste_a_payer)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${st.is_active
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                          }`}
                      >
                        {st.is_active ? t('account_activated') : t('account_pending')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          st.statut === 'actif'
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : st.statut === 'archive'
                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                            : 'bg-neutral-500/10 text-neutral-500'
                        }`}
                      >
                        {st.statut === 'archive' ? t('status_archived') : st.statut === 'actif' ? t('status_active') : t('status_inactive')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenDetail(st)}
                          className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                          title="Consulter le profil"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(st)}
                          className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                          title="Modifier"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleArchive(st)}
                          className={`p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 transition cursor-pointer ${
                            st.statut === 'actif'
                              ? 'text-neutral-500 hover:text-amber-600 hover:bg-amber-500/10'
                              : 'text-amber-600 hover:text-emerald-600 hover:bg-emerald-500/10'
                          }`}
                          title={st.statut === 'actif' ? 'Archiver' : 'Réactiver'}
                        >
                          {st.statut === 'actif' ? (
                            <Archive className="w-3.5 h-3.5" />
                          ) : (
                            <ArchiveRestore className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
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
              Page {pagination.current_page} sur {pagination.last_page} ({pagination.total} étudiants)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.current_page <= 1}
                onClick={() => fetchStudents(pagination.current_page - 1)}
                className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 disabled:opacity-40 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-900"
              >
                Précédent
              </button>
              <button
                type="button"
                disabled={pagination.current_page >= pagination.last_page}
                onClick={() => fetchStudents(pagination.current_page + 1)}
                className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 disabled:opacity-40 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-900"
              >
                Suivant
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* MODAL : AJOUTER UN ÉTUDIANT (DYNAMIQUE) */}
      {/* ========================================================= */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-xl rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200 dark:border-neutral-800">
              <div>
                <h3 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  {t('modal_add_student_title')}
                </h3>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                  {t('modal_add_student_sub')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActivationResult(null)
                  setShowAddModal(false)
                }}
                className="p-1 rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activationResult ? (
              <div className="py-6 space-y-4">
                <div className="p-4 rounded-2xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <Check className="w-5 h-5 text-emerald-500" />
                    <span>{t('student_created_banner')}</span>
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400">
                    {activationResult.email_sent ? (
                      <>
                        {t('student_email_sent_to')} <strong>{activationResult.username}</strong>.
                      </>
                    ) : (
                      <span className="text-amber-600 dark:text-amber-400 font-medium">
                        {t('student_email_failed')} <strong>{activationResult.username}</strong> (SMTP <code>backend/.env</code>).
                      </span>
                    )}
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50 space-y-3 text-xs">
                  <div>
                    <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider block mb-1">
                      {t('label_platform')}
                    </span>
                    <span className="font-bold text-neutral-900 dark:text-white text-sm">Nexoria</span>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider block mb-1">
                      {t('label_username_email')}
                    </span>
                    <span className="font-mono font-semibold text-neutral-900 dark:text-white text-xs select-all">
                      {activationResult.username}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider block mb-1">
                      {t('label_temp_password')}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm bg-white dark:bg-black px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 select-all">
                        {activationResult.temp_password}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(activationResult.temp_password)}
                        className="p-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 text-xs font-medium cursor-pointer shrink-0 flex items-center gap-1.5"
                        title={t('copy_btn')}
                      >
                        {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedLink ? t('copied_btn') : t('copy_btn')}</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 text-xs">
                  {t('student_pwd_notice')}
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setActivationResult(null)
                      setShowAddModal(false)
                    }}
                    className="px-5 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 text-xs font-semibold cursor-pointer"
                  >
                    {t('close')}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAddSubmit} className="space-y-4 pt-4 text-xs">
                {formError && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Nom et Prénom */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      {t('label_last_name')}
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.nom}
                      onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                      placeholder={t('ph_last_name')}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      {t('label_first_name')}
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.prenom}
                      onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
                      placeholder={t('ph_first_name')}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Email et Téléphone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      {t('label_email_username')}
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder={t('ph_student_email')}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      {t('label_phone_req')}
                    </label>
                    <input
                      type="tel"
                      required
                      value={formData.telephone}
                      onChange={(e) => setFormData({ ...formData, telephone: e.target.value })}
                      placeholder="0600000000"
                      className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* CHAMPS DYNAMIQUES : FORMATION, NIVEAU & ANNÉE */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* 1. Formation */}
                  <div>
                    <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      {t('label_formation_req')}
                    </label>
                    <select
                      required
                      value={formData.formation_id}
                      onChange={(e) => handleFormationChange(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white focus:outline-none cursor-pointer"
                    >
                      <option value="" disabled>
                        {availableFormations.length === 0
                          ? t('no_formation_configured')
                          : t('choose_formation')}
                      </option>
                      {availableFormations
                        .filter((f) => f.statut === 'Active')
                        .map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.nom}
                          </option>
                        ))}
                    </select>
                  </div>

                  {/* 2. Niveau dynamique en cascade */}
                  <div>
                    <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      {t('label_level_req')}
                    </label>
                    <select
                      required
                      disabled={!formData.formation_id || loadingNiveauxModal || availableNiveaux.length === 0}
                      value={formData.niveau_id}
                      onChange={(e) => setFormData({ ...formData, niveau_id: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {!formData.formation_id ? (
                        <option value="">{t('select_formation_first')}</option>
                      ) : loadingNiveauxModal ? (
                        <option value="">{t('loading_levels')}</option>
                      ) : availableNiveaux.length === 0 ? (
                        <option value="">{t('no_level_available')}</option>
                      ) : (
                        availableNiveaux.map((n) => (
                          <option key={n.id} value={n.id}>
                            {n.nom} {n.tarif?.montant_total ? `(${formatMoney(n.tarif.montant_total)})` : ''}
                          </option>
                        ))
                      )}
                    </select>
                    {formData.formation_id && !loadingNiveauxModal && availableNiveaux.length === 0 && (
                      <p className="text-[10px] text-amber-500 mt-1">
                        {t('no_active_level_for_formation')}
                      </p>
                    )}
                  </div>

                  {/* 3. Année scolaire */}
                  <div>
                    <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      {t('label_school_year_req')}
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.annee_scolaire}
                      onChange={(e) => setFormData({ ...formData, annee_scolaire: e.target.value })}
                      placeholder="2026-2027"
                      className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white focus:outline-none font-medium"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-neutral-100 dark:bg-neutral-900 text-neutral-500 text-[11px] flex items-center gap-2">
                  <span>{t('auto_pwd_info')}</span>
                </div>

                <div className="pt-3 flex items-center justify-end gap-2 border-t border-neutral-100 dark:border-neutral-900">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900 cursor-pointer"
                  >
                    {t('cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !formData.formation_id || !formData.niveau_id}
                    className="px-5 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 font-semibold cursor-pointer disabled:opacity-40"
                  >
                    {submitting ? t('creating') : t('btn_add_student')}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL : DÉTAIL DU PROFIL ÉTUDIANT */}
      {/* ========================================================= */}
      {showDetailModal && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-2xl rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white flex items-center justify-center font-bold text-base">
                  {selectedStudent.etudiant.user?.prenom?.[0]}
                </div>
                <div>
                  <h3 className="font-bold text-base text-neutral-900 dark:text-white">
                    {selectedStudent.etudiant.user?.nom_complet}
                  </h3>
                  <p className="text-xs text-neutral-500">
                    {t('label_matricule_colon')} <span className="font-mono text-neutral-900 dark:text-neutral-200">{selectedStudent.etudiant.numero_etudiant}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDetailModal(false)}
                className="p-1 rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Informations académiques */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-neutral-50 dark:bg-neutral-900/50 border border-neutral-200 dark:border-neutral-800 text-xs">
              <div>
                <span className="text-neutral-500 font-medium">{t('label_formation_colon')}</span>
                <p className="font-semibold text-neutral-900 dark:text-white mt-0.5">
                  {selectedStudent.formation_nom || selectedStudent.etudiant.formation?.nom || selectedStudent.etudiant.filiere}
                </p>
              </div>
              <div>
                <span className="text-neutral-500 font-medium">{t('label_level_colon')}</span>
                <p className="font-semibold text-neutral-900 dark:text-white mt-0.5">
                  {selectedStudent.niveau_nom || selectedStudent.etudiant.niveau_relation?.nom || selectedStudent.etudiant.niveau}
                </p>
              </div>
              <div>
                <span className="text-neutral-500 font-medium">{t('label_year_colon')}</span>
                <p className="font-semibold text-neutral-900 dark:text-white mt-0.5">
                  {selectedStudent.etudiant.annee_scolaire || '2026-2027'}
                </p>
              </div>
            </div>

            {/* Synthèse financière */}
            <div className="grid grid-cols-3 gap-3 p-4 rounded-xl bg-neutral-50 dark:bg-neutral-900/50 border border-neutral-200 dark:border-neutral-800 text-xs">
              <div>
                <span className="text-neutral-500">{t('label_total_fees')}</span>
                <p className="text-sm font-bold text-neutral-900 dark:text-white mt-0.5">
                  {formatMoney(selectedStudent.synthese.total_frais)}
                </p>
              </div>
              <div>
                <span className="text-neutral-500">{t('label_total_collected')}</span>
                <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {formatMoney(selectedStudent.synthese.total_paye)}
                </p>
              </div>
              <div>
                <span className="text-neutral-500">{t('label_remaining_balance')}</span>
                <p className="text-sm font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                  {formatMoney(selectedStudent.synthese.reste_a_payer)}
                </p>
              </div>
            </div>

            {/* Échéanciers & Tranches (Snapshot financier) */}
            <div>
              <h4 className="font-semibold text-xs uppercase tracking-wider text-neutral-500 mb-3">
                {t('section_schedules_tranches')}
              </h4>
              {selectedStudent.etudiant.echeanciers?.length === 0 ? (
                <p className="text-xs text-neutral-400 italic">{t('no_schedule_attached')}</p>
              ) : (
                <div className="space-y-3">
                  {selectedStudent.etudiant.echeanciers.map((ech) => (
                    <div
                      key={ech.id}
                      className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 text-xs space-y-2 bg-neutral-50/50 dark:bg-neutral-900/30"
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span>{ech.frais_scolarite?.libelle || t('fee_preset_tuition')}</span>
                        <span className="font-mono">{formatMoney(ech.montant_total)}</span>
                      </div>
                      <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                        {ech.echeances?.map((e) => (
                          <div
                            key={e.id}
                            className="py-2 flex items-center justify-between text-[11px]"
                          >
                            <span>{t('due_label')} {e.date_limite || '-'}</span>
                            <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                              {formatMoney(e.montant)} ({t('paid_colon')} {formatMoney(e.montant_paye)})
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${e.statut === 'Payé'
                                ? 'bg-emerald-500/10 text-emerald-500'
                                : e.statut === 'En retard'
                                  ? 'bg-red-500/10 text-red-500'
                                  : 'bg-neutral-500/10 text-neutral-400'
                                }`}
                            >
                              {e.statut === 'Payé' ? t('status_paye') : e.statut === 'En retard' ? t('status_en_retard') : t('status_en_attente')}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowDetailModal(false)}
                className="px-4 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 text-xs font-semibold cursor-pointer"
              >
                {t('close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL : MODIFIER UN ÉTUDIANT */}
      {/* ========================================================= */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-xl rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                <Edit2 className="w-4 h-4" />
                {t('modal_edit_student_title')}
              </h3>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="p-1 rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 pt-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {t('label_last_name')}
                  </label>
                  <input
                    type="text"
                    required
                    value={editFormData.nom}
                    onChange={(e) => setEditFormData({ ...editFormData, nom: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {t('label_first_name')}
                  </label>
                  <input
                    type="text"
                    required
                    value={editFormData.prenom}
                    onChange={(e) => setEditFormData({ ...editFormData, prenom: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={editFormData.email}
                    onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {t('label_phone')}
                  </label>
                  <input
                    type="tel"
                    value={editFormData.telephone}
                    onChange={(e) => setEditFormData({ ...editFormData, telephone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {t('col_formation')}
                  </label>
                  <select
                    value={editFormData.formation_id}
                    onChange={(e) => handleEditFormationChange(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white focus:outline-none"
                  >
                    <option value="">{t('keep_old_formation')}</option>
                    {availableFormations.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.nom}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {t('col_level')}
                  </label>
                  <select
                    value={editFormData.niveau_id}
                    onChange={(e) => setEditFormData({ ...editFormData, niveau_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white focus:outline-none"
                  >
                    <option value="">{t('select_level_ph')}</option>
                    {editNiveauxList.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.nom}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {t('label_school_year')}
                  </label>
                  <input
                    type="text"
                    value={editFormData.annee_scolaire}
                    onChange={(e) => setEditFormData({ ...editFormData, annee_scolaire: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-neutral-100 dark:border-neutral-900">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900 cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 font-semibold cursor-pointer disabled:opacity-50"
                >
                  {submitting ? t('saving') : t('update_btn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
