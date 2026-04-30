import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Plus, MessageCircle, Sparkles, Search, Bell, Settings, TrendingUp, Heart, Zap, Brain, LayoutGrid, Globe } from 'lucide-react'
import { useCompanionStore, type Companion } from '../store/companionStore'

const modeIcons: Record<string, any> = { emotional: Heart, flirty: Sparkles, intellectual: Brain, casual: Zap }

function CompanionCard({ c, index }: { c: Companion, index: number }) {
  const ModeIcon = modeIcons[c.personality_mode] || Sparkles
  const color = c.personality_mode === 'flirty' ? '#EC4899' : c.personality_mode === 'emotional' ? '#8B5CF6' : c.personality_mode === 'intellectual' ? '#06B6D4' : '#10B981'

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      whileHover={{ y: -8, transition: { duration: 0.2 } }}
    >
      <Link to={`/chat/${c.id}`} style={{ textDecoration: 'none' }}>
        <div className="glass glass-hover" style={{ borderRadius: 24, padding: 0, cursor: 'pointer', border: '1px solid var(--border)', position: 'relative', overflow: 'hidden', height: '100%', display: 'flex', flexDirection: 'column' }}>
          <div style={{ height: 160, position: 'relative', background: `linear-gradient(135deg, ${color}20, transparent)`, overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
               {c.image_url ? (
                 <img src={c.image_url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt={c.name} />
               ) : (
                 <div style={{ fontSize: '3.5rem' }}>{c.emoji}</div>
               )}
            </div>
            <div style={{ position: 'absolute', bottom: 12, right: 12, padding: '4px 10px', borderRadius: 99, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(8px)', color: 'white', fontSize: '0.65rem', fontWeight: 700, border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <ModeIcon size={10} /> {c.personality_mode.toUpperCase()}
            </div>
          </div>

          <div style={{ padding: 20, flex: 1, display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ fontFamily: 'Outfit,sans-serif', fontWeight: 800, fontSize: '1.1rem', color: 'var(--text)', marginBottom: 6 }}>{c.name}</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 20, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.5 }}>
              {c.backstory || 'A unique AI companion ready to chat.'}
            </p>
            
            <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', gap: 4 }}>
                {c.tags?.slice(0, 2).map(tag => (
                   <span key={tag} style={{ fontSize: '0.65rem', color: 'var(--text-faint)', background: 'var(--bg-overlay)', padding: '2px 6px', borderRadius: 4 }}>#{tag}</span>
                ))}
              </div>
              <button className="btn-primary" style={{ padding: '6px 12px', fontSize: '0.75rem', borderRadius: 8 }}>Chat Now</button>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  )
}

export default function Marketplace() {
  const [search, setSearch] = useState('')
  const { publicCompanions, fetchPublicCompanions } = useCompanionStore()

  useEffect(() => {
    fetchPublicCompanions()
  }, [])

  const filtered = publicCompanions.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.personality_mode.toLowerCase().includes(search.toLowerCase()) ||
    c.tags?.some(t => t.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex' }}>
      <aside style={{ width: 72, background: 'var(--bg-overlay)', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px 0', gap: 8, position: 'fixed', top: 0, bottom: 0, left: 0, zIndex: 50 }}>
        <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'linear-gradient(135deg,#8B5CF6,#EC4899)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
          <Sparkles size={18} color="white" />
        </div>
        <Link to="/dashboard" title="My Bots">
          <button style={{ width: 44, height: 44, borderRadius: 12, background: 'transparent', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'rgba(248,250,252,0.4)' }}>
            <LayoutGrid size={18} />
          </button>
        </Link>
        <Link to="/marketplace" title="Explore">
          <button style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(139,92,246,0.2)', border: '1px solid rgba(139,92,246,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#A78BFA' }}>
            <Globe size={18} />
          </button>
        </Link>
        <div style={{ marginTop: 'auto' }}>
          <Link to="/create" title="New Companion">
            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg,#8B5CF6,#EC4899)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Plus size={20} color="white" />
            </div>
          </Link>
        </div>
      </aside>
      <main style={{ flex: 1, marginLeft: 72, padding: '32px 40px' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 40 }}>
            <div>
              <h1 style={{ fontSize: '2.2rem', fontWeight: 900, fontFamily: 'Outfit,sans-serif', marginBottom: 6, background: 'linear-gradient(to right, #fff, #8B5CF6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Discovery</h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>Find your perfect AI companion from our global community</p>
            </div>
          </div>

          <div style={{ position: 'relative', marginBottom: 48 }}>
            <Search size={18} style={{ position: 'absolute', left: 20, top: '50%', transform: 'translateY(-50%)', color: '#8B5CF6' }} />
            <input
              type="text"
              placeholder="Search by name, personality or tags..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input"
              style={{ paddingLeft: 56, borderRadius: 20, height: 60, fontSize: '1rem', background: 'var(--bg-overlay)', border: '1px solid var(--border)' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 24 }}>
            {filtered.map((c, i) => <CompanionCard key={c.id} c={c} index={i} />)}
          </div>

          {filtered.length === 0 && (
            <div style={{ textAlign: 'center', padding: '100px 20px', color: 'var(--text-muted)' }}>
              <Globe size={60} style={{ margin: '0 auto 24px', opacity: 0.1 }} />
              <h3 style={{ fontSize: '1.2rem', color: 'var(--text)', marginBottom: 8 }}>No companions found</h3>
              <p>Try searching for something else or create your own!</p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

