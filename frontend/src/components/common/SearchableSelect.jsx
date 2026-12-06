import React, { useState, useRef, useEffect, useMemo } from 'react'
import { ChevronDown, Search, X, Check } from 'lucide-react'

/**
 * Sélecteur générique avec recherche intégrée (auto-select)
 * et tri automatique par date de création décroissante (les plus récents en premier).
 */
export default function SearchableSelect({
  items = [],
  value = '',
  onChange,
  getLabel = (item) => item?.nom || '',
  getSubLabel = () => '',
  placeholder = 'Rechercher ou sélectionner...',
  disabled = false,
  required = false,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const containerRef = useRef(null)

  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) => {
      const dateA = a.created_at ? new Date(a.created_at).getTime() : 0
      const dateB = b.created_at ? new Date(b.created_at).getTime() : 0
      if (dateB !== dateA) return dateB - dateA
      return (Number(b.id) || 0) - (Number(a.id) || 0)
    })
  }, [items])

  const selectedItem = useMemo(
    () => sortedItems.find((item) => String(item.id) === String(value)) || null,
    [sortedItems, value]
  )

  useEffect(() => {
    if (selectedItem && !isOpen) {
      setQuery(getLabel(selectedItem))
    } else if (!value && !isOpen) {
      setQuery('')
    }
  }, [selectedItem, value, isOpen])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
        if (selectedItem) {
          setQuery(getLabel(selectedItem))
        } else {
          setQuery('')
        }
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [selectedItem])

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q || (selectedItem && query === getLabel(selectedItem))) {
      return sortedItems
    }
    return sortedItems.filter((item) => {
      const label = (getLabel(item) || '').toLowerCase()
      const sub = (getSubLabel(item) || '').toLowerCase()
      return label.includes(q) || sub.includes(q)
    })
  }, [sortedItems, query, selectedItem])

  const handleSelect = (item) => {
    onChange(String(item.id))
    setQuery(getLabel(item))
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
          disabled={disabled}
          value={query}
          required={required && !value}
          placeholder={placeholder}
          onFocus={() => {
            if (disabled) return
            setIsOpen(true)
            if (selectedItem && query === getLabel(selectedItem)) {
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
          className="w-full pl-9 pr-14 py-2.5 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-400 dark:focus:ring-neutral-600 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        />
        {!disabled && (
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
                if (!isOpen && selectedItem && query === getLabel(selectedItem)) {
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
        )}
      </div>

      {isOpen && !disabled && (
        <div className="absolute z-50 mt-1.5 w-full max-h-56 overflow-y-auto rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141416] shadow-xl py-1 animate-in fade-in duration-100">
          {filteredItems.length === 0 ? (
            <div className="px-3.5 py-3 text-xs text-neutral-500 text-center">
              Aucun résultat pour « {query} »
            </div>
          ) : (
            filteredItems.map((item) => {
              const isSelected = String(item.id) === String(value)
              const sub = getSubLabel(item)
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item)}
                  className={`w-full text-left px-3.5 py-2.5 text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                    isSelected
                      ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white font-semibold'
                      : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-neutral-900 dark:text-white truncate">
                      {getLabel(item)}
                    </div>
                    {sub && (
                      <div className="text-[11px] text-neutral-500 truncate">{sub}</div>
                    )}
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
