import { useState, useRef, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, Send, Mic, MicOff, Volume2, VolumeX, MoreVertical, Heart, SmilePlus, Phone, Trash2, Edit2, Check as CheckIcon, X, MessageCircle, Flame, Sparkles } from 'lucide-react'

import { socket } from '../lib/socket'
import { useAuthStore } from '../store/authStore'
import { useCompanionStore } from '../store/companionStore'
import api from '../lib/api'
import { toast } from 'react-toastify'
import ConfirmationModal from '../components/ConfirmationModal'

interface Message { 
  id: string; 
  role: 'user' | 'assistant'; 
  content: string; 
  time: string; 
  mood_detected?: string;
  reply_to_id?: string | null;
  isNudge?: boolean;
}

const EMOJIS = ['â¤ï¸', 'âœ¨', 'ðŸ”¥', 'ðŸ˜Š', 'ðŸ˜‚', 'ðŸ˜˜', 'ðŸ¥º', 'ðŸ˜', 'ðŸ¥°', 'ðŸ‘€', 'ðŸ’€', 'ðŸ’¯', 'ðŸŒ¸', 'ðŸ§¸', 'ðŸŒ™', 'ðŸ¦‹', 'âš¡', 'ðŸŒˆ', 'ðŸ­', 'ðŸŽ€']

