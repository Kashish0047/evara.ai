import { motion, AnimatePresence } from 'framer-motion'
import { AlertTriangle, X } from 'lucide-react'

interface ConfirmationModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  type?: 'danger' | 'info'
}

export default function ConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  type = 'info'
}: ConfirmationModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.7)',
              backdropFilter: 'blur(8px)',
              zIndex: 1000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 20
            }}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              onClick={e => e.stopPropagation()}
              className="glass"
              style={{
                width: '100%',
                maxWidth: 400,
                borderRadius: 24,
                padding: 30,
                border: `1px solid ${type === 'danger' ? 'rgba(239, 68, 68, 0.3)' : 'rgba(139, 92, 246, 0.3)'}`,
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              <div style={{
                position: 'absolute',
                top: -50,
                right: -50,
                width: 150,
                height: 150,
                background: type === 'danger' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(139, 92, 246, 0.1)',
                borderRadius: '50%',
                filter: 'blur(40px)',
                zIndex: 0
              }} />

              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                  <div style={{ 
                    width: 48, 
                    height: 48, 
                    borderRadius: 14, 
                    background: type === 'danger' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(139, 92, 246, 0.1)', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    color: type === 'danger' ? '#EF4444' : '#8B5CF6'
                  }}>
                    <AlertTriangle size={24} />
                  </div>
                  <button onClick={onClose} className="btn-ghost" style={{ padding: 8, borderRadius: 12 }}>
                    <X size={20} />
                  </button>
                </div>

                <h3 style={{ 
                  fontFamily: 'Outfit, sans-serif', 
                  fontSize: '1.4rem', 
                  fontWeight: 800, 
                  marginBottom: 10,
                  color: 'var(--text)' 
                }}>
                  {title}
                </h3>
                
                <p style={{ 
                  color: 'var(--text-muted)', 
                  fontSize: '0.95rem', 
                  lineHeight: 1.5,
                  marginBottom: 30 
                }}>
                  {message}
                </p>

                <div style={{ display: 'flex', gap: 12 }}>
                  <button 
                    onClick={onClose} 
                    className="btn-ghost" 
                    style={{ flex: 1, height: 48, borderRadius: 14 }}
                  >
                    {cancelText}
                  </button>
                  <button 
                    onClick={() => {
                      onConfirm()
                      onClose()
                    }} 
                    className="btn-primary" 
                    style={{ 
                      flex: 1, 
                      height: 48, 
                      borderRadius: 14,
                      background: type === 'danger' ? 'linear-gradient(135deg, #EF4444, #B91C1C)' : undefined,
                      boxShadow: type === 'danger' ? '0 10px 20px rgba(239, 68, 68, 0.2)' : undefined
                    }}
                  >
                    {confirmText}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

