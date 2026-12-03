import React, { createContext, useContext, useState, useCallback } from 'react'
import { CheckCircle2, AlertCircle, X } from 'lucide-react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const addToast = useCallback((message, type = 'success', duration = 3500) => {
    const id = Date.now() + Math.random().toString(36).substring(2, 7)
    setToasts((prev) => [...prev, { id, message, type }])

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, duration)
  }, [])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const toast = useCallback((options, type = 'success') => {
    let message = ''
    let toastType = type
    if (typeof options === 'string') {
      message = options
    } else if (options && typeof options === 'object') {
      message = options.description || options.title || options.message || ''
      if (options.variant === 'destructive' || options.type === 'error') {
        toastType = 'error'
      }
    }
    addToast(message, toastType)
  }, [addToast])

  toast.success = (msg) => addToast(typeof msg === 'object' ? (msg.description || msg.title || msg.message) : msg, 'success')
  toast.error = (msg) => addToast(typeof msg === 'object' ? (msg.description || msg.title || msg.message) : msg, 'error')

  return (
    <ToastContext.Provider value={{ toast, addToast }}>
      {children}

      {/* Toast Notification Container (Bottom Right, matching user screen) */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl transition-all duration-200 animate-in fade-in slide-in-from-bottom-3 ${
              t.type === 'success'
                ? 'bg-[#062416] border border-[#0d4a2d] text-[#34d399]'
                : 'bg-[#2a0b0b] border border-[#521717] text-[#f87171]'
            }`}
          >
            {t.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 shrink-0 text-[#34d399]" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0 text-[#f87171]" />
            )}
            <span className="text-xs font-medium tracking-wide flex-1">
              {t.message}
            </span>
            <button
              type="button"
              onClick={() => removeToast(t.id)}
              className="p-1 -mr-1 rounded-lg hover:bg-black/20 text-current/70 hover:text-current transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider')
  }
  return ctx
}
