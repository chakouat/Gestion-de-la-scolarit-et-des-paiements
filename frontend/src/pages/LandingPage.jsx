import React, { useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import HeaderControls from '../components/HeaderControls'
import { BackgroundPattern } from '../components/ui/BackgroundPattern'
import {
  ArrowUpRight,
  ArrowRight,
  ChevronDown,
  CalendarDays,
  GraduationCap,
  FileCheck2,
  Building2,
  CheckCircle2,
} from 'lucide-react'
import appLogo from '../assets/logo.png'

export default function LandingPage({ onGoToLogin }) {
  const { t } = useLanguage()
  const [openFaqIndex, setOpenFaqIndex] = useState(null)

  const features = [
    {
      icon: CalendarDays,
      title: t('lp_feat1_title'),
      description: t('lp_feat1_desc'),
    },
    {
      icon: FileCheck2,
      title: t('lp_feat2_title'),
      description: t('lp_feat2_desc'),
    },
    {
      icon: GraduationCap,
      title: t('lp_feat3_title'),
      description: t('lp_feat3_desc'),
    },
  ]

  const spaces = [
    {
      icon: Building2,
      badge: t('lp_sp1_badge'),
      title: t('lp_sp1_title'),
      description: t('lp_sp1_desc'),
      points: [t('lp_sp1_p1'), t('lp_sp1_p2'), t('lp_sp1_p3'), t('lp_sp1_p4')],
    },
    {
      icon: GraduationCap,
      badge: t('lp_sp2_badge'),
      title: t('lp_sp2_title'),
      description: t('lp_sp2_desc'),
      points: [t('lp_sp2_p1'), t('lp_sp2_p2'), t('lp_sp2_p3'), t('lp_sp2_p4')],
    },
  ]

  const steps = [
    {
      num: '01',
      title: t('lp_step1_title'),
      description: t('lp_step1_desc'),
    },
    {
      num: '02',
      title: t('lp_step2_title'),
      description: t('lp_step2_desc'),
    },
    {
      num: '03',
      title: t('lp_step3_title'),
      description: t('lp_step3_desc'),
    },
  ]

  const faqs = [
    { q: t('lp_faq1_q'), a: t('lp_faq1_a') },
    { q: t('lp_faq2_q'), a: t('lp_faq2_a') },
    { q: t('lp_faq3_q'), a: t('lp_faq3_a') },
    { q: t('lp_faq4_q'), a: t('lp_faq4_a') },
    { q: t('lp_faq5_q'), a: t('lp_faq5_a') },
    { q: t('lp_faq6_q'), a: t('lp_faq6_a') },
  ]

  const scrollToSection = (id) => {
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <div className="min-h-screen bg-white text-neutral-900 dark:bg-[#09090b] dark:text-neutral-100 relative transition-colors duration-200 antialiased">
      {/* Zone Hero + Navbar avec le BackgroundPattern positionné en haut */}
      <div className="relative overflow-hidden">
        <BackgroundPattern variant="top" />

        {/* Navbar flottante centrée et toujours visible au défilement */}
        <header className="fixed top-4 left-0 right-0 z-50 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80 bg-white/85 dark:bg-[#121214]/85 backdrop-blur-md px-6 sm:px-8 py-3.5 flex items-center justify-between shadow-sm">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <img src={appLogo} alt="Nexoria" className="h-8 w-8 object-contain" />
              <span className="font-bold text-[15px] tracking-tight text-neutral-900 dark:text-white">
                {t('app_name')}
              </span>
            </button>

            <nav className="hidden md:flex items-center gap-7 text-[13px] font-medium text-neutral-600 dark:text-neutral-400">
              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="hover:text-neutral-950 dark:hover:text-white transition cursor-pointer"
              >
                {t('lp_nav_features')}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('spaces')}
                className="hover:text-neutral-950 dark:hover:text-white transition cursor-pointer"
              >
                {t('lp_nav_spaces')}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('how-it-works')}
                className="hover:text-neutral-950 dark:hover:text-white transition cursor-pointer"
              >
                {t('lp_nav_how')}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('faq')}
                className="hover:text-neutral-950 dark:hover:text-white transition cursor-pointer"
              >
                {t('lp_nav_faq')}
              </button>
            </nav>

            <div className="flex items-center gap-3.5">
              <HeaderControls />
              <button
                type="button"
                onClick={onGoToLogin}
                className="px-5 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 text-xs font-semibold hover:opacity-90 transition cursor-pointer"
              >
                {t('lp_login')}
              </button>
            </div>
          </div>
        </header>

        {/* Section Hero */}
        <section className="relative z-10 flex flex-col items-center justify-center px-6 pt-36 pb-24 sm:pt-44 sm:pb-32 text-center">
          <div className="max-w-3xl mx-auto">
            <button
              type="button"
              onClick={onGoToLogin}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 dark:border-neutral-800 bg-neutral-100/80 dark:bg-neutral-900/80 px-3.5 py-1 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 transition cursor-pointer"
            >
              <span>{t('lp_badge')}</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-amber-500" />
            </button>

            <h1 className="mx-auto mt-6 max-w-2xl font-bold text-4xl tracking-tight sm:text-5xl md:text-6xl/[1.12] text-neutral-950 dark:text-white">
              {t('lp_hero_title')}
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-neutral-600 dark:text-neutral-400 text-base sm:text-lg leading-relaxed">
              {t('lp_hero_sub')}
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={onGoToLogin}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 text-sm font-semibold hover:opacity-90 transition cursor-pointer shadow-sm"
              >
                <span>{t('lp_cta_primary')}</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('spaces')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-neutral-300 dark:border-neutral-800 bg-white/60 dark:bg-neutral-900/50 text-neutral-800 dark:text-neutral-200 text-sm font-medium hover:bg-neutral-100 dark:hover:bg-neutral-900 transition cursor-pointer"
              >
                <span>{t('lp_cta_secondary')}</span>
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Section Fonctionnalités */}
      <section id="features" className="relative z-10 px-6 py-20 border-t border-neutral-200/60 dark:border-neutral-800/60">
        <div className="max-w-5xl mx-auto">
          <div className="text-center space-y-2 mb-12">
            <span className="text-[11px] font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">
              {t('lp_feat_eyebrow')}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-white">
              {t('lp_feat_title')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {features.map((feat, idx) => {
              const Icon = feat.icon
              return (
                <div
                  key={idx}
                  className="p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white/80 dark:bg-[#111113]/80 backdrop-blur-xs space-y-3 hover:border-neutral-300 dark:hover:border-neutral-700 transition"
                >
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-sm text-neutral-900 dark:text-white">
                    {feat.title}
                  </h3>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {feat.description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Section Deux Espaces (Établissement & Étudiant) */}
      <section id="spaces" className="relative z-10 px-6 py-20 border-t border-neutral-200/60 dark:border-neutral-800/60">
        <div className="max-w-5xl mx-auto">
          <div className="text-center space-y-2 mb-12">
            <span className="text-[11px] font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">
              {t('lp_spaces_eyebrow')}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-white">
              {t('lp_spaces_title')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {spaces.map((sp, idx) => {
              const Icon = sp.icon
              return (
                <div
                  key={idx}
                  className="p-6 sm:p-7 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white/80 dark:bg-[#111113]/80 flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                        {sp.badge}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                        {sp.title}
                      </h3>
                      <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                        {sp.description}
                      </p>
                    </div>

                    <ul className="space-y-2 pt-1">
                      {sp.points.map((pt, pIdx) => (
                        <li key={pIdx} className="flex items-start gap-2 text-xs text-neutral-700 dark:text-neutral-300">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={onGoToLogin}
                    className="w-full py-2.5 px-4 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-900 text-xs font-semibold text-neutral-900 dark:text-white transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>{t('lp_sp_btn')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Section Comment ça marche */}
      <section id="how-it-works" className="relative z-10 px-6 py-20 border-t border-neutral-200/60 dark:border-neutral-800/60">
        <div className="max-w-4xl mx-auto">
          <div className="text-center space-y-2 mb-14">
            <span className="text-[11px] font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">
              {t('lp_how_eyebrow')}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-white">
              {t('lp_how_title')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map((step, idx) => (
              <div
                key={idx}
                className="p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white/70 dark:bg-[#111113]/70 space-y-2.5"
              >
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  {t('lp_step_label')} {step.num}
                </span>
                <h3 className="font-bold text-sm text-neutral-900 dark:text-white">
                  {step.title}
                </h3>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section FAQ */}
      <section id="faq" className="relative z-10 px-6 py-20 border-t border-neutral-200/60 dark:border-neutral-800/60">
        <div className="max-w-3xl mx-auto">
          <div className="text-center space-y-2 mb-12">
            <span className="text-[11px] font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">
              {t('lp_faq_eyebrow')}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-white">
              {t('lp_faq_title')}
            </h2>
          </div>

          <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border-y border-neutral-200 dark:border-neutral-800">
            {faqs.map((item, idx) => {
              const isOpen = openFaqIndex === idx
              return (
                <div key={idx}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full py-4 flex items-center justify-between gap-4 text-left text-xs sm:text-sm font-medium text-neutral-900 dark:text-neutral-100 hover:text-amber-600 dark:hover:text-amber-400 transition cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-neutral-400 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="pb-4 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed animate-in fade-in duration-150">
                      {item.a}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* CTA Final avec BackgroundPattern en bas */}
      <section className="relative overflow-hidden px-6 py-24 border-t border-neutral-200/60 dark:border-neutral-800/60 text-center">
        <BackgroundPattern variant="bottom" />
        <div className="relative z-10 max-w-2xl mx-auto space-y-5">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-white">
            {t('lp_cta2_title')}
          </h2>
          <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400">
            {t('lp_cta2_sub')}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onGoToLogin}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 text-xs sm:text-sm font-semibold hover:opacity-90 transition cursor-pointer shadow-sm"
            >
              <span>{t('lp_cta2_btn')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-neutral-200 dark:border-neutral-800/80 px-6 py-8">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <div className="flex items-center gap-2">
            <img src={appLogo} alt="Nexoria" className="h-5 w-5 object-contain" />
            <span className="font-semibold text-neutral-800 dark:text-neutral-200">
              {t('app_name')}
            </span>
            <span>&bull; &copy; {new Date().getFullYear()} {t('lp_rights')}</span>
          </div>

          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:text-neutral-900 dark:hover:text-white transition cursor-pointer"
            >
              {t('lp_nav_features')}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('spaces')}
              className="hover:text-neutral-900 dark:hover:text-white transition cursor-pointer"
            >
              {t('lp_nav_spaces')}
            </button>
            <button
              type="button"
              onClick={onGoToLogin}
              className="hover:text-neutral-900 dark:hover:text-white transition cursor-pointer font-medium"
            >
              {t('lp_login')}
            </button>
          </div>
        </div>
      </footer>
    </div>
  )
}
