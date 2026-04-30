import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, Menu, X, LayoutDashboard, LogOut } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'

const navLinks = [
  { label: 'Features', href: '#features' },
  { label: 'Companions', href: '#companions' },
  { label: 'How it Works', href: '#how-it-works' },
  { label: 'Community', href: '#community' },
]

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const isLanding = location.pathname === '/'
  
  const { user, logout } = useAuthStore()

  const handleLogout = () => {
    logout()
    navigate('/')
    setMenuOpen(false)
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <motion.nav
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          padding: '0 24px',
          transition: 'all 0.3s ease',
          background: scrolled ? 'var(--bg-card)' : 'transparent',
          backdropFilter: scrolled ? 'blur(20px)' : 'none',
          borderBottom: scrolled ? '1px solid var(--border)' : '1px solid transparent',
        }}
      >
        <div style={{
          maxWidth: 1200,
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: 72,
        }}>
          <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 20px rgba(139,92,246,0.3)',
              overflow: 'hidden'
            }}>
              <img src="/logo.png" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <span style={{
              fontFamily: 'Outfit, sans-serif',
              fontWeight: 800,
              fontSize: '1.3rem',
              background: 'linear-gradient(135deg, #A78BFA, #EC4899)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}>
              evara
            </span>
          </Link>
          {isLanding && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }} className="hide-mobile">
              {navLinks.map(link => (
                <a
                  key={link.label}
                  href={link.href}
                  style={{
                    color: 'var(--text-muted)',
                    textDecoration: 'none',
                    fontSize: '0.9rem',
                    fontWeight: 500,
                    padding: '8px 16px',
                    borderRadius: 999,
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={e => {
                    const t = e.currentTarget
                    t.style.color = '#A78BFA'
                    t.style.background = 'rgba(139,92,246,0.1)'
                  }}
                  onMouseLeave={e => {
                    const t = e.currentTarget
                    t.style.color = 'var(--text-muted)'
                    t.style.background = 'transparent'
                  }}
                >
                  {link.label}
                </a>
              ))}
            </div>
          )}
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            {user ? (
              <>
                <Link to="/dashboard" className="btn-ghost hide-mobile" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 20px', fontSize: '0.88rem' }}>
                  <LayoutDashboard size={16} />
                  Dashboard
                </Link>
                <button 
                  onClick={handleLogout}
                  className="btn-primary" 
                  style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 20px', fontSize: '0.88rem' }}
                >
                  <LogOut size={16} />
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-ghost hide-mobile" style={{ padding: '9px 20px', fontSize: '0.88rem' }}>
                  Sign In
                </Link>
                <Link to="/signup" className="btn-primary" style={{ padding: '9px 20px', fontSize: '0.88rem' }}>
                  Get Started
                </Link>
              </>
            )}
            <button
              className="show-mobile"
              onClick={() => setMenuOpen(!menuOpen)}
              style={{ background: 'none', border: 'none', color: 'var(--text)', cursor: 'pointer', display: 'none' }}
            >
              {menuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </motion.nav>
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            style={{
              position: 'fixed',
              top: 72,
              left: 0,
              right: 0,
              zIndex: 99,
              background: 'var(--bg-card)',
              backdropFilter: 'blur(20px)',
              borderBottom: '1px solid var(--border)',
              padding: '20px 24px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {navLinks.map(link => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                style={{
                  color: 'var(--text-muted)',
                  textDecoration: 'none',
                  fontSize: '1rem',
                  fontWeight: 500,
                  padding: '14px 16px',
                  borderRadius: 12,
                  transition: 'all 0.2s ease',
                }}
              >
                {link.label}
              </a>
            ))}
            <div style={{ height: 1, background: 'var(--bg-overlay)', margin: '8px 0' }} />
            {user ? (
              <>
                <Link 
                  to="/dashboard" 
                  onClick={() => setMenuOpen(false)}
                  style={{ color: '#A78BFA', textDecoration: 'none', padding: '14px 16px', fontSize: '1rem', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 10 }}
                >
                  <LayoutDashboard size={18} />
                  Dashboard
                </Link>
                <button 
                  onClick={handleLogout}
                  style={{ 
                    background: 'rgba(239, 68, 68, 0.1)', 
                    color: '#F87171', 
                    border: '1px solid rgba(239, 68, 68, 0.2)',
                    padding: '12px 16px', 
                    borderRadius: 12,
                    fontSize: '1rem', 
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    marginTop: 8
                  }}
                >
                  <LogOut size={18} />
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMenuOpen(false)} style={{ color: '#A78BFA', textDecoration: 'none', padding: '14px 16px', fontSize: '1rem', fontWeight: 500 }}>
                  Sign In
                </Link>
                <Link to="/signup" onClick={() => setMenuOpen(false)} className="btn-primary" style={{ textAlign: 'center' }}>
                  Get Started Free
                </Link>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

