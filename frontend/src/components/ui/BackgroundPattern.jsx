import React from 'react'

export function BackgroundPattern() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
      {/* Subtle warm radial glow at the top */}
      <div
        className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[520px] rounded-full opacity-35 dark:opacity-25 blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(217, 119, 6, 0.35) 0%, rgba(217, 119, 6, 0.08) 45%, transparent 75%)',
        }}
      />

      {/* Subtle dot pattern */}
      <div
        className="absolute inset-0 opacity-[0.35] dark:opacity-[0.18]"
        style={{
          backgroundImage: 'radial-gradient(circle, currentColor 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage: 'radial-gradient(ellipse 80% 60% at 50% 25%, #000 30%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 80% 60% at 50% 25%, #000 30%, transparent 100%)',
        }}
      />
    </div>
  )
}
