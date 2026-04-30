import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, Sparkles, Image as ImageIcon, X, Volume2, ChevronDown, Search } from 'lucide-react'
import { toast } from 'react-toastify'
import { useCompanionStore } from '../store/companionStore'
import api from '../lib/api'
import { useAuthStore } from '../store/authStore'
import { useNotificationStore } from '../store/notificationStore'
import { Sparkles as SparklesIcon } from 'lucide-react'

const STEPS = ['Identity', 'Personality Style', 'Preview']

const styles = [
  { id: 'concise', label: 'Concise', desc: 'Short, punchy replies â€” gets to the point', emoji: 'âš¡' },
  { id: 'detailed', label: 'Detailed', desc: 'Rich, expressive responses with depth', emoji: 'ðŸ“–' },
  { id: 'poetic', label: 'Poetic', desc: 'Lyrical, creative, emotionally rich', emoji: 'ðŸŽ­' },
  { id: 'casual', label: 'Texting Style', desc: 'Like a real text chat â€” lowercase, emojis', emoji: 'ðŸ“±' },
]

interface BotConfig {
  name: string; emoji: string; personality: string; style: string
  warmth: number; playfulness: number; depth: number; flirtiness: number
  backstory: string; isPublic: boolean; isNSFW: boolean
  avatar: File | null; background: File | null; firstMessage: string; tags: string; voice_id: string; pitch: number; rate: number; voice_provider: string; stability: number; similarity_boost: number
  chatBackgroundUrl: string; is3D: boolean
}

const OPENAI_VOICES = [
  { id: 'alloy', name: 'Alloy', category: 'neutral' },
  { id: 'echo', name: 'Echo', category: 'mature' },
  { id: 'fable', name: 'Fable', category: 'british' },
  { id: 'onyx', name: 'Onyx', category: 'deep' },
  { id: 'nova', name: 'Nova', category: 'energetic' },
  { id: 'shimmer', name: 'Shimmer', category: 'soft' }
]

const defaultConfig: BotConfig = { 
  name: '', 
  emoji: 'ðŸŒ™', 
  personality: 'custom', 
  style: 'casual', 
  warmth: 70, 
  playfulness: 50, 
  depth: 60, 
  flirtiness: 30, 
  backstory: '', 
  isPublic: false,
  isNSFW: false,
  avatar: null,
  background: null,
  firstMessage: '',
  tags: '',
  voice_id: '',
  pitch: 1,
  rate: 1,
  voice_provider: 'system',
  stability: 0.5,
  similarity_boost: 0.75,
  chatBackgroundUrl: '',
  is3D: false
}

const EMOJIS = ['ðŸŒ™','ðŸ’«','ðŸ§ ','âœ¨','ðŸŽ‰','ðŸŒŒ','ðŸŒŠ','ðŸ”¥','ðŸ’œ','ðŸŒº','ðŸ¦‹','â­','ðŸŒ¸','ðŸ’Ž','ðŸŽ­','ðŸŒˆ']

function Slider({ label, value, onChange, color }: { label: string; value: number; onChange: (v: number) => void; color: string }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500 }}>{label}</span>
        <span style={{ fontSize: '0.85rem', fontWeight: 700, color }}>{value}%</span>
      </div>
      <input type="range" min={0} max={100} value={value} onChange={e => onChange(Number(e.target.value))}
        style={{ width: '100%', accentColor: color, cursor: 'pointer', height: 4 }} />
    </div>
  )
}

