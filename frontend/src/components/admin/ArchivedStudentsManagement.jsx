import React, { useState, useEffect } from 'react'
import api from '../../services/api'
import { useLanguage } from '../../context/LanguageContext'
import { useToast } from '../../context/ToastContext'
import {
  Archive,
  ArchiveRestore,
  Search,
  Eye,
  X,
  GraduationCap,
} from 'lucide-react'

export default function ArchivedStudentsManagement() {
  const { t } = useLanguage()
  const { toast } = useToast()

  const [students, setStudents] = useState([])
  const [formations, setFormations] = useState([])
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState('')
  const [formationFilter, setFormationFilter] = useState('')
  const [selectedStudent, setSelectedStudent] = useState(null)

  const fetchFormations = async () => {
    try {
      const res = await api.get('/admin/formations')
      if (res.data?.status === 'success') {
        setFormations(res.data.data || [])
      }
    } catch (err) {
      console.error('Erreur chargement formations:', err)
    }
  }

  const fetchArchivedStudents = async (page = 1) => {
    setLoading(true)
    try {
      const params = {
        page,
        per_page: 10,
        statut: 'archive',
        search: search || undefined,
        formation_id: formationFilter || undefined,
      }
      const res = await api.get('/admin/students', { params })
      const data = res.data?.data
      setStudents(data?.data || [])
      setPagination({
        current_page: data?.current_page || 1,
        last_page: data?.last_page || 1,
        total: data?.total || 0,
      })
    } catch (err) {
      console.error('Erreur chargement étudiants archivés:', err)
      toast.error(t('err_load_archived'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFormations()
  }, [])

  useEffect(() => {
    fetchArchivedStudents(1)
  }, [search, formationFilter])

  const handleRestore = async (student) => {
    if (!window.confirm(`Voulez-vous réactiver l'étudiant ${student.nom_complet} ? Il sera remis dans la liste des étudiants actifs.`)) {
      return
    }
    try {
      const res = await api.patch(`/admin/students/${student.id}/toggle-status`)
      if (res.data?.status === 'success') {
        toast.success(res.data.message || t('msg_student_restored'))
        fetchArchivedStudents(pagination.current_page)
      }
    } catch (err) {
      toast.error(err.response?.data?.message || t('err_restore_student'))
    }
  }

  const formatMoney = (val) =>
    new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD', maximumFractionDigits: 2 }).format(val || 0)

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-neutral-900 dark:text-white flex items-center gap-2">
            <Archive className="w-5 h-5 text-amber-500" />
            <span>{t('archives_title')}</span>
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            {t('archives_sub')} ({pagination.total})
          </p>
        </div>
      </div>

      {/* Barre de recherche et filtre */}
      <div className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('search_reminders_ph')}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-xs text-neutral-900 dark:text-white focus:outline-none"
          />
        </div>

        <select
          value={formationFilter}
          onChange={(e) => setFormationFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111111] text-xs text-neutral-700 dark:text-neutral-300 focus:outline-none cursor-pointer"
        >
          <option value="">{t('all_formations')}</option>
          {formations.map((f) => (
            <option key={f.id} value={f.id}>
              {f.nom}
            </option>
          ))}
        </select>
      </div>

      {/* Tableau des étudiants archivés */}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0f0f0f] overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800/80 bg-neutral-50/50 dark:bg-neutral-900/50 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                <th className="py-3 px-4">{t('col_matricule')}</th>
                <th className="py-3 px-4">{t('col_student')}</th>
                <th className="py-3 px-4">{t('col_program_level')}</th>
                <th className="py-3 px-4">{t('total_fees')}</th>
                <th className="py-3 px-4">{t('total_collected')}</th>
                <th className="py-3 px-4 text-center">{t('col_status')}</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-900">
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-12 text-neutral-500">
                    {t('loading_archives')}
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-12 text-neutral-500">
                    {t('no_archived_student')}
                  </td>
                </tr>
              ) : (
                students.map((st) => (
                  <tr key={st.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-900/40 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-neutral-900 dark:text-white">
                      {st.numero_etudiant}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-neutral-900 dark:text-white">{st.nom_complet}</p>
                      <p className="text-[11px] text-neutral-500">{st.email}</p>
                    </td>
                    <td className="py-3.5 px-4 text-neutral-700 dark:text-neutral-300">
                      <span className="font-medium">{st.formation_nom || st.filiere}</span>
                      <span className="text-neutral-400"> &bull; </span>
                      <span>{st.niveau_nom || st.niveau}</span>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-neutral-900 dark:text-white">
                      {formatMoney(st.total_frais)}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-emerald-600 dark:text-emerald-400">
                      {formatMoney(st.total_paye)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400">
                        {t('status_archived')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedStudent(st)}
                          className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                          title={t('details')}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRestore(st)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 text-[11px] font-semibold transition cursor-pointer"
                          title={t('restore_student')}
                        >
                          <ArchiveRestore className="w-3.5 h-3.5" />
                          <span>{t('restore_student')}</span>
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
              Page {pagination.current_page} sur {pagination.last_page} ({pagination.total} archivé(s))
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.current_page <= 1}
                onClick={() => fetchArchivedStudents(pagination.current_page - 1)}
                className="px-3 py-1 rounded-lg border border-neutral-200 dark:border-neutral-800 disabled:opacity-40 cursor-pointer"
              >
                {t('prev_page')}
              </button>
              <button
                type="button"
                disabled={pagination.current_page >= pagination.last_page}
                onClick={() => fetchArchivedStudents(pagination.current_page + 1)}
                className="px-3 py-1 rounded-lg border border-neutral-200 dark:border-neutral-800 disabled:opacity-40 cursor-pointer"
              >
                {t('next_page')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modale Consultation Profil Archivé */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121214] p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                  {t('modal_archived_profile_title')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="p-1 text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-neutral-100 dark:border-neutral-800">
                <span className="text-neutral-500">{t('label_full_name')}</span>
                <span className="font-bold text-neutral-900 dark:text-white">{selectedStudent.nom_complet}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-neutral-100 dark:border-neutral-800">
                <span className="text-neutral-500">{t('col_matricule')}</span>
                <span className="font-mono font-bold text-neutral-900 dark:text-white">{selectedStudent.numero_etudiant}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-neutral-100 dark:border-neutral-800">
                <span className="text-neutral-500">Email</span>
                <span className="text-neutral-800 dark:text-neutral-200">{selectedStudent.email}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-neutral-100 dark:border-neutral-800">
                <span className="text-neutral-500">{t('program_and_level')}</span>
                <span className="font-medium text-neutral-900 dark:text-white">
                  {selectedStudent.formation_nom || selectedStudent.filiere} - {selectedStudent.niveau_nom || selectedStudent.niveau}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-neutral-100 dark:border-neutral-800">
                <span className="text-neutral-500">{t('label_total_fees')}</span>
                <span className="font-bold text-neutral-900 dark:text-white">{formatMoney(selectedStudent.total_frais)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-neutral-100 dark:border-neutral-800">
                <span className="text-neutral-500">{t('col_paid_amount')}</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">{formatMoney(selectedStudent.total_paye)}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-neutral-500">{t('col_remaining')}</span>
                <span className="font-bold text-amber-600 dark:text-amber-400">{formatMoney(selectedStudent.reste_a_payer)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-xs font-semibold text-neutral-700 dark:text-neutral-300 cursor-pointer"
              >
                {t('close')}
              </button>
              <button
                type="button"
                onClick={() => {
                  const st = selectedStudent
                  setSelectedStudent(null)
                  handleRestore(st)
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition flex items-center gap-1.5 cursor-pointer"
              >
                <ArchiveRestore className="w-3.5 h-3.5" />
                <span>{t('btn_reactivate')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
