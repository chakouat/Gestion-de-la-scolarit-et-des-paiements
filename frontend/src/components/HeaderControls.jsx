import React, { useState, useRef, useEffect } from 'react'
import { useTheme } from '../context/ThemeContext'
import { useLanguage } from '../context/LanguageContext'
import { Sun, Moon, Globe } from 'lucide-react'

export default function HeaderControls() {
  const { isDark, toggleTheme } = useTheme()
  const { language, setLanguage } = useLanguage()
  const [langMenuOpen, setLangMenuOpen] = useState(false)
  const menuRef = useRef(null)

  // Options exactes affichées selon la maquette : FR, EN, عر
  const languages = [
    { code: 'fr', label: 'FR' },
    { code: 'en', label: 'EN' },
    { code: 'ar', label: 'عر' },
  ]

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setLangMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="flex items-center gap-1.5">
      {/* Sélecteur de langue */}
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setLangMenuOpen(!langMenuOpen)}
          className="p-1 rounded-lg text-neutral-700 hover:text-black dark:text-neutral-400 dark:hover:text-white transition-colors cursor-pointer"
          title="Changer de langue"
          aria-label="Changer de langue"
        >
          <Globe className="w-4 h-4" />
        </button>

        {langMenuOpen && (
          <div className="absolute right-0 mt-2 w-24 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0e] shadow-lg py-1.5 px-1 z-50 animate-in fade-in zoom-in-95 duration-100">
            <div className="flex flex-col">
              {languages.map((lang) => {
                const isSelected = language === lang.code
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      setLanguage(lang.code)
                      setLangMenuOpen(false)
                    }}
                    className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                      isSelected
                        ? 'text-neutral-400 dark:text-neutral-500 font-semibold'
                        : 'text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900'
                    }`}
                  >
                    {lang.label}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bouton Dark / Light mode */}
      <button
        type="button"
        onClick={toggleTheme}
        className="p-1 rounded-lg text-neutral-700 hover:text-black dark:text-neutral-400 dark:hover:text-white transition-colors cursor-pointer"
        title={isDark ? 'Mode clair' : 'Mode sombre'}
        aria-label="Basculer le thème"
      >
        {isDark ? (
          <Sun className="w-4 h-4" />
        ) : (
          <Moon className="w-4 h-4" />
        )}
      </button>
    </div>
  )
}
