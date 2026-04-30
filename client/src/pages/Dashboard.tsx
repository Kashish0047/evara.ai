import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, MessageCircle, Sparkles, Search, Bell, Settings, TrendingUp, Heart, Zap, Brain, Users, ArrowRight, Home } from 'lucide-react'
import { toast } from 'react-toastify'
import { useCompanionStore, type Companion } from '../store/companionStore'
import { useAuthStore } from '../store/authStore'
import { useNotificationStore } from '../store/notificationStore'
import api from '../lib/api'

const modeIcons: Record<string, any> = { emotional: Heart, flirty: Sparkles, intellectual: Brain, casual: Zap }

function CompanionCard({ c, index, isSmall = false }: { c: Companion, index: number, isSmall?: boolean }) {
  const ModeIcon = modeIcons[c.personality_mode] || Sparkles
  const color = c.personality_mode === 'flirty' ? '#EC4899' : c.personality_mode === 'emotional' ? '#8B5CF6' : c.personality_mode === 'intellectual' ? '#06B6D4' : '#10B981'

  return (
    <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: index * 0.05 }} whileHover={{ y: -8, scale: 1.02 }}>
      <Link to={`/chat/${c.id}`} style={{ textDecoration: 'none' }}>
        <div className="glass glass-hover" style={{ borderRadius: 24, padding: isSmall ? 16 : 24, cursor: 'pointer', border: `1px solid ${color}25`, position: 'relative', overflow: 'hidden', height: '100%', display: 'flex', flexDirection: 'column' }}>
          <div style={{ position: 'absolute', top: 0, right: 0, width: 140, height: 140, background: `radial-gradient(circle, ${color}15, transparent)`, borderRadius: '0 24px 0 100%', pointerEvents: 'none' }} />
          
          <div style={{ display: 'flex', flexDirection: isSmall ? 'column' : 'row', alignItems: isSmall ? 'center' : 'flex-start', gap: 16, textAlign: isSmall ? 'center' : 'left' }}>
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <div style={{ width: isSmall ? 72 : 64, height: isSmall ? 72 : 64, borderRadius: '50%', background: `radial-gradient(circle at 40% 35%, ${color}60, ${color}25)`, border: `3px solid ${color}50`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: isSmall ? '2rem' : '1.8rem', boxShadow: `0 0 25px ${color}30`, overflow: 'hidden' }}>
                {c.image_url ? <img src={c.image_url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" /> : c.emoji}
              </div>
              <div style={{ position: 'absolute', bottom: 2, right: 2, width: 14, height: 14, borderRadius: '50%', background: '#10B981', border: '3px solid var(--bg-card)' }} />
            </div>

            <div style={{ flex: 1, minWidth: 0, width: '100%' }}>
              <div style={{ marginBottom: 8 }}>
                <h3 style={{ fontFamily: 'Outfit,sans-serif', fontWeight: 800, fontSize: isSmall ? '1.1rem' : '1.05rem', color: 'var(--text)', marginBottom: 4 }}>{c.name}</h3>
                <span style={{ padding: '3px 10px', borderRadius: 999, background: `${color}14`, color: color, fontSize: '0.65rem', fontWeight: 800, border: `1px solid ${color}30`, display: 'inline-flex', alignItems: 'center', gap: 5, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  <ModeIcon size={10} /> {c.personality_mode}
                </span>
              </div>
              {!isSmall && <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 16, lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{c.backstory || 'A unique digital presence ready to connect.'}</p>}
              

            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  )
}

export default function Dashboard() {
  const [search, setSearch] = useState('')
  const [activePanel, setActivePanel] = useState<'notifications' | 'settings' | null>(null)
  const { notifications, markAllAsRead, unreadCount } = useNotificationStore()
  const [displayName, setDisplayName] = useState(localStorage.getItem('user-name') || 'Kashish')
  const [theme, setTheme] = useState<'dark' | 'light'>((localStorage.getItem('theme') as 'dark' | 'light') || 'dark')
  const [activeTab, setActiveTab] = useState<'bots' | 'groups'>('bots')
  const [rooms, setRooms] = useState<any[]>([])
  const user = useAuthStore(state => state.user)
  const isUserUnderage = user && user.age && user.age < 18
  
  const { companions, publicCompanions, fetchCompanions, fetchPublicCompanions, isLoading } = useCompanionStore()

  useEffect(() => {
    fetchCompanions()
    fetchPublicCompanions()
    api.get('/rooms').then(res => setRooms(res.data)).catch(() => {})
  }, [])

  const handleSaveSettings = () => {
    localStorage.setItem('user-name', displayName)
    localStorage.setItem('theme', theme)
    document.documentElement.setAttribute('data-theme', theme)
    toast.success('Settings saved successfully! âœ¨')
    setActivePanel(null)
  }

  const filtered = companions.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.personality_mode.toLowerCase().includes(search.toLowerCase())
  )

  const filteredRooms = rooms.filter(r => r.name.toLowerCase().includes(search.toLowerCase()))



  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', position: 'relative' }}>
      <AnimatePresence>
        {activePanel && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setActivePanel(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', zIndex: 100 }} />
            <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 25, stiffness: 200 }} className="glass" style={{ position: 'fixed', top: 0, right: 0, bottom: 0, width: 350, zIndex: 101, borderLeft: '1px solid var(--border)', padding: 30, overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 }}>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'Outfit,sans-serif' }}>{activePanel === 'notifications' ? 'Notifications' : 'Settings'}</h2>
                <button onClick={() => setActivePanel(null)} className="btn-ghost" style={{ padding: 8, borderRadius: 10 }}>&times;</button>
              </div>

              {activePanel === 'notifications' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {notifications.length > 0 && (
                    <button onClick={markAllAsRead} style={{ alignSelf: 'flex-end', fontSize: '0.75rem', color: 'var(--primary-light)', background: 'none', border: 'none', cursor: 'pointer', marginBottom: 4 }}>Mark all as read</button>
                  )}
                  {notifications.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-faint)' }}>
                      <Bell size={40} style={{ marginBottom: 16, opacity: 0.2 }} />
                      <p>No notifications yet</p>
                    </div>
                  ) : (
                    notifications.map(n => (
                      <div key={n.id} className="glass" style={{ padding: 16, borderRadius: 16, background: n.read ? 'rgba(255,255,255,0.02)' : 'rgba(139,92,246,0.05)', border: n.read ? '1px solid var(--border)' : '1px solid rgba(139,92,246,0.3)' }}>
                        <div style={{ display: 'flex', gap: 12 }}>
                          <div style={{ width: 36, height: 36, borderRadius: 10, background: `${n.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <n.icon size={16} color={n.color} />
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                              <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: 2, color: n.read ? 'var(--text)' : 'var(--primary-light)' }}>{n.title}</div>
                              {!n.read && <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#8B5CF6' }} />}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>{n.text}</div>
                            <div style={{ fontSize: '0.65rem', color: 'var(--text-faint)', marginTop: 6 }}>{n.time}</div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                   <div>
                    <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8, display: 'block' }}>Display Name</label>
                    <input type="text" className="input" value={displayName} onChange={e => setDisplayName(e.target.value)} />
                   </div>
                   <div>
                    <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8, display: 'block' }}>Theme</label>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <div onClick={() => setTheme('dark')} style={{ flex: 1, height: 40, borderRadius: 10, background: 'var(--bg)', border: `2px solid ${theme === 'dark' ? '#8B5CF6' : 'var(--border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', cursor: 'pointer', color: theme === 'dark' ? 'var(--text)' : 'var(--text-muted)' }}>Dark</div>
                      <div onClick={() => setTheme('light')} style={{ flex: 1, height: 40, borderRadius: 10, background: 'var(--bg-card)', border: `2px solid ${theme === 'light' ? '#8B5CF6' : 'var(--border)'}`, color: theme === 'light' ? 'var(--text)' : 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', cursor: 'pointer' }}>Light</div>
                    </div>
                   </div>
                   <div>
                    <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 12, display: 'block' }}>Mature Content (Global)</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: 'var(--bg-overlay)', borderRadius: 12, border: '1px solid var(--border)' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.88rem', fontWeight: 700, color: isUserUnderage ? 'var(--text-faint)' : '#EF4444' }}>NSFW Mode</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-faint)' }}>
                          {isUserUnderage ? 'Restricted for users under 18' : 'Allow 18+ spicy conversations across all bots'}
                        </div>
                      </div>
                      <button 
                        onClick={() => {
                          if (isUserUnderage) return
                          const val = localStorage.getItem('global-nsfw') === 'true' ? 'false' : 'true'
                          localStorage.setItem('global-nsfw', val)
                          setDisplayName(d => d) // force re-render
                          toast.success(`Global NSFW ${val === 'true' ? 'Enabled' : 'Disabled'}`)
                        }}
                        disabled={isUserUnderage}
                        style={{ width: 44, height: 24, borderRadius: 99, background: (localStorage.getItem('global-nsfw') === 'true' && !isUserUnderage) ? '#EF4444' : 'rgba(255,255,255,0.1)', border: 'none', cursor: isUserUnderage ? 'not-allowed' : 'pointer', position: 'relative', transition: 'all 0.3s', opacity: isUserUnderage ? 0.5 : 1 }}
                      >
                        <div style={{ position: 'absolute', top: 2, left: (localStorage.getItem('global-nsfw') === 'true' && !isUserUnderage) ? 22 : 2, width: 20, height: 20, borderRadius: '50%', background: 'white', transition: 'all 0.3s' }} />
                      </button>
                    </div>
                   </div>
                   <button onClick={handleSaveSettings} className="btn-primary" style={{ marginTop: 20 }}>Save Changes</button>
                   <button className="btn-ghost" style={{ color: '#EF4444' }} onClick={() => { localStorage.removeItem('evara-token'); window.location.reload(); }}>Sign Out</button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
      <aside className="dashboard-sidebar" style={{ width: 72, background: 'var(--bg-card)', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px 0', gap: 8, position: 'fixed', top: 0, bottom: 0, left: 0, zIndex: 50 }}>
        <Link to="/" className="sidebar-logo">
          <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--bg-card)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16, boxShadow: '0 0 20px rgba(139,92,246,0.3)', cursor: 'pointer', overflow: 'hidden' }}>
            <img src="/logo.png" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        </Link>
        <Link to="/"><button style={{ width: 44, height: 44, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }} title="Back to Home"><Home size={18} /></button></Link>
        <button onClick={() => setActiveTab('bots')} style={{ width: 44, height: 44, borderRadius: 12, background: activeTab === 'bots' ? 'rgba(139,92,246,0.2)' : 'transparent', border: activeTab === 'bots' ? '1px solid rgba(139,92,246,0.4)' : 'none', color: activeTab === 'bots' ? '#A78BFA' : 'var(--text-muted)', cursor: 'pointer' }}><TrendingUp size={18} /></button>
        <button onClick={() => setActiveTab('groups')} style={{ width: 44, height: 44, borderRadius: 12, background: activeTab === 'groups' ? 'rgba(139,92,246,0.2)' : 'transparent', border: activeTab === 'groups' ? '1px solid rgba(139,92,246,0.4)' : 'none', color: activeTab === 'groups' ? '#A78BFA' : 'var(--text-muted)', cursor: 'pointer' }}><Users size={18} /></button>
        <Link to="/marketplace"><button style={{ width: 44, height: 44, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}><Sparkles size={18} /></button></Link>
        <button onClick={() => setActivePanel('notifications')} style={{ width: 44, height: 44, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}><Bell size={18} /></button>
        <button onClick={() => setActivePanel('settings')} style={{ width: 44, height: 44, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}><Settings size={18} /></button>
        <div className="sidebar-mt-auto" style={{ marginTop: 'auto' }}><Link to="/create"><div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg,#8B5CF6,#EC4899)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}><Plus size={20} /></div></Link></div>
      </aside>
      <main className="dashboard-main" style={{ flex: 1, marginLeft: 72, padding: '40px 48px', maxWidth: 1200, margin: '0 auto 0 72px' }}>
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="header-responsive" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 40 }}>
            <div>
              <h1 style={{ fontSize: '2.2rem', fontWeight: 900, fontFamily: 'Outfit,sans-serif', marginBottom: 8, letterSpacing: '-0.02em' }}>
                Hey, <span className="gradient-text-aurora">{displayName}</span> ðŸ‘‹
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '1rem', fontWeight: 500 }}>
                {activeTab === 'bots' ? `You have ${companions.length} active companions` : `${rooms.length} active group chats`}
              </p>
            </div>
            <div className="header-actions" style={{ display: 'flex', gap: 12 }}>
              <div style={{ position: 'relative', width: 280 }} className="hide-mobile">
                <Search size={18} style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', opacity: 0.4, color: 'var(--text)' }} />
                <input type="text" placeholder={`Search ${activeTab}...`} value={search} onChange={e => setSearch(e.target.value)} className="input" style={{ paddingLeft: 46, borderRadius: 16, height: 48, background: 'var(--bg-overlay)', border: '1px solid var(--border)' }} />
              </div>
              <Link to="/" style={{ textDecoration: 'none' }}>
                <button className="btn-ghost" style={{ padding: '0 16px', height: 48, borderRadius: 16, border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)' }}>
                  <Home size={18} /> Home
                </button>
              </Link>
              <Link to={activeTab === 'bots' ? "/create" : "/create-group"} className="btn-primary" style={{ padding: '0 24px', height: 48, borderRadius: 16 }}>
                <Plus size={20} /> {activeTab === 'bots' ? 'Create Bot' : 'New Group'}
              </Link>
            </div>
          </div>
        </motion.div>

        {activeTab === 'bots' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 60 }}>
            <section>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
                <div style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(139,92,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Heart size={16} color="#8B5CF6" />
                </div>
                <h2 style={{ fontSize: '1.3rem', fontWeight: 800, fontFamily: 'Outfit,sans-serif' }}>My Companions</h2>
              </div>
              
              {filtered.length > 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
                  {filtered.map((c, i) => <CompanionCard key={c.id} c={c} index={i} />)}
                </div>
              ) : (
                <div className="glass" style={{ padding: 60, textAlign: 'center', borderRadius: 24, border: '1px dashed var(--border)' }}>
                  <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--bg-overlay)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                    <Plus size={32} color="var(--text-faint)" />
                  </div>
                  <h3 style={{ marginBottom: 8 }}>No companions yet</h3>
                  <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>Start your journey by creating your first AI friend.</p>
                  <Link to="/create" className="btn-primary">Create Companion</Link>
                </div>
              )}
            </section>
            {publicCompanions.length > 0 && (
              <section>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(236,72,153,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Sparkles size={16} color="#EC4899" />
                    </div>
                    <h2 style={{ fontSize: '1.3rem', fontWeight: 800, fontFamily: 'Outfit,sans-serif' }}>Discover New Personalities</h2>
                  </div>
                  <Link to="/marketplace" style={{ fontSize: '0.88rem', color: 'var(--primary)', fontWeight: 700, textDecoration: 'none' }}>View All Marketplace</Link>
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 20 }}>
                  {publicCompanions.filter(pc => !companions.find(c => c.id === pc.id)).slice(0, 4).map((c, i) => (
                    <CompanionCard key={c.id} c={c} index={i} isSmall />
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : (
          /* Groups Tab */
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
            {filteredRooms.map((room, i) => (
              <motion.div key={room.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} whileHover={{ y: -6 }}>
                <Link to={`/group/${room.id}`} style={{ textDecoration: 'none' }}>
                  <div className="glass glass-hover" style={{ padding: 24, borderRadius: 24, display: 'flex', alignItems: 'center', gap: 20, border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', position: 'relative', width: 72, height: 40 }}>
                      {room.participants?.slice(0, 3).map((p: any, idx: number) => (
                        <div key={idx} style={{ width: 40, height: 40, borderRadius: '50%', border: '3px solid var(--bg-card)', position: 'absolute', left: idx * 20, zIndex: 10 - idx, overflow: 'hidden', background: 'var(--bg-overlay)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {p.companion?.image_url ? <img src={p.companion.image_url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (p.companion?.emoji || 'âœ¨')}
                        </div>
                      ))}
                    </div>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text)', marginBottom: 4 }}>{room.name}</h3>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Users size={14} /> {room.participants?.length} participants active
                      </p>
                    </div>
                    <div style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--bg-overlay)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                      <ArrowRight size={20} />
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
            {filteredRooms.length === 0 && (
              <div className="glass" style={{ gridColumn: '1 / -1', padding: 80, textAlign: 'center', borderRadius: 24, border: '1px dashed var(--border)' }}>
                <Users size={48} style={{ marginBottom: 20, opacity: 0.2 }} />
                <h3>No group chats yet</h3>
                <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>Create a group to see how your companions interact with each other.</p>
                <Link to="/create-group" className="btn-primary">Create Group</Link>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}

