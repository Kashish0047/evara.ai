import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Sparkles, User, ArrowRight } from 'lucide-react'
import { toast } from 'react-toastify'
import { useAuthStore } from '../store/authStore'
import api from '../lib/api'

export default function Onboarding() {
  const [age, setAge] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const user = useAuthStore(state => state.user)
  const checkAuth = useAuthStore(state => state.checkAuth)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!age) return
    
    setLoading(true)
    try {
      await api.post('/auth/update-profile', { age: parseInt(age) })
      await checkAuth() // Refresh user data in store
      toast.success('Profile updated! Welcome to the community ✨')
      navigate('/dashboard')
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to update profile')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div className="glow-orb" style={{ width: 600, height: 600, background: 'rgba(139,92,246,0.12)', top: '-20%', right: '-15%' }} />
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ width: '100%', maxWidth: 440 }}
      >
        <div className="glass" style={{ borderRadius: 28, padding: 40, border: '1px solid rgba(139,92,246,0.2)', textAlign: 'center' }}>
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'linear-gradient(135deg,#8B5CF6,#EC4899)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
            <Sparkles size={30} color="white" />
          </div>
          
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800, fontFamily: 'Outfit,sans-serif', marginBottom: 12 }}>One last thing!</h1>
          <p style={{ color: 'var(--text-muted)', marginBottom: 32, fontSize: '0.95rem' }}>
            Hey {user?.name || 'there'}! We just need your age to personalize your experience and ensure safety.
          </p>

          <form onSubmit={handleSubmit} style={{ textAlign: 'left' }}>
            <div style={{ marginBottom: 24 }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Your Age</label>
              <div style={{ position: 'relative' }}>
                <User size={18} style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                <input 
                  type="number" 
                  value={age} 
                  onChange={e => setAge(e.target.value)} 
                  placeholder="Enter your age" 
                  required 
                  className="input" 
                  style={{ paddingLeft: 48, height: 54, fontSize: '1rem' }} 
                  min="1" 
                  max="120"
                />
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-faint)', marginTop: 12 }}>
                * We use this to verify if you can access mature content.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading || !age}
              className="btn-primary"
              style={{ width: '100%', justifyContent: 'center', height: 54, fontSize: '1rem', opacity: loading ? 0.7 : 1 }}
            >
              {loading ? 'Saving...' : <><span>Continue to Evara</span><ArrowRight size={20} /></>}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  )
}