export default function Chat() {
  const { botId } = useParams<{ botId: string }>()
  const navigate = useNavigate()
  const user = useAuthStore(state => state.user)
  const { currentCompanion: bot, fetchOne } = useCompanionStore()
  
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [voiceInput, setVoiceInput] = useState(false)
  const [voiceOutput, setVoiceOutput] = useState(false)
  const [mood, setMood] = useState('neutral')
  const [showMenu, setShowMenu] = useState(false)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null)
  const [editContent, setEditContent] = useState('')
  const [isCalling, setIsCalling] = useState(false)
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null)
  const [replyingTo, setReplyingTo] = useState<Message | null>(null)
  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    type: 'danger' | 'info';
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    type: 'info'
  })
  
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const nudgeTimerRef = useRef<NodeJS.Timeout | null>(null)
  const recognitionRef = useRef<any>(null)

  // â”€â”€ Inactivity Nudge Logic (Realistic boyfriend/friend timing) â”€â”€
  const resetNudgeTimer = () => {
    if (nudgeTimerRef.current) clearTimeout(nudgeTimerRef.current)
    
    // Realistic follow-up timing like a real person would text
    const delays = [
      3 * 60 * 60 * 1000,   // Level 1: 3 hours â€” casual check-in
      8 * 60 * 60 * 1000,   // Level 2: 8 hours â€” "missing you" follow-up
      24 * 60 * 60 * 1000,  // Level 3: 24 hours â€” next day message
    ]
    
    const triggerNudge = (index: number) => {
      nudgeTimerRef.current = setTimeout(() => {
        if (messages.length > 0) {
          // Only nudge if the user hasn't replied (last msg is from bot or a previous nudge)
          const lastMsg = messages[messages.length - 1]
          if (lastMsg && lastMsg.role === 'assistant') {
            socket.emit('request_nudge', { 
              companionId: botId, 
              userId: user?.id, 
              companion: bot,
              nudgeLevel: index + 1 // 1=3h, 2=8h, 3=24h
            })
            // Schedule next nudge level if available
            if (index < delays.length - 1) {
              triggerNudge(index + 1)
            }
          }
        }
      }, delays[index])
    }

    triggerNudge(0)
  }

  useEffect(() => {
    resetNudgeTimer()
    return () => {
      if (nudgeTimerRef.current) clearTimeout(nudgeTimerRef.current)
    }
  }, [messages])

  // 1. Fetch Bot Details and History
  useEffect(() => {
    if (botId) {
      fetchOne(botId)
      api.get(`/chat/${botId}/history`).then(res => {
        setMessages(res.data.map((m: any) => ({
          ...m,
          time: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        })))
      })

      // Socket Setup
      socket.connect()
      socket.emit('join_room', { companionId: botId, userId: user?.id })

      socket.on('receive_message', (msg) => {
        setMessages(prev => [...prev, {
          ...msg,
          time: new Date(msg.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }])
        if (msg.mood) setMood(msg.mood)
        
        // TTS if enabled
        if (voiceOutput || isCalling) {
          // If we are in a call and were listening, stop listening to speak
          if (isCalling && voiceInput) {
            toggleVoiceInput();
          }

          speakMessage(msg.content, () => {
            // After AI finishes speaking, if in a call, start listening again
            if (isCalling) {
              setTimeout(() => {
                toggleVoiceInput();
              }, 300);
            }
          })
        }
      })

      socket.on('typing', ({ isTyping }) => setIsTyping(isTyping))
      socket.on('mood_update', ({ mood }) => setMood(mood))
      
      socket.on('message_saved', ({ tempId, realId }) => {
        setMessages(prev => prev.map(m => m.id === tempId ? { ...m, id: realId } : m))
      })

      return () => {
        socket.off('receive_message')
        socket.off('typing')
        socket.off('mood_update')
        socket.off('message_saved')
        socket.disconnect()
      }
    }
  }, [botId, user?.id])

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, isTyping])

  if (!bot) return null

  const color = bot.personality_mode === 'flirty' ? '#EC4899' : bot.personality_mode === 'emotional' ? '#8B5CF6' : bot.personality_mode === 'intellectual' ? '#06B6D4' : '#10B981'

  const sendMessage = (text: string) => {
    if (!text.trim() || !user) return
    
    const tempId = Date.now().toString()
    // Optimistic Update
    const userMsg: Message = { 
      id: tempId, 
      role: 'user', 
      content: text, 
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      reply_to_id: replyingTo?.id
    }
    setMessages(prev => [...prev, userMsg])
    setInput('')

    // Emit via Socket
    socket.emit('send_message', {
      companionId: botId,
      userId: user.id,
      content: text,
      companion: bot,
      tempId,
      replyToId: replyingTo?.id
    })
    setReplyingTo(null)
  }

  const startCall = () => {
    setIsCalling(true)
    setVoiceOutput(true)
    // Small delay to ensure overlay is rendered
    setTimeout(() => {
      if (!voiceInput) toggleVoiceInput()
    }, 500)
  }

  const endCall = () => {
    setIsCalling(false)
    if (voiceInput) toggleVoiceInput()
    if (mediaRecorder) mediaRecorder.stop()
    window.speechSynthesis.cancel()
  }

  const toggleVoiceInput = () => {
    if (voiceInput) {
      if (mediaRecorder) {
        mediaRecorder.stop()
        setMediaRecorder(null)
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop()
        recognitionRef.current = null
      }
      setVoiceInput(false)
      return
    }

    setVoiceInput(true)
    
    // If ElevenLabs is enabled, use High-Precision STT (Server Side)
    // Actually, checking bot.voice_provider is better here
    if (bot.voice_provider === 'elevenlabs' && navigator.mediaDevices) {
      navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
        const recorder = new MediaRecorder(stream)
        const chunks: Blob[] = []
        
        recorder.ondataavailable = (e) => chunks.push(e.data)
        recorder.onstop = async () => {
          const blob = new Blob(chunks, { type: 'audio/webm' })
          const formData = new FormData()
          formData.append('audio', blob)
          
          try {
            const res = await api.post('/voice/stt', formData)
            if (res.data.text) {
              setInput(res.data.text)
              sendMessage(res.data.text)
            }
          } catch (err) {
            console.error('STT failed, falling back to browser STT')
            startBrowserSTT()
          } finally {
            stream.getTracks().forEach(t => t.stop())
          }
        }
        
        setMediaRecorder(recorder)
        recorder.start()
      }).catch(() => {
        toast.error('Microphone access denied')
        setVoiceInput(false)
      })
    } else {
      startBrowserSTT()
    }
  }

  const startBrowserSTT = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) {
      toast.error('Voice recognition not supported in this browser')
      setVoiceInput(false)
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = 'en-US'
    recognition.continuous = false
    recognition.interimResults = false

    recognition.onresult = (event: any) => {
      const text = event.results[0][0].transcript
      if (text) {
        setInput(text)
        sendMessage(text)
      }
    }

    recognition.onerror = (event: any) => {
      console.error('Browser STT Error:', event.error)
      setVoiceInput(false)
    }
    
    recognition.onend = () => {
      setVoiceInput(false)
      recognitionRef.current = null
    }

    recognitionRef.current = recognition
    recognition.start()
  }
  
  const clearChat = async () => {
    setConfirmConfig({
      isOpen: true,
      title: 'Clear Chat History',
      message: 'Are you sure you want to clear all messages? This action cannot be undone.',
      type: 'danger',
      onConfirm: async () => {
        try {
          await api.delete(`/chat/${botId}/history`)
          setMessages([])
          setShowMenu(false)
          toast.success('Chat history cleared')
        } catch (err) {
          toast.error('Failed to clear chat')
        }
      }
    })
  }

  const deleteBot = async () => {
    setConfirmConfig({
      isOpen: true,
      title: `Delete ${bot.name}`,
      message: `Are you sure you want to delete ${bot.name}? This will remove all chat history and settings forever.`,
      type: 'danger',
      onConfirm: async () => {
        try {
          await useCompanionStore.getState().deleteCompanion(bot.id)
          toast.success('Companion deleted')
          navigate('/dashboard')
        } catch (err) {
          toast.error('Failed to delete companion')
        }
      }
    })
  }

  const deleteMessage = async (msgId: string) => {
    try {
      await api.delete(`/chat/message/${msgId}`)
      setMessages(prev => prev.filter(m => m.id !== msgId))
    } catch (err) {
      toast.error('Failed to delete message')
    }
  }

  const startEdit = (msg: Message) => {
    setEditingMessageId(msg.id)
    setEditContent(msg.content)
  }

  const saveEdit = async () => {
    if (!editingMessageId) return
    try {
      await api.patch(`/chat/message/${editingMessageId}`, { content: editContent })
      setMessages(prev => prev.map(m => m.id === editingMessageId ? { ...m, content: editContent } : m))
      setEditingMessageId(null)
    } catch (err) {
      toast.error('Failed to update message')
    }
  }

  const speakMessage = (content: string, onEnded?: () => void) => {
    if (!('speechSynthesis' in window)) return;
    
    if ((bot.voice_provider === 'elevenlabs' || bot.voice_provider === 'openai') && bot.voice_id) {
      api.post('/voice/tts', { 
        text: content, 
        voiceId: bot.voice_id,
        voiceProvider: bot.voice_provider,
        stability: bot.voice_stability,
        similarity: bot.voice_similarity
      }, { responseType: 'blob' }).then(res => {
        const url = URL.createObjectURL(res.data)
        const audio = new Audio(url)
        audio.onended = () => {
          URL.revokeObjectURL(url)
          if (onEnded) onEnded()
        }
        audio.play().catch(e => {
          console.error('Audio play failed:', e)
          if (onEnded) onEnded()
        })
      }).catch(err => {
        console.error('TTS Request failed:', err)
        if (onEnded) onEnded()
      })
    } else {
      const utt = new SpeechSynthesisUtterance(content)
      utt.rate = bot.voice_rate || 0.95
      utt.pitch = bot.voice_pitch || 1.0
      if (bot.voice_id) {
        const voices = window.speechSynthesis.getVoices()
        const selectedVoice = voices.find(v => v.voiceURI === bot.voice_id)
        if (selectedVoice) utt.voice = selectedVoice
      }
      utt.onend = () => {
        if (onEnded) onEnded()
      }
      window.speechSynthesis.speak(utt)
    }
  }

  const getMoodColor = () => {
    switch (mood) {
      case 'happy': return '#10B981'
      case 'sad': return '#6366F1'
      case 'angry': return '#EF4444'
      case 'flirty': return '#EC4899'
      case 'excited': return '#F59E0B'
      default: return color
    }
  }



  return (
    <div style={{ 
      height: '100vh', 
      background: bot.chat_background_url ? `url(${bot.chat_background_url}) center/cover no-repeat` : 'var(--bg)', 
      display: 'flex', 
      flexDirection: 'column', 
      position: 'relative', 
      overflow: 'hidden' 
    }}>
      {bot.chat_background_url && (
        <div style={{ position: 'absolute', inset: 0, background: 'var(--bg-card)', backdropFilter: 'blur(2px)', zIndex: 0 }} />
      )}
      
      <div className="glow-orb" style={{ width: 500, height: 500, background: `${color}10`, top: '-20%', right: '-10%', transition: 'background 0.8s', zIndex: 0 }} />
      <div className="glass chat-header" style={{ position: 'sticky', top: 0, zIndex: 100, padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 16, borderBottom: '1px solid var(--border)', borderRadius: 0, background: 'var(--bg-card)', backdropFilter: 'blur(20px)' }}>
        <Link to="/dashboard" style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>
          <ArrowLeft size={20} />
        </Link>
        <div style={{ position: 'relative', width: 44, height: 44 }}>
          <motion.div 
            animate={bot.is_3d ? { 
              y: [0, -5, 0],
              rotateY: [0, 10, -10, 0],
              scale: [1, 1.02, 1]
            } : {}}
            transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
            style={{ width: 44, height: 44, borderRadius: '50%', background: `radial-gradient(circle, ${color}60, ${color}25)`, border: `2px solid ${color}40`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', boxShadow: `0 0 20px ${color}20`, overflow: 'hidden' }}
          >
            {bot.image_url ? <img src={bot.image_url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" /> : bot.emoji}
          </motion.div>
          <div style={{ position: 'absolute', bottom: 2, right: 2, width: 10, height: 10, borderRadius: '50%', background: '#10B981', border: '2px solid var(--bg)' }} />
        </div>

        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontWeight: 700, fontSize: '1rem' }}>{bot.name}</h2>
            <span className="chat-avatar-text" style={{ padding: '2px 8px', borderRadius: 999, background: `${color}18`, color: color, fontSize: '0.68rem', fontWeight: 700 }}>{bot.personality_mode}</span>
            {bot.is_nsfw && <span style={{ padding: '2px 6px', borderRadius: 4, background: '#EF444420', color: '#EF4444', fontSize: '0.6rem', fontWeight: 800, border: '1px solid #EF444440' }}>18+</span>}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: getMoodColor() }} />
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              {isTyping ? 'typing...' : `feeling ${mood} âœ¨`}
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={startCall} title="Start Call" style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--bg-overlay)', border: '1px solid var(--border)', color: 'var(--primary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-overlay-hover)'} onMouseLeave={e => e.currentTarget.style.background = 'var(--bg-overlay)'}>
            <Phone size={15} />
          </button>
          <button onClick={() => setVoiceOutput(v => !v)} title={voiceOutput ? 'Mute voice' : 'Enable voice'} style={{ width: 36, height: 36, borderRadius: 10, background: voiceOutput ? `${color}20` : 'rgba(255,255,255,0.05)', border: `1px solid ${voiceOutput ? color + '40' : 'var(--border)'}`, color: voiceOutput ? color : 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {voiceOutput ? <Volume2 size={15} /> : <Volume2 size={15} style={{ opacity: 0.4 }} />}
          </button>
          <div style={{ position: 'relative' }}>
            <button onClick={() => setShowMenu(!showMenu)} style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--bg-overlay)', border: '1px solid var(--border)', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <MoreVertical size={15} />
            </button>
            <AnimatePresence>
              {showMenu && (
                <motion.div initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} style={{ position: 'absolute', top: '100%', right: 0, marginTop: 8, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 8, minWidth: 160, boxShadow: '0 10px 30px rgba(0,0,0,0.5)', zIndex: 100 }}>
                  <button onClick={async () => {
                    try {
                      await api.patch(`/companions/${botId}`, { is_nsfw: !bot.is_nsfw })
                      fetchOne(botId!)
                      toast.success(`NSFW mode ${!bot.is_nsfw ? 'enabled' : 'disabled'}`)
                      setShowMenu(false)
                    } catch {
                      toast.error('Failed to update NSFW mode')
                    }
                  }} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, background: 'transparent', border: 'none', color: 'var(--text)', fontSize: '0.85rem', textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--border)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Flame size={14} color={bot.is_nsfw ? '#EF4444' : 'var(--text-faint)'} /> 
                      <span>NSFW Mode</span>
                    </div>
                    <div style={{ width: 34, height: 18, borderRadius: 99, background: bot.is_nsfw ? '#EF4444' : 'rgba(255,255,255,0.1)', position: 'relative', transition: 'all 0.3s' }}>
                      <div style={{ position: 'absolute', top: 2, left: bot.is_nsfw ? 18 : 2, width: 14, height: 14, borderRadius: '50%', background: 'white', transition: 'all 0.3s' }} />
                    </div>
                  </button>
                  <button onClick={clearChat} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, background: 'transparent', border: 'none', color: 'var(--text)', fontSize: '0.85rem', textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10 }} onMouseEnter={e => e.currentTarget.style.background = 'var(--border)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <Trash2 size={14} /> Clear Chat
                  </button>
                  <button onClick={deleteBot} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, background: 'transparent', border: 'none', color: '#EF4444', fontSize: '0.85rem', textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10 }} onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.1)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <Trash2 size={14} /> Delete Bot
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
      <div className="no-scrollbar" style={{ flex: 1, overflowY: 'auto', padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 780, width: '100%', margin: '0 auto' }}>
        <AnimatePresence initial={false}>
          {messages.map(msg => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3 }}
              style={{ display: 'flex', flexDirection: msg.role === 'user' ? 'row-reverse' : 'row', alignItems: 'flex-end', gap: 10 }}
            >
              {msg.role === 'assistant' && (
                <div style={{ width: 34, height: 34, borderRadius: '50%', background: `radial-gradient(circle, ${color}60, ${color}25)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', flexShrink: 0, overflow: 'hidden' }}>
                  {bot.image_url ? <img src={bot.image_url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" /> : bot.emoji}
                </div>
              )}

              <div style={{ maxWidth: '75%', position: 'relative', group: 'true' }} className="message-container">
                {editingMessageId === msg.id ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <textarea value={editContent} onChange={e => setEditContent(e.target.value)} style={{ width: '100%', minWidth: 200, padding: 12, borderRadius: 12, background: 'var(--bg-overlay)', border: '1px solid #8B5CF6', color: 'var(--text)', fontSize: '0.93rem', outline: 'none' }} />
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button onClick={() => setEditingMessageId(null)} style={{ padding: '4px 8px', borderRadius: 6, background: 'var(--bg-overlay)', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={14} /></button>
                      <button onClick={saveEdit} style={{ padding: '4px 8px', borderRadius: 6, background: '#8B5CF6', border: 'none', color: 'white', cursor: 'pointer' }}><CheckIcon size={14} /></button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div style={{
                      padding: '12px 18px',
                      borderRadius: msg.role === 'user' ? '20px 20px 4px 20px' : '20px 20px 20px 4px',
                      background: msg.role === 'user'
                        ? `linear-gradient(135deg, ${color}, ${color}cc)`
                        : 'rgba(255,255,255,0.06)',
                      border: msg.role === 'assistant' ? '1px solid var(--border)' : 'none',
                      color: 'var(--text)',
                      fontSize: '0.93rem',
                      lineHeight: 1.6,
                      backdropFilter: msg.role === 'assistant' ? 'blur(10px)' : 'none',
                      position: 'relative'
                    }}>
                      {msg.isNudge && (
                        <div style={{ position: 'absolute', top: -8, right: -8, background: '#F59E0B', borderRadius: '50%', width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 10px #F59E0B80', border: '2px solid var(--bg)' }}>
                          <Sparkles size={10} color="white" />
                        </div>
                      )}
                      {msg.reply_to_id && (
                        <div style={{ 
                          background: 'var(--bg-overlay)', 
                          borderLeft: `3px solid ${color}`, 
                          padding: '6px 10px', 
                          borderRadius: 8, 
                          marginBottom: 8, 
                          fontSize: '0.78rem',
                          color: 'var(--text-muted)',
                          opacity: 0.8
                        }}>
                          <div style={{ fontWeight: 800, color: color, fontSize: '0.65rem', marginBottom: 2 }}>
                            {messages.find(m => m.id === msg.reply_to_id)?.role === 'user' ? 'You' : bot.name}
                          </div>
                          <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {messages.find(m => m.id === msg.reply_to_id)?.content || 'Original message deleted'}
                          </div>
                        </div>
                      )}
                      {msg.content}
                    </div>
                    {msg.role === 'assistant' && (
                      <button 
                        onClick={() => speakMessage(msg.content)} 
                        style={{ background: 'var(--bg-overlay)', border: 'none', borderRadius: 8, padding: '4px 8px', color: color, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, fontSize: '0.75rem', borderLeft: `2px solid ${color}` }}
                      >
                        <Volume2 size={12} /> Play Voice Note
                      </button>
                    )}
                    <div className="msg-actions" style={{ position: 'absolute', top: -20, [msg.role === 'user' ? 'left' : 'right']: 0, display: 'flex', gap: 6, opacity: 0, transition: 'opacity 0.2s' }}>
                      <button onClick={() => setReplyingTo(msg)} style={{ background: 'rgba(0,0,0,0.5)', border: 'none', borderRadius: 4, padding: 4, color: '#A78BFA', cursor: 'pointer' }} title="Reply"><MessageCircle size={12} /></button>
                      <button onClick={() => startEdit(msg)} style={{ background: 'rgba(0,0,0,0.5)', border: 'none', borderRadius: 4, padding: 4, color: 'white', cursor: 'pointer' }}><Edit2 size={12} /></button>
                      <button onClick={() => deleteMessage(msg.id)} style={{ background: 'rgba(0,0,0,0.5)', border: 'none', borderRadius: 4, padding: 4, color: '#EF4444', cursor: 'pointer' }}><Trash2 size={12} /></button>
                    </div>
                  </>
                )}
                <div style={{ fontSize: '0.7rem', color: 'var(--text-faint)', marginTop: 4, textAlign: msg.role === 'user' ? 'right' : 'left', padding: '0 4px' }}>
                  {msg.time}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        <AnimatePresence>
          {isTyping && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ display: 'flex', alignItems: 'flex-end', gap: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: '50%', background: `radial-gradient(circle, ${color}60, ${color}25)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', overflow: 'hidden' }}>
                {bot.image_url ? <img src={bot.image_url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" /> : bot.emoji}
              </div>
              <div style={{ padding: '14px 18px', borderRadius: '20px 20px 20px 4px', background: 'var(--bg-overlay)', border: '1px solid var(--border)', display: 'flex', gap: 5, alignItems: 'center' }}>
                {[0, 1, 2].map(i => (
                  <motion.div key={i} animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.15 }} style={{ width: 7, height: 7, borderRadius: '50%', background: color }} />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={bottomRef} />
      </div>
      <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border)', background: 'var(--bg-card)', backdropFilter: 'blur(20px)', position: 'relative' }}>
        <AnimatePresence>
          {replyingTo && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="glass" style={{ marginBottom: 12, borderRadius: 12, padding: '10px 16px', borderLeft: `4px solid ${color}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-overlay)' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '0.65rem', fontWeight: 800, color: color, textTransform: 'uppercase', marginBottom: 2 }}>
                  Replying to {replyingTo.role === 'user' ? 'yourself' : bot.name}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {replyingTo.content}
                </div>
              </div>
              <button onClick={() => setReplyingTo(null)} style={{ background: 'transparent', border: 'none', color: 'var(--text-faint)', cursor: 'pointer', padding: 4 }}><X size={16} /></button>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {showEmojiPicker && (
            <motion.div 
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              className="glass"
              style={{ position: 'absolute', bottom: '100%', left: 20, marginBottom: 10, padding: 12, display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, zIndex: 100, borderRadius: 16, width: 220 }}
            >
              {EMOJIS.map(e => (
                <button key={e} onClick={() => { setInput(prev => prev + e); setShowEmojiPicker(false) }} style={{ fontSize: '1.2rem', background: 'none', border: 'none', cursor: 'pointer', padding: 5, borderRadius: 8 }} className="emoji-btn">
                  {e}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <div style={{ maxWidth: 780, margin: '0 auto', display: 'flex', gap: 12, alignItems: 'center' }}>
          <button onClick={() => setShowEmojiPicker(!showEmojiPicker)} style={{ width: 42, height: 42, borderRadius: 12, background: showEmojiPicker ? 'rgba(139,92,246,0.15)' : 'rgba(255,255,255,0.05)', border: `1px solid ${showEmojiPicker ? '#8B5CF640' : 'var(--border)'}`, color: showEmojiPicker ? '#A78BFA' : 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <SmilePlus size={18} />
          </button>

          <form onSubmit={e => { e.preventDefault(); sendMessage(input) }} style={{ flex: 1, display: 'flex', gap: 10, alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <input 
                ref={inputRef}
                type="text" 
                value={input} 
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendMessage(input)}
                placeholder={`Message ${bot.name}...`}
                className="input"
                style={{ paddingRight: 50, background: 'var(--bg-overlay)', border: '1px solid var(--border)' }}
              />
              <button 
                type="button"
                onClick={toggleVoiceInput}
                className={voiceInput ? 'animate-pulse-red' : ''}
                style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: voiceInput ? '#EF4444' : 'transparent', border: 'none', color: voiceInput ? 'white' : 'var(--text-faint)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: '50%', transition: 'all 0.3s' }}
              >
                <Mic size={18} />
              </button>
            </div>
            <motion.button
              type="submit"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              disabled={!input.trim()}
              style={{ width: 46, height: 46, borderRadius: 12, background: input.trim() ? `linear-gradient(135deg, ${color}, ${color}cc)` : 'rgba(255,255,255,0.05)', border: 'none', color: 'white', cursor: input.trim() ? 'pointer' : 'default', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'background 0.2s', boxShadow: input.trim() ? `0 4px 20px ${color}50` : 'none' }}
            >
              <Send size={18} />
            </motion.button>
          </form>

          <motion.button
            onClick={toggleVoiceInput}
            animate={voiceInput ? { scale: [1, 1.1, 1] } : {}}
            transition={{ repeat: voiceInput ? Infinity : 0, duration: 1 }}
            style={{ width: 42, height: 42, borderRadius: 12, background: voiceInput ? `${color}25` : 'rgba(255,255,255,0.05)', border: `1px solid ${voiceInput ? color + '60' : 'var(--border)'}`, color: voiceInput ? color : 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
          >
            {voiceInput ? <MicOff size={18} /> : <Mic size={18} />}
          </motion.button>
        </div>
      </div>
      <AnimatePresence>
        {isCalling && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', inset: 0, background: 'var(--bg)', zIndex: 1000, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 40, textAlign: 'center' }}>
            <div className="glow-orb" style={{ width: 600, height: 600, background: `${color}15`, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }} />
            
            <motion.div animate={{ scale: [1, 1.05, 1], boxShadow: [`0 0 40px ${color}30`, `0 0 80px ${color}60`, `0 0 40px ${color}30`] }} transition={{ repeat: Infinity, duration: 3 }} style={{ width: 160, height: 160, borderRadius: '50%', background: `radial-gradient(circle, ${color}70, ${color}30)`, border: `4px solid ${color}60`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '4rem', marginBottom: 40, overflow: 'hidden', position: 'relative' }}>
              {bot.image_url ? <img src={bot.image_url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" /> : bot.emoji}
            </motion.div>

            <h2 style={{ fontSize: '2.5rem', fontWeight: 900, fontFamily: 'Outfit,sans-serif', marginBottom: 12, color: 'var(--text)' }}>{bot.name}</h2>
            <p style={{ color: color, fontWeight: 700, fontSize: '1.1rem', marginBottom: 60, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              {isTyping ? 'Thinking...' : voiceInput ? 'Listening...' : 'Speaking...'}
            </p>

            <div style={{ display: 'flex', gap: 30 }}>
              <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={endCall} style={{ width: 70, height: 70, borderRadius: '50%', background: '#EF4444', border: 'none', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 30px rgba(239,68,68,0.4)' }}>
                <Phone size={30} style={{ transform: 'rotate(135deg)' }} />
              </motion.button>
              
              <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={toggleVoiceInput} style={{ width: 70, height: 70, borderRadius: '50%', background: voiceInput ? color : 'rgba(255,255,255,0.1)', border: 'none', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: voiceInput ? `0 10px 30px ${color}40` : 'none' }}>
                {voiceInput ? <MicOff size={30} /> : <Mic size={30} />}
              </motion.button>
            </div>

            <div style={{ position: 'absolute', bottom: 60, width: '100%', maxWidth: 500, padding: '0 20px' }}>
              <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', fontStyle: 'italic' }}>
                {messages[messages.length - 1]?.content || 'Connected'}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <ConfirmationModal
        isOpen={confirmConfig.isOpen}
        onClose={() => setConfirmConfig(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmConfig.onConfirm}
        title={confirmConfig.title}
        message={confirmConfig.message}
        type={confirmConfig.type}
        confirmText={confirmConfig.type === 'danger' ? 'Delete' : 'Confirm'}
      />
    </div>
  )
}

