import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Sparkles, Mail, Lock, User, Eye, EyeOff, ArrowRight, Check } from 'lucide-react'
import { toast } from 'react-toastify'
import { useAuthStore } from '../store/authStore'

const perks = ['Free forever to start', 'Unlimited companions', 'Memory & continuity', 'Voice interaction']

export default function Signup() {
  const [form, setForm] = useState({ name: '', email: '', password: '', age: '' })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const signup = useAuthStore(state => state.signup)
  const loginWithGoogle = useAuthStore(state => state.loginWithGoogle)
  const token = useAuthStore(state => state.token)

  useEffect(() => {
    if (token) navigate('/dashboard')
  }, [token, navigate])

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await signup(form)
      toast.success('Account created! Welcome to Evara ðŸŽ‰')
      navigate('/dashboard')
    } catch (err: any) {
      toast.error(err || 'Failed to sign up')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    try {
      await loginWithGoogle()
    } catch (err: any) {
      toast.error(err || 'Google login failed')
    }
  }

  const strength = form.password.length === 0 ? 0 : form.password.length < 6 ? 1 : form.password.length < 10 ? 2 : 3
  const strengthColors = ['', '#EF4444', '#F59E0B', '#10B981']
  const strengthLabels = ['', 'Weak', 'Medium', 'Strong']

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', overflow: 'hidden', position: 'relative' }}>
      <div className="glow-orb" style={{ width: 600, height: 600, background: 'rgba(139,92,246,0.12)', top: '-20%', right: '-15%' }} />
      <div className="glow-orb" style={{ width: 400, height: 400, background: 'rgba(236,72,153,0.08)', bottom: '-10%', left: '-10%' }} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '60px 64px', background: 'linear-gradient(135deg, rgba(139,92,246,0.08), rgba(236,72,153,0.04))', borderRight: '1px solid var(--border)', minWidth: 0 }} className="hide-mobile">
        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, textDecoration: 'none', marginBottom: 60 }}>
          <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'linear-gradient(135deg,#8B5CF6,#EC4899)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Sparkles size={18} color="white" />
          </div>
          <span style={{ fontFamily: 'Outfit,sans-serif', fontWeight: 800, fontSize: '1.3rem', background: 'linear-gradient(135deg,#A78BFA,#EC4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>evara</span>
        </Link>

        <h2 style={{ fontSize: 'clamp(1.8rem,3vw,2.6rem)', fontWeight: 800, fontFamily: 'Outfit,sans-serif', lineHeight: 1.2, marginBottom: 20 }}>
          Begin your journey<br />
          <span className="gradient-text">with AI companionship</span>
        </h2>
        <p style={{ color: 'var(--text-muted)', lineHeight: 1.8, maxWidth: 380, marginBottom: 48, fontSize: '0.95rem' }}>
          Create companions that truly understand you. They remember your preferences, adapt to your moods, and evolve with every conversation.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {perks.map(p => (
            <div key={p} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'rgba(16,185,129,0.2)', border: '1px solid rgba(16,185,129,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Check size={12} color="#10B981" />
              </div>
              <span style={{ color: 'rgba(248,250,252,0.8)', fontSize: '0.93rem' }}>{p}</span>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 60, padding: '20px 24px', background: 'var(--bg-overlay)', borderRadius: 16, border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', gap: -8, marginBottom: 12 }}>
            {['ðŸŒ™','ðŸ’«','ðŸ§ ','âœ¨'].map((e, i) => (
              <div key={i} style={{ width: 34, height: 34, borderRadius: '50%', background: `hsl(${i*60+240},60%,40%)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', border: '2px solid var(--bg)', marginLeft: i > 0 ? -10 : 0 }}>{e}</div>
            ))}
          </div>
          <p style={{ fontSize: '0.85rem', color: 'rgba(248,250,252,0.7)', lineHeight: 1.6 }}><strong style={{ color: 'white' }}>50,000+ users</strong> have already found their perfect AI companion</p>
        </div>
      </div>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 24px', position: 'relative', zIndex: 10 }}>
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: [0.4,0,0.2,1] }}
          style={{ width: '100%', maxWidth: 440 }}
        >
          <div className="glass" style={{ borderRadius: 28, padding: 'clamp(28px,6vw,44px)', border: '1px solid rgba(139,92,246,0.2)' }}>
            <div style={{ marginBottom: 32 }}>
              <h1 style={{ fontSize: '1.6rem', fontWeight: 700, fontFamily: 'Outfit,sans-serif', marginBottom: 8 }}>Create your account</h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Free forever â€¢ No credit card required</p>
            </div>
            <button
              type="button"
              onClick={handleGoogleLogin}
              style={{ width: '100%', padding: '13px 20px', background: 'var(--bg-overlay)', border: '1px solid var(--border)', borderRadius: 14, color: 'var(--text)', fontFamily: 'Inter,sans-serif', fontSize: '0.92rem', fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, transition: 'all 0.2s', marginBottom: 24 }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.09)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)' }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
              Continue with Google
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24 }}>
              <div style={{ flex: 1, height: 1, background: 'var(--bg-overlay)' }} />
              <span style={{ color: 'var(--text-faint)', fontSize: '0.8rem' }}>or</span>
              <div style={{ flex: 1, height: 1, background: 'var(--bg-overlay)' }} />
            </div>

            <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Full Name</label>
                <div style={{ position: 'relative' }}>
                  <User size={16} style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                  <input id="signup-name" type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="Your name" required className="input" style={{ paddingLeft: 44 }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Age</label>
                <div style={{ position: 'relative' }}>
                  <User size={16} style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                  <input id="signup-age" type="number" value={form.age} onChange={e => setForm({...form, age: e.target.value})} placeholder="Your age" required className="input" style={{ paddingLeft: 44 }} min="1" max="120" />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Email</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                  <input id="signup-email" type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder="you@example.com" required className="input" style={{ paddingLeft: 44 }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Password</label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                  <input id="signup-password" type={showPass ? 'text' : 'password'} value={form.password} onChange={e => setForm({...form, password: e.target.value})} placeholder="Minimum 8 characters" required className="input" style={{ paddingLeft: 44, paddingRight: 48 }} />
                  <button type="button" onClick={() => setShowPass(!showPass)} style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-faint)', cursor: 'pointer' }}>
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {form.password && (
                  <div style={{ marginTop: 10 }}>
                    <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
                      {[1,2,3].map(l => (
                        <div key={l} style={{ flex: 1, height: 3, borderRadius: 99, background: strength >= l ? strengthColors[strength] : 'rgba(255,255,255,0.1)', transition: 'all 0.3s' }} />
                      ))}
                    </div>
                    <span style={{ fontSize: '0.75rem', color: strengthColors[strength], fontWeight: 600 }}>{strengthLabels[strength]}</span>
                  </div>
                )}
              </div>

              <button
                id="signup-submit"
                type="submit"
                disabled={loading}
                className="btn-primary"
                style={{ width: '100%', justifyContent: 'center', padding: '14px', fontSize: '0.97rem', marginTop: 4, opacity: loading ? 0.7 : 1 }}
              >
                {loading ? 'Creating account...' : <><span>Create Account</span><ArrowRight size={18} /></>}
              </button>

              <p style={{ fontSize: '0.75rem', color: 'var(--text-faint)', textAlign: 'center', lineHeight: 1.6 }}>
                By signing up you agree to our{' '}
                <a href="#" style={{ color: 'var(--primary-light)', textDecoration: 'none' }}>Terms of Service</a> and{' '}
                <a href="#" style={{ color: 'var(--primary-light)', textDecoration: 'none' }}>Privacy Policy</a>
              </p>
            </form>

            <p style={{ textAlign: 'center', marginTop: 24, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              Already have an account?{' '}
              <Link to="/login" style={{ color: 'var(--primary-light)', fontWeight: 600, textDecoration: 'none' }}>Sign in</Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

