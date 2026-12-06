import React, { useState, useRef, useEffect, useMemo } from 'react'
import { ChevronDown, Search, X, Check } from 'lucide-react'

/**
 * Sélecteur d'étudiant avec recherche intégrée (autocomplete)
 * et tri automatique par date de création décroissante (les plus récents en premier).
 */
export default function StudentAutocomplete({
  students = [],
  value = '',
  onChange,
  placeholder = 'Rechercher ou sélectionner un étudiant...',
  required = false,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const containerRef = useRef(null)

  // Tri par date de création décroissante (les nouveaux créés en premier)
  const sortedStudents = useMemo(() => {
    return [...students].sort((a, b) => {
      const dateA = a.created_at ? new Date(a.created_at).getTime() : 0
      const dateB = b.created_at ? new Date(b.created_at).getTime() : 0
      if (dateB !== dateA) return dateB - dateA
      return (Number(b.id) || 0) - (Number(a.id) || 0)
    })
  }, [students])

  const formatStudentLabel = (stu) => {
    if (!stu) return ''
    const nom = (stu.nom || stu.user?.nom || '').toUpperCase()
    const prenom = stu.prenom || stu.user?.prenom || ''
    const nomComplet = (stu.nom_complet || `${nom} ${prenom}`).trim() || 'Étudiant'
    const matricule = stu.numero_etudiant || ''
    const formation = stu.formation_nom || stu.filiere || ''
    const niveau = stu.niveau_nom || stu.niveau || ''
    const cursus = formation || niveau ? ` (${[formation, niveau].filter(Boolean).join(' - ')})` : ''
    return `${nomComplet} • Matricule: ${matricule}${cursus}`
  }

  const selectedStudent = useMemo(
    () => sortedStudents.find((s) => String(s.id) === String(value)) || null,
    [sortedStudents, value]
  )

  // Synchroniser le texte affiché lorsque la valeur change depuis l'extérieur
  useEffect(() => {
    if (selectedStudent && !isOpen) {
      setQuery(formatStudentLabel(selectedStudent))
    } else if (!value && !isOpen) {
      setQuery('')
    }
  }, [selectedStudent, value, isOpen])

  // Fermer au clic extérieur
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
        if (selectedStudent) {
          setQuery(formatStudentLabel(selectedStudent))
        } else {
          setQuery('')
        }
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [selectedStudent])

  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q || (selectedStudent && query === formatStudentLabel(selectedStudent))) {
      return sortedStudents
    }
    return sortedStudents.filter((stu) => {
      const nom = (stu.nom || stu.user?.nom || '').toLowerCase()
      const prenom = (stu.prenom || stu.user?.prenom || '').toLowerCase()
      const nomComplet = (stu.nom_complet || `${nom} ${prenom}`).toLowerCase()
      const matricule = (stu.numero_etudiant || '').toLowerCase()
      const email = (stu.email || stu.user?.email || '').toLowerCase()
      const formation = (stu.formation_nom || stu.filiere || '').toLowerCase()
      const niveau = (stu.niveau_nom || stu.niveau || '').toLowerCase()
      return (
        nomComplet.includes(q) ||
        matricule.includes(q) ||
        email.includes(q) ||
        formation.includes(q) ||
        niveau.includes(q)
      )
    })
  }, [sortedStudents, query, selectedStudent])

  const handleSelect = (stu) => {
    onChange(String(stu.id))
    setQuery(formatStudentLabel(stu))
    setIsOpen(false)
  }

  const handleClear = (e) => {
    e.stopPropagation()
    setQuery('')
    onChange('')
    setIsOpen(true)
  }

  return (
    <div className="relative" ref={containerRef}>
      <div className="relative flex items-center">
        <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3.5 pointer-events-none" />
        <input
          type="text"
          value={query}
          required={required && !value}
          placeholder={placeholder}
          onFocus={() => {
            setIsOpen(true)
            if (selectedStudent && query === formatStudentLabel(selectedStudent)) {
              setQuery('')
            }
          }}
          onChange={(e) => {
            setQuery(e.target.value)
            setIsOpen(true)
            if (!e.target.value && value) {
              onChange('')
            }
          }}
          className="w-full pl-9 pr-14 py-2.5 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-400 dark:focus:ring-neutral-600 font-medium"
        />
        <div className="absolute right-2 flex items-center gap-1">
          {(query || value) && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
              title="Effacer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (!isOpen && selectedStudent && query === formatStudentLabel(selectedStudent)) {
                setQuery('')
              }
              setIsOpen(!isOpen)
            }}
            className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
            title="Ouvrir la liste"
          >
            <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="absolute z-50 mt-1.5 w-full max-h-60 overflow-y-auto rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141416] shadow-xl py-1 animate-in fade-in duration-100">
          {filteredStudents.length === 0 ? (
            <div className="px-3.5 py-3 text-xs text-neutral-500 text-center">
              Aucun étudiant trouvé pour « {query} »
            </div>
          ) : (
            filteredStudents.map((stu) => {
              const isSelected = String(stu.id) === String(value)
              const nom = (stu.nom || stu.user?.nom || '').toUpperCase()
              const prenom = stu.prenom || stu.user?.prenom || ''
              const nomComplet = (stu.nom_complet || `${nom} ${prenom}`).trim() || 'Étudiant'
              const formation = stu.formation_nom || stu.filiere || ''
              const niveau = stu.niveau_nom || stu.niveau || ''

              return (
                <button
                  key={stu.id}
                  type="button"
                  onClick={() => handleSelect(stu)}
                  className={`w-full text-left px-3.5 py-2.5 text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                    isSelected
                      ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white font-semibold'
                      : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-neutral-900 dark:text-white truncate">
                      {nomComplet}
                    </div>
                    <div className="text-[11px] text-neutral-500 truncate">
                      Matricule : <span className="font-mono">{stu.numero_etudiant}</span>
                      {(formation || niveau) && (
                        <span> &bull; {[formation, niveau].filter(Boolean).join(' - ')}</span>
                      )}
                    </div>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-emerald-500 shrink-0" />}
                </button>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