export default function CreateBot() {
  const [step, setStep] = useState(0)
  const [config, setConfig] = useState<BotConfig>(defaultConfig)
  const [loading, setLoading] = useState(false)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [elevenVoices, setElevenVoices] = useState<any[]>([])
  const [showVoiceList, setShowVoiceList] = useState(false)
  const [voiceSearch, setVoiceSearch] = useState('')
  const navigate = useNavigate()
  const user = useAuthStore(state => state.user)
  const createCompanion = useCompanionStore(state => state.createCompanion)
  const addNotification = useNotificationStore(state => state.addNotification)
  const isUserUnderage = user && user.age && user.age < 18

  useEffect(() => {
    const updateVoices = () => {
      setVoices(window.speechSynthesis.getVoices())
    }
    updateVoices()
    window.speechSynthesis.onvoiceschanged = updateVoices

    api.get('/voice/elevenlabs/voices').then(res => setElevenVoices(res.data)).catch(() => {})
  }, [])

  const set = (key: keyof BotConfig, val: any) => setConfig(prev => ({ ...prev, [key]: val }))

  const handleCreate = async () => {
    setLoading(true)
    try {
      const formData = new FormData()
      formData.append('name', config.name)
      formData.append('emoji', config.emoji)
      formData.append('personality_mode', config.personality)
      formData.append('warmth', config.warmth.toString())
      formData.append('playfulness', config.playfulness.toString())
      formData.append('depth', config.depth.toString())
      formData.append('flirtiness', config.flirtiness.toString())
      formData.append('backstory', config.backstory)
      formData.append('style', config.style)
      formData.append('is_public', config.isPublic.toString())
      formData.append('is_nsfw', config.isNSFW.toString())
      formData.append('first_message', config.firstMessage)
      formData.append('tags', config.tags)
      formData.append('voice_id', config.voice_id)
      formData.append('voice_pitch', config.pitch.toString())
      formData.append('voice_rate', config.rate.toString())
      formData.append('voice_provider', config.voice_provider)
      formData.append('voice_stability', config.stability.toString())
      formData.append('voice_similarity', config.similarity_boost.toString())
      formData.append('chat_background_url', config.chatBackgroundUrl)
      formData.append('is_3d', config.is3D.toString())
      
      if (config.avatar) formData.append('avatar', config.avatar)
      if (config.background) formData.append('background', config.background)

      const newItem = await createCompanion(formData)
      addNotification({
        title: 'Companion Created! âœ¨',
        text: `${config.name} is now available for chat.`,
        time: 'Just now',
        icon: SparklesIcon,
        color: '#8B5CF6'
      })
      toast.success(`${config.name} has been created! âœ¨`)
      navigate(`/chat/${newItem.id}`)
    } catch (err: any) {
      toast.error(err || 'Failed to create companion')
    } finally {
      setLoading(false)
    }
  }

  const canNext = [
    config.name.trim().length >= 2,
    config.style !== '',
    true,
  ][step]

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>
      <div className="glow-orb" style={{ width: 500, height: 500, background: 'rgba(139,92,246,0.1)', top: '-20%', left: '-10%' }} />
      <div className="glow-orb" style={{ width: 400, height: 400, background: 'rgba(236,72,153,0.08)', bottom: '-15%', right: '-5%' }} />
      <div style={{ padding: '20px 24px', display: 'flex', alignItems: 'center', gap: 16, borderBottom: '1px solid var(--border)', position: 'relative', zIndex: 10 }}>
        <Link to="/dashboard" style={{ color: 'rgba(255,255,255,0.6)', display: 'flex' }}><ArrowLeft size={20} /></Link>
        <div>
          <h1 style={{ fontFamily: 'Outfit,sans-serif', fontWeight: 700, fontSize: '1.1rem' }}>Create Companion</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>Step {step + 1} of {STEPS.length}</p>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          {STEPS.map((s, i) => (
            <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: i < step ? 'linear-gradient(135deg,#8B5CF6,#EC4899)' : i === step ? 'rgba(139,92,246,0.25)' : 'rgba(255,255,255,0.06)', border: i === step ? '2px solid #8B5CF6' : i < step ? 'none' : '2px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 700, color: i <= step ? 'white' : 'var(--text-faint)' }}>
                {i < step ? <Check size={12} /> : i + 1}
              </div>
              {i < STEPS.length - 1 && <div style={{ width: 20, height: 2, background: i < step ? 'linear-gradient(90deg,#8B5CF6,#EC4899)' : 'rgba(255,255,255,0.08)', borderRadius: 99 }} />}
            </div>
          ))}
        </div>
      </div>

      <div style={{ flex: 1, padding: '40px 24px', display: 'flex', justifyContent: 'center', position: 'relative', zIndex: 10 }}>
        <div style={{ width: '100%', maxWidth: 600 }}>
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.3 }}>

              {step === 0 && (
                <div>
                  <h2 style={{ fontFamily: 'Outfit,sans-serif', fontWeight: 800, fontSize: '1.8rem', marginBottom: 8 }}>Give them an identity</h2>
                  <p style={{ color: 'var(--text-muted)', marginBottom: 36 }}>A name and avatar for your companion</p>

                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 12, textTransform: 'uppercase' }}>Avatar Image</label>
                  <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 28 }}>
                    <div style={{ width: 80, height: 80, borderRadius: 20, background: 'var(--bg-overlay)', border: '2px dashed var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' }}>
                      {config.avatar ? (
                        <>
                          <img src={URL.createObjectURL(config.avatar)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
                          <button onClick={() => set('avatar', null)} style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,0.6)', border: 'none', borderRadius: '50%', width: 20, height: 20, color: 'white', cursor: 'pointer' }}><X size={12} /></button>
                        </>
                      ) : (
                        <ImageIcon size={24} style={{ opacity: 0.3 }} />
                      )}
                      <input type="file" accept="image/*" onChange={e => set('avatar', e.target.files?.[0] || null)} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} />
                    </div>
                    <div>
                      <p style={{ fontSize: '0.85rem', fontWeight: 600 }}>Upload custom photo</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-faint)' }}>Square image, max 5MB</p>
                    </div>
                  </div>

                  {!config.avatar && (
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 28 }}>
                      {EMOJIS.map(e => (
                        <button key={e} onClick={() => set('emoji', e)} style={{ width: 48, height: 48, borderRadius: 14, background: config.emoji === e ? 'rgba(139,92,246,0.25)' : 'rgba(255,255,255,0.04)', border: `2px solid ${config.emoji === e ? '#8B5CF6' : 'var(--border)'}`, fontSize: '1.4rem', cursor: 'pointer' }}>{e}</button>
                      ))}
                    </div>
                  )}

                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase' }}>Name *</label>
                  <input type="text" value={config.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Luna, Zara, Atlas..." className="input" style={{ fontSize: '1.1rem', marginBottom: 24 }} maxLength={30} />

                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase' }}>Backstory</label>
                  <textarea value={config.backstory} onChange={e => set('backstory', e.target.value)} placeholder="Interests, quirks, history..." rows={3} style={{ width: '100%', padding: '14px 18px', background: 'var(--bg-overlay)', border: '1px solid var(--border)', borderRadius: 14, color: 'var(--text)', outline: 'none', marginBottom: 24 }} />

                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase' }}>First Message</label>
                  <input type="text" value={config.firstMessage} onChange={e => set('firstMessage', e.target.value)} placeholder="What should the bot say first?" className="input" style={{ marginBottom: 24 }} />

                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase' }}>Tags</label>
                  <input type="text" value={config.tags} onChange={e => set('tags', e.target.value)} placeholder="e.g. friendly, witty, caring (comma separated)" className="input" style={{ marginBottom: 24 }} />

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 10 }}>
                    <button onClick={() => set('isPublic', !config.isPublic)} style={{ width: 44, height: 24, borderRadius: 99, background: config.isPublic ? 'linear-gradient(135deg,#8B5CF6,#EC4899)' : 'rgba(255,255,255,0.1)', border: 'none', cursor: 'pointer', position: 'relative' }}>
                      <motion.div animate={{ x: config.isPublic ? 20 : 2 }} style={{ position: 'absolute', top: 2, width: 20, height: 20, borderRadius: '50%', background: 'white' }} />
                    </button>
                    <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Public Marketplace</span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 16 }}>
                    <button onClick={() => !isUserUnderage && set('isNSFW', !config.isNSFW)} disabled={isUserUnderage} style={{ width: 44, height: 24, borderRadius: 99, background: config.isNSFW ? 'rgba(239, 68, 68, 0.4)' : 'rgba(255,255,255,0.1)', border: config.isNSFW ? '1px solid #EF4444' : 'none', cursor: isUserUnderage ? 'not-allowed' : 'pointer', position: 'relative', opacity: isUserUnderage ? 0.5 : 1 }}>
                      <motion.div animate={{ x: config.isNSFW ? 20 : 2 }} style={{ position: 'absolute', top: 2, width: 20, height: 20, borderRadius: '50%', background: config.isNSFW ? '#EF4444' : 'white' }} />
                    </button>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '0.9rem', color: isUserUnderage ? 'var(--text-faint)' : (config.isNSFW ? '#EF4444' : 'var(--text-muted)') }}>NSFW / Mature (18+)</span>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-faint)' }}>{isUserUnderage ? 'Disabled for users under 18' : 'Allows spicy conversations'}</span>
                    </div>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
                  <h2 style={{ fontFamily: 'Outfit,sans-serif', fontWeight: 800, fontSize: '1.8rem' }}>Define their essence</h2>
                  
                  <div style={{ padding: 24, background: 'var(--bg-overlay)', borderRadius: 18, border: '1px solid var(--border)' }}>
                    <h3 style={{ marginBottom: 20, fontSize: '1rem', fontWeight: 700 }}>Core Traits</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                      <Slider label="Warmth" value={config.warmth} onChange={v => set('warmth', v)} color="#8B5CF6" />
                      <Slider label="Playfulness" value={config.playfulness} onChange={v => set('playfulness', v)} color="#F59E0B" />
                      <Slider label="Depth" value={config.depth} onChange={v => set('depth', v)} color="#06B6D4" />
                      <Slider label="Flirtiness" value={config.flirtiness} onChange={v => set('flirtiness', v)} color="#EC4899" />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 12, textTransform: 'uppercase' }}>Communication Style</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      {styles.map(s => (
                        <motion.button key={s.id} onClick={() => set('style', s.id)} style={{ padding: '16px', borderRadius: 16, background: config.style === s.id ? 'rgba(139,92,246,0.12)' : 'rgba(255,255,255,0.04)', border: `2px solid ${config.style === s.id ? '#8B5CF6' : 'var(--border)'}`, cursor: 'pointer', textAlign: 'left' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}><span style={{ fontSize: '1.4rem' }}>{s.emoji}</span>{config.style === s.id && <Check size={14} color="#8B5CF6" />}</div>
                          <div style={{ fontWeight: 700, color: config.style === s.id ? '#A78BFA' : 'var(--text)', fontSize: '0.9rem' }}>{s.label}</div>
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 12, textTransform: 'uppercase' }}>Voice</label>
                    <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
                      {['system', 'openai', 'elevenlabs'].map(p => (
                        <button key={p} onClick={() => set('voice_provider', p)} style={{ flex: 1, padding: '10px', borderRadius: 10, background: config.voice_provider === p ? 'rgba(139,92,246,0.2)' : 'rgba(255,255,255,0.05)', border: `1px solid ${config.voice_provider === p ? '#8B5CF6' : 'var(--border)'}`, color: 'white', cursor: 'pointer', fontSize: '0.8rem', textTransform: 'capitalize' }}>{p}</button>
                      ))}
                    </div>
                    <button onClick={() => setShowVoiceList(!showVoiceList)} style={{ width: '100%', padding: '14px 18px', background: 'var(--bg-overlay)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--text)', textAlign: 'left', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
                      <span style={{ fontSize: '0.9rem' }}>{config.voice_id || 'Select Voice'}</span>
                      <ChevronDown size={18} style={{ opacity: 0.5, transform: showVoiceList ? 'rotate(180deg)' : 'none' }} />
                    </button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div>
                  <h2 style={{ fontFamily: 'Outfit,sans-serif', fontWeight: 800, fontSize: '1.8rem', marginBottom: 8 }}>Meet {config.name} âœ¨</h2>
                  <div className="glass" style={{ borderRadius: 24, padding: 32, border: '1px solid rgba(139,92,246,0.3)', background: 'linear-gradient(135deg, rgba(139,92,246,0.08), transparent)', marginBottom: 24 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 24 }}>
                      <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'var(--primary-gradient)', border: '3px solid rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem', overflow: 'hidden' }}>
                        {config.avatar ? <img src={URL.createObjectURL(config.avatar)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" /> : config.emoji}
                      </div>
                      <div>
                        <h3 style={{ fontWeight: 800, fontSize: '1.4rem' }}>{config.name}</h3>
                        <span style={{ padding: '4px 12px', borderRadius: 999, background: 'rgba(139,92,246,0.2)', color: '#A78BFA', fontSize: '0.78rem', fontWeight: 700 }}>Custom Bot</span>
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      {[{ label: 'Style', value: config.style }, { label: 'Warmth', value: `${config.warmth}%` }, { label: 'Depth', value: `${config.depth}%` }].map(item => (
                        <div key={item.label} style={{ padding: '10px 14px', background: 'var(--bg-overlay)', borderRadius: 10 }}>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-faint)', textTransform: 'uppercase' }}>{item.label}</div>
                          <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{item.value}</div>
                        </div>
                      ))}
                      <div style={{ padding: '10px 14px', background: 'var(--bg-overlay)', borderRadius: 10, gridColumn: 'span 2' }}>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-faint)', textTransform: 'uppercase' }}>First Message</div>
                        <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#A78BFA' }}>"{config.firstMessage || 'Hello there!'}"</div>
                      </div>
                      {config.tags && (
                        <div style={{ padding: '10px 14px', background: 'var(--bg-overlay)', borderRadius: 10, gridColumn: 'span 2' }}>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-faint)', textTransform: 'uppercase' }}>Tags</div>
                          <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-muted)' }}>{config.tags}</div>
                        </div>
                      )}
                    </div>
                  </div>
                  <button onClick={handleCreate} disabled={loading} className="btn-primary" style={{ width: '100%', padding: '16px', fontSize: '1rem', opacity: loading ? 0.7 : 1 }}>
                    {loading ? 'Creating...' : <><Sparkles size={18} /> Create Companion</>}
                  </button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {step < 2 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 36 }}>
              <button onClick={() => setStep(s => s - 1)} disabled={step === 0} className="btn-ghost" style={{ opacity: step === 0 ? 0.3 : 1 }}>Back</button>
              <button onClick={() => setStep(s => s + 1)} disabled={!canNext} className="btn-primary">Next</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

