import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { useLanguage } from '../../context/LanguageContext'
import { useToast } from '../../context/ToastContext'
import {
  ShieldCheck,
  Search,
  Plus,
  KeyRound,
  Lock,
  Unlock,
  Mail,
  Copy,
  CheckCircle2,
  X,
  UserCheck,
  UserX,
  GraduationCap,
  Shield,
  Phone,
} from 'lucide-react'

export default function AccountsManagement() {
  const { t } = useLanguage()
  const { toast } = useToast()

  const [accounts, setAccounts] = useState([])
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [selectedUser, setSelectedUser] = useState(null)
  const [newPassword, setNewPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    email: '',
    telephone: '',
    role: 'administrateur',
    password: '',
    is_active: true,
  })

  const token = localStorage.getItem('zen_token')
  const authHeader = { headers: { Authorization: `Bearer ${token}` } }

  const fetchAccounts = async (page = 1) => {
    setLoading(true)
    try {
      const res = await axios.get('/api/admin/accounts', {
        ...authHeader,
        params: {
          page,
          search: search || undefined,
          role: roleFilter || undefined,
          is_active: statusFilter !== '' ? statusFilter : undefined,
        },
      })
      const data = res.data.data
      setAccounts(data.data || [])
      setPagination({
        current_page: data.current_page || 1,
        last_page: data.last_page || 1,
        total: data.total || 0,
      })
    } catch (err) {
      console.error('Erreur chargement comptes:', err)
      toast({
        title: 'Erreur',
        description: 'Impossible de charger la liste des comptes.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAccounts(1)
  }, [search, roleFilter, statusFilter])

  const handleToggleStatus = async (user) => {
    try {
      const res = await axios.patch(
        `/api/admin/accounts/${user.id}/toggle-status`,
        {},
        authHeader
      )
      toast({
        title: 'Statut mis à jour',
        description: res.data.message || `Le compte a été ${user.is_active ? 'désactivé' : 'activé'}.`,
      })
      fetchAccounts(pagination.current_page)
    } catch (err) {
      toast({
        title: 'Action refusée',
        description: err.response?.data?.message || 'Impossible de modifier ce compte.',
        variant: 'destructive',
      })
    }
  }

  const handleResendActivation = async (user) => {
    try {
      const res = await axios.post(
        `/api/admin/accounts/${user.id}/resend-activation`,
        {},
        authHeader
      )
      const activationUrl = res.data.data?.activation_url
      if (activationUrl && navigator.clipboard) {
        await navigator.clipboard.writeText(activationUrl)
      }
      toast({
        title: 'Lien d\'activation généré',
        description: `Le lien d'activation a été copié dans votre presse-papier pour ${user.nom_complet}.`,
      })
    } catch (err) {
      toast({
        title: 'Erreur',
        description: 'Impossible de générer le lien d\'activation.',
        variant: 'destructive',
      })
    }
  }

  const openPasswordModal = (user) => {
    setSelectedUser(user)
    setNewPassword('')
    setShowPasswordModal(true)
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    if (!newPassword || newPassword.length < 8) {
      toast({
        title: 'Mot de passe trop court',
        description: 'Le mot de passe doit comporter au moins 8 caractères.',
        variant: 'destructive',
      })
      return
    }

    setSubmitting(true)
    try {
      const res = await axios.post(
        `/api/admin/accounts/${selectedUser.id}/reset-password`,
        { new_password: newPassword },
        authHeader
      )
      setShowPasswordModal(false)
      toast({
        title: 'Mot de passe réinitialisé',
        description: res.data.message || 'Le mot de passe a été mis à jour.',
      })
    } catch (err) {
      toast({
        title: 'Erreur',
        description: err.response?.data?.message || 'Échec de la réinitialisation.',
        variant: 'destructive',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleCreateAccount = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await axios.post('/api/admin/accounts', formData, authHeader)
      setShowCreateModal(false)
      setFormData({
        nom: '',
        prenom: '',
        email: '',
        telephone: '',
        role: 'administrateur',
        password: '',
        is_active: true,
      })
      toast({
        title: 'Compte créé',
        description: 'Le nouvel utilisateur a été enregistré avec succès.',
      })
      fetchAccounts(1)
    } catch (err) {
      toast({
        title: 'Erreur lors de la création',
        description: err.response?.data?.message || 'Vérifiez les champs saisis.',
        variant: 'destructive',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-white flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
              <ShieldCheck className="w-5 h-5 text-neutral-700 dark:text-neutral-300" />
            </div>
            Gestion des Comptes
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Administration des comptes d'accès, permissions, statuts d'activité et sécurité.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs sm:text-sm font-semibold hover:opacity-90 transition cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Nouveau compte</span>
        </button>
      </div>

      {/* Barre de recherche et filtres */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom, email ou matricule..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121214] text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-400"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121214] text-neutral-700 dark:text-neutral-300 focus:outline-none"
          >
            <option value="">Tous les rôles</option>
            <option value="administrateur">Administrateurs</option>
            <option value="etudiant">Étudiants</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121214] text-neutral-700 dark:text-neutral-300 focus:outline-none"
          >
            <option value="">Tous les statuts</option>
            <option value="true">Actifs</option>
            <option value="false">Inactifs / Bloqués</option>
          </select>
        </div>
      </div>

      {/* Tableau des comptes */}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121214] overflow-hidden shadow-2xs">
        {loading ? (
          <div className="p-12 text-center text-sm text-neutral-500">
            Chargement des comptes utilisateurs...
          </div>
        ) : accounts.length === 0 ? (
          <div className="p-12 text-center text-sm text-neutral-500">
            Aucun compte ne correspond à votre recherche.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/40 text-neutral-500 dark:text-neutral-400 font-medium">
                  <th className="py-3 px-4">Utilisateur</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Rôle</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 px-4">Date d'inscription</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/60">
                {accounts.map((acc) => {
                  const initials = (acc.prenom?.[0] || 'U') + (acc.nom?.[0] || '')
                  const isAdmin = acc.role === 'administrateur'

                  return (
                    <tr
                      key={acc.id}
                      className="hover:bg-neutral-50/80 dark:hover:bg-neutral-900/30 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-neutral-200 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-xs font-bold flex items-center justify-center shrink-0">
                            {initials.toUpperCase()}
                          </div>
                          <div>
                            <div className="font-semibold text-neutral-900 dark:text-white">
                              {acc.nom_complet || `${acc.prenom} ${acc.nom}`}
                            </div>
                            <div className="text-[11px] text-neutral-500 font-mono">
                              {acc.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-neutral-600 dark:text-neutral-400">
                        {acc.telephone || '-'}
                      </td>

                      <td className="py-3 px-4">
                        {isAdmin ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/50">
                            <Shield className="w-3 h-3" />
                            Administrateur
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/50">
                            <GraduationCap className="w-3.5 h-3.5" />
                            Étudiant
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        {acc.is_active ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Actif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-500">
                            <span className="w-1.5 h-1.5 rounded-full bg-neutral-400" />
                            Inactif
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-neutral-500 text-xs">
                        {acc.created_at ? new Date(acc.created_at).toLocaleDateString('fr-FR') : '-'}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(acc)}
                            title={acc.is_active ? 'Désactiver le compte' : 'Activer le compte'}
                            className={`p-1.5 rounded-lg border transition cursor-pointer ${
                              acc.is_active
                                ? 'border-neutral-200 dark:border-neutral-800 text-neutral-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30'
                                : 'border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                            }`}
                          >
                            {acc.is_active ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleResendActivation(acc)}
                            title="Régénérer et copier le lien d'activation"
                            className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                          >
                            <Mail className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => openPasswordModal(acc)}
                            title="Modifier le mot de passe"
                            className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                        </div>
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
                onClick={() => fetchAccounts(pagination.current_page - 1)}
                className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 disabled:opacity-40 cursor-pointer"
              >
                Précédent
              </button>
              <button
                type="button"
                disabled={pagination.current_page >= pagination.last_page}
                onClick={() => fetchAccounts(pagination.current_page + 1)}
                className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 disabled:opacity-40 cursor-pointer"
              >
                Suivant
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Réinitialisation mot de passe */}
      {showPasswordModal && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-white dark:bg-[#121214] border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <h3 className="font-bold text-sm text-neutral-900 dark:text-white flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-neutral-500" />
                Changer le mot de passe
              </h3>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleResetPassword} className="space-y-4 text-xs">
              <div>
                <p className="text-neutral-500 mb-1">Utilisateur :</p>
                <p className="font-semibold text-neutral-900 dark:text-white text-sm">
                  {selectedUser.nom_complet}
                </p>
                <p className="text-neutral-400">{selectedUser.email}</p>
              </div>

              <div>
                <label className="block text-neutral-600 dark:text-neutral-400 mb-1">
                  Nouveau mot de passe (min. 8 caractères) :
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1a1a1e] text-neutral-900 dark:text-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setShowPasswordModal(false)}
                  className="px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-medium hover:opacity-90 transition cursor-pointer"
                >
                  {submitting ? 'Enregistrement...' : 'Mettre à jour'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Création nouveau compte */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="relative w-full max-w-lg bg-white dark:bg-[#121214] border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <h3 className="font-bold text-sm text-neutral-900 dark:text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-500" />
                Créer un nouveau compte
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAccount} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 mb-1">Prénom :</label>
                  <input
                    type="text"
                    required
                    value={formData.prenom}
                    onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1a1a1e] text-neutral-900 dark:text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1">Nom :</label>
                  <input
                    type="text"
                    required
                    value={formData.nom}
                    onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1a1a1e] text-neutral-900 dark:text-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">Adresse e-mail :</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="nom@exemple.com"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1a1a1e] text-neutral-900 dark:text-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 mb-1">Téléphone :</label>
                  <input
                    type="text"
                    value={formData.telephone}
                    onChange={(e) => setFormData({ ...formData, telephone: e.target.value })}
                    placeholder="+212 6..."
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1a1a1e] text-neutral-900 dark:text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1">Rôle :</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1a1a1e] text-neutral-900 dark:text-white focus:outline-none"
                  >
                    <option value="administrateur">Administrateur</option>
                    <option value="etudiant">Étudiant</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">Mot de passe temporaire :</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1a1a1e] text-neutral-900 dark:text-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-medium hover:opacity-90 transition cursor-pointer"
                >
                  {submitting ? 'Création...' : 'Créer le compte'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

