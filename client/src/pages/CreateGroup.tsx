import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, Plus, Users, Sparkles, Check, Search } from 'lucide-react'
import { useCompanionStore, type Companion } from '../store/companionStore'
import api from '../lib/api'
import { toast } from 'react-toastify'

export default function CreateGroup() {
  const navigate = useNavigate()
  const { companions, fetchCompanions } = useCompanionStore()
  const [selectedBots, setSelectedBots] = useState<string[]>([])
  const [groupName, setGroupName] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [description, setDescription] = useState('')

  useEffect(() => {
    fetchCompanions()
  }, [])

  const toggleBot = (id: string) => {
    setSelectedBots(prev => 
      prev.includes(id) ? prev.filter(b => b !== id) : [...prev, id]
    )
  }

  const handleCreate = async () => {
    if (!groupName.trim() || selectedBots.length < 2) {
      return toast.error('Name and at least 2 bots are required')
    }

    setLoading(true)
    try {
      const res = await api.post('/rooms', { name: groupName, botIds: selectedBots, description })
      toast.success('Group chat created! ✨')
      navigate(`/group/${res.data.id}`)
    } catch (err) {
      toast.error('Failed to create group')
    } finally {
      setLoading(false)
    }
  }

  const filteredBots = companions.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--text)', padding: '40px 20px' }}>
      <div style={{ maxWidth: 600, margin: '0 auto' }}>
        <Link to="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)', textDecoration: 'none', marginBottom: 32 }}>
          <ArrowLeft size={20} /> Back to Dashboard
        </Link>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 12 }}>
            <div style={{ width: 48, height: 48, borderRadius: 14, background: 'linear-gradient(135deg,#8B5CF6,#EC4899)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 20px rgba(139,92,246,0.3)' }}>
              <Users size={24} color="white" />
            </div>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'Outfit,sans-serif' }}>Create Group Chat</h1>
          </div>
          <p style={{ color: 'var(--text-muted)', marginBottom: 40 }}>Assemble your ultimate team of AI companions.</p>

          <div style={{ marginBottom: 32 }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 10, textTransform: 'uppercase' }}>Group Name</label>
            <input 
              type="text" 
              placeholder="e.g. The Avengers, Dream Team..." 
              className="input" 
              value={groupName}
              onChange={e => setGroupName(e.target.value)}
              style={{ fontSize: '1.1rem', padding: '16px 20px', marginBottom: 20 }}
            />

            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 10, textTransform: 'uppercase' }}>Group Context / Theme (Optional)</label>
            <textarea 
              placeholder="e.g. This is a casual group for friends. No intense backstories, just chill vibes." 
              className="input" 
              value={description}
              onChange={e => setDescription(e.target.value)}
              style={{ fontSize: '0.95rem', padding: '14px 20px', minHeight: 100, resize: 'vertical' }}
            />
            <p style={{ fontSize: '0.75rem', color: 'var(--text-faint)', marginTop: 8 }}>This tells the bots how they should behave in this specific group.</p>
          </div>

          <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Select Bots ({selectedBots.length})</label>
            <div style={{ position: 'relative', width: 200 }}>
              <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', opacity: 0.4 }} />
              <input 
                type="text" 
                placeholder="Search..." 
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ width: '100%', padding: '8px 12px 8px 34px', background: 'var(--bg-overlay)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text)', fontSize: '0.85rem' }} 
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12, marginBottom: 40, maxHeight: 400, overflowY: 'auto', padding: '4px' }}>
            {filteredBots.map(bot => (
              <div 
                key={bot.id} 
                onClick={() => toggleBot(bot.id)}
                className="glass" 
                style={{ padding: 16, borderRadius: 16, cursor: 'pointer', border: `1px solid ${selectedBots.includes(bot.id) ? '#8B5CF6' : 'var(--border)'}`, background: selectedBots.includes(bot.id) ? 'rgba(139,92,246,0.1)' : 'rgba(255,255,255,0.02)', display: 'flex', alignItems: 'center', gap: 16, transition: 'all 0.2s' }}
              >
                <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--bg-overlay)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', overflow: 'hidden' }}>
                  {bot.image_url ? <img src={bot.image_url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : bot.emoji}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>{bot.name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{bot.personality_mode}</div>
                </div>
                <div style={{ width: 24, height: 24, borderRadius: '50%', border: `2px solid ${selectedBots.includes(bot.id) ? '#8B5CF6' : 'rgba(255,255,255,0.2)'}`, background: selectedBots.includes(bot.id) ? '#8B5CF6' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                  {selectedBots.includes(bot.id) && <Check size={14} />}
                </div>
              </div>
            ))}
          </div>

          <button 
            disabled={loading || selectedBots.length < 2 || !groupName}
            onClick={handleCreate}
            className="btn-primary" 
            style={{ width: '100%', justifyContent: 'center', padding: 18, fontSize: '1rem', opacity: (selectedBots.length < 2 || !groupName) ? 0.5 : 1 }}
          >
            {loading ? 'Creating Group...' : <><Sparkles size={20} /> Create Group Chat</>}
          </button>
        </motion.div>
      </div>
    </div>
  )
}
