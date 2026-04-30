import { useState, useRef, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, Send, Mic, MicOff, Volume2, VolumeX, MoreVertical, Heart, SmilePlus, Phone, Trash2, Edit2, Check as CheckIcon, X, MessageCircle, Users } from 'lucide-react'

import { socket } from '../lib/socket'
import { useAuthStore } from '../store/authStore'
import api from '../lib/api'
import { toast } from 'react-toastify'
import ConfirmationModal from '../components/ConfirmationModal'

interface Message { 
  id: string; 
  role: 'user' | 'assistant'; 
  content: string; 
  time: string; 
  companion_id?: string;
  companion?: { name: string; emoji: string; image_url: string; personality_mode?: string }
}

const EMOJIS = ['â¤ï¸', 'âœ¨', 'ðŸ”¥', 'ðŸ˜Š', 'ðŸ˜‚', 'ðŸ˜˜', 'ðŸ¥º', 'ðŸ˜', 'ðŸ¥°', 'ðŸ‘€', 'ðŸ’€', 'ðŸ’¯', 'ðŸŒ¸', 'ðŸ§¸', 'ðŸŒ™', 'ðŸ¦‹', 'âš¡', 'ðŸŒˆ', 'ðŸ­', 'ðŸŽ€']

export default function GroupChat() {
  const { roomId } = useParams<{ roomId: string }>()
  const navigate = useNavigate()
  const user = useAuthStore(state => state.user)
  
  const [room, setRoom] = useState<any>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [typingBots, setTypingBots] = useState<string[]>([])
  const [voiceInput, setVoiceInput] = useState(false)
  const [voiceOutput, setVoiceOutput] = useState(false)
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
  const recognitionRef = useRef<any>(null)
  const color = '#8B5CF6' // Premium Group Theme

  useEffect(() => {
    if (roomId) {
      // Fetch Room Details
      api.get(`/rooms`).then(res => {
        const found = res.data.find((r: any) => r.id === roomId)
        if (found) setRoom(found)
      })

      // Fetch History
      api.get(`/rooms/${roomId}/messages`).then(res => {
        setMessages(res.data.map((m: any) => ({
          ...m,
          time: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        })))
      })

      socket.connect()
      socket.emit('join_group', { roomId })

      socket.on('receive_message', (msg) => {
        setMessages(prev => [...prev, {
          ...msg,
          time: new Date(msg.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }])

        // TTS if enabled
        if (voiceOutput || isCalling) {
          // If in a call and recording, stop recording to speak
          if (isCalling && voiceInput) {
            toggleVoiceInput();
          }

          speakMessage(msg.content, msg.companion_id, () => {
            // Automatically resume listening if in a call
            if (isCalling) {
              setTimeout(() => {
                toggleVoiceInput();
              }, 300);
            }
          })
        }
      })

      socket.on('typing', ({ companionId, isTyping }) => {
        setTypingBots(prev => isTyping ? [...new Set([...prev, companionId])] : prev.filter(id => id !== companionId))
      })

      return () => {
        socket.off('receive_message')
        socket.off('typing')
      }
    }
  }, [roomId])

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, typingBots])

  const sendMessage = (text: string) => {
    if (!text.trim() || !user || !roomId) return
    
    const tempId = Date.now().toString()
    const userMsg: Message = { 
      id: tempId, 
      role: 'user', 
      content: text, 
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      reply_to_id: replyingTo?.id
    }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    socket.emit('send_group_message', { roomId, userId: user.id, content: text, tempId, replyToId: replyingTo?.id })
    setReplyingTo(null)
  }

  const speakMessage = (content: string, companionId?: string, onEnded?: () => void) => {
    if (!('speechSynthesis' in window)) return;
    const bot = participants.find((p: any) => p.companion_id === companionId)?.companion
    
    if (bot && (bot.voice_provider === 'elevenlabs' || bot.voice_provider === 'openai') && bot.voice_id) {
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
      }).catch(() => {
        if (onEnded) onEnded()
      })
    } else {
      const utt = new SpeechSynthesisUtterance(content)
      utt.rate = 0.95
      utt.onend = () => {
        if (onEnded) onEnded()
      }
      window.speechSynthesis.speak(utt)
    }
  }

  const startCall = () => {
    setIsCalling(true)
    setVoiceOutput(true)
    setTimeout(() => { if (!voiceInput) toggleVoiceInput() }, 500)
  }

  const endCall = () => {
    setIsCalling(false)
    if (voiceInput) toggleVoiceInput()
    if (mediaRecorder) mediaRecorder.stop()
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
    
    // Always attempt server-side STT first if we have mediaDevices
    if (navigator.mediaDevices) {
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
      title: 'Clear Group History',
      message: 'Are you sure you want to clear all messages in this group? This cannot be undone.',
      type: 'danger',
      onConfirm: async () => {
        try {
          await api.delete(`/rooms/${roomId}/messages`)
          setMessages([])
          setShowMenu(false)
          toast.success('Group chat cleared')
        } catch (err) {
          toast.error('Failed to clear chat')
        }
      }
    })
  }

  const deleteRoom = async () => {
    setConfirmConfig({
      isOpen: true,
      title: 'Delete Group',
      message: 'Are you sure you want to delete this group? All messages and data will be lost forever.',
      type: 'danger',
      onConfirm: async () => {
        try {
          await api.delete(`/rooms/${roomId}`)
          toast.success('Group deleted')
          navigate('/dashboard')
        } catch (err: any) {
          toast.error(err.response?.data?.error || 'Failed to delete group')
        }
      }
    })
  }

  if (!room) return null

  const participants = room.participants || []

  return (
    <div style={{ height: '100vh', background: 'var(--bg)', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>
      <div className="glow-orb" style={{ width: 500, height: 500, background: `${color}10`, top: '-20%', right: '-10%' }} />
      <div className="glass chat-header" style={{ position: 'sticky', top: 0, zIndex: 100, padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 16, borderBottom: '1px solid var(--border)', borderRadius: 0, background: 'var(--bg-card)', backdropFilter: 'blur(20px)' }}>
        <Link to="/dashboard" style={{ color: 'rgba(255,255,255,0.6)', display: 'flex', alignItems: 'center' }}>
          <ArrowLeft size={20} />
        </Link>
        <div style={{ display: 'flex', position: 'relative', width: 68, height: 44, alignItems: 'center' }}>
          {participants.slice(0, 3).map((p: any, i: number) => {
             const bColor = p.companion?.personality_mode === 'flirty' ? '#EC4899' : '#8B5CF6'
             return (
               <div key={i} style={{ width: 34, height: 34, borderRadius: '50%', background: `radial-gradient(circle, ${bColor}60, ${bColor}25)`, border: '2px solid var(--bg)', position: 'absolute', left: i * 14, zIndex: 10 - i, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', boxShadow: `0 0 15px ${bColor}20` }}>
                 {p.companion?.image_url ? <img src={p.companion.image_url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (p.companion?.emoji || 'âœ¨')}
               </div>
             )
          })}
        </div>

        <div style={{ flex: 1 }}>
          <h2 style={{ fontFamily: 'Outfit,sans-serif', fontWeight: 700, fontSize: '1rem' }}>{room.name}</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#10B981' }} />
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              {typingBots.length > 0 ? 'bots are typing...' : `${participants.length} active`}
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={startCall} title="Start Group Call" style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(139,92,246,0.15)', border: '1px solid rgba(139,92,246,0.3)', color: '#A78BFA', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Phone size={15} />
          </button>
          <button onClick={() => setVoiceOutput(v => !v)} style={{ width: 36, height: 36, borderRadius: 10, background: voiceOutput ? `${color}20` : 'rgba(255,255,255,0.05)', border: `1px solid ${voiceOutput ? color + '40' : 'var(--border)'}`, color: voiceOutput ? color : 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Volume2 size={15} />
          </button>
          <div style={{ position: 'relative' }}>
            <button onClick={() => setShowMenu(!showMenu)} style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--bg-overlay)', border: '1px solid var(--border)', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <MoreVertical size={15} />
            </button>
            <AnimatePresence>
              {showMenu && (
                <motion.div initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} style={{ position: 'absolute', top: '100%', right: 0, marginTop: 8, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 8, minWidth: 160, boxShadow: '0 10px 30px rgba(0,0,0,0.5)', zIndex: 100 }}>
                  <button onClick={clearChat} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, background: 'transparent', border: 'none', color: 'var(--text)', fontSize: '0.85rem', textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10 }} onMouseEnter={e => e.currentTarget.style.background = 'var(--border)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <Trash2 size={14} /> Clear Chat
                  </button>
                  <button onClick={deleteRoom} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, background: 'transparent', border: 'none', color: '#EF4444', fontSize: '0.85rem', textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10 }} onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.1)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <Trash2 size={14} /> Delete Group
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
      <div className="no-scrollbar" style={{ flex: 1, overflowY: 'auto', padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 780, width: '100%', margin: '0 auto' }}>
        <AnimatePresence initial={false}>
          {messages.map(msg => {
            const isMe = msg.role === 'user'
            const botColor = msg.companion?.personality_mode === 'flirty' ? '#EC4899' : '#8B5CF6'
            return (
              <motion.div key={msg.id} initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} style={{ display: 'flex', flexDirection: isMe ? 'row-reverse' : 'row', alignItems: 'flex-end', gap: 10 }}>
                {!isMe && (
                  <div style={{ width: 34, height: 34, borderRadius: '50%', background: `radial-gradient(circle, ${botColor}60, ${botColor}25)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', flexShrink: 0, overflow: 'hidden' }}>
                    {msg.companion?.image_url ? <img src={msg.companion.image_url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" /> : msg.companion?.emoji}
                  </div>
                )}
                <div style={{ maxWidth: '75%', position: 'relative' }} className="message-container">
                   {!isMe && <div style={{ fontSize: '0.65rem', fontWeight: 700, color: botColor, marginBottom: 4, marginLeft: 4 }}>{msg.companion?.name}</div>}
                   <div style={{
                      padding: '12px 18px',
                      borderRadius: isMe ? '20px 20px 4px 20px' : '20px 20px 20px 4px',
                      background: isMe ? `linear-gradient(135deg, ${color}, ${color}cc)` : 'rgba(255,255,255,0.05)',
                      border: isMe ? 'none' : '1px solid var(--border)',
                      color: 'var(--text)',
                      fontSize: '0.93rem',
                      lineHeight: 1.6,
                      backdropFilter: isMe ? 'none' : 'blur(10px)',
                      position: 'relative'
                   }}>
                      {msg.reply_to_id && (
                        <div style={{ 
                          background: 'var(--bg-overlay)', 
                          borderLeft: `3px solid ${botColor}`, 
                          padding: '6px 10px', 
                          borderRadius: 8, 
                          marginBottom: 8, 
                          fontSize: '0.78rem',
                          color: 'var(--text-muted)',
                          opacity: 0.8
                        }}>
                          <div style={{ fontWeight: 800, color: botColor, fontSize: '0.65rem', marginBottom: 2 }}>
                            {messages.find(m => m.id === msg.reply_to_id)?.role === 'user' ? 'You' : (messages.find(m => m.id === msg.reply_to_id)?.companion?.name || 'Bot')}
                          </div>
                          <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {messages.find(m => m.id === msg.reply_to_id)?.content || 'Original message deleted'}
                          </div>
                        </div>
                      )}
                     {msg.content}
                   </div>
                   {!isMe && (
                      <button 
                        onClick={() => speakMessage(msg.content, msg.companion_id)} 
                        style={{ background: 'var(--bg-overlay)', border: 'none', borderRadius: 8, padding: '4px 8px', color: botColor, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, fontSize: '0.75rem', borderLeft: `2px solid ${botColor}` }}
                      >
                        <Volume2 size={12} /> Play Voice Note
                      </button>
                    )}

                   <div style={{ fontSize: '0.7rem', color: 'var(--text-faint)', marginTop: 4, textAlign: isMe ? 'right' : 'left', padding: '0 4px' }}>{msg.time}</div>
                   <div className="msg-actions" style={{ position: 'absolute', top: -10, [isMe ? 'left' : 'right']: -30, opacity: 0, transition: 'opacity 0.2s', display: 'flex', gap: 4 }}>
                      <button onClick={() => setReplyingTo(msg)} style={{ background: 'rgba(0,0,0,0.5)', border: 'none', borderRadius: 4, padding: 4, color: '#A78BFA', cursor: 'pointer' }}><MessageCircle size={12} /></button>
                      {isMe && <button style={{ background: 'rgba(0,0,0,0.5)', border: 'none', borderRadius: 4, padding: 4, color: 'white', cursor: 'pointer' }}><Edit2 size={12} /></button>}
                   </div>
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>
        <AnimatePresence>
          {typingBots.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ display: 'flex', alignItems: 'flex-end', gap: 10 }}>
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
                  Replying to {replyingTo.role === 'user' ? 'yourself' : (replyingTo.companion?.name || 'Bot')}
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
            <motion.div initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} className="glass" style={{ position: 'absolute', bottom: '100%', left: 20, marginBottom: 10, padding: 12, display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, zIndex: 100, borderRadius: 16, width: 220 }}>
              {EMOJIS.map(e => (
                <button key={e} onClick={() => { setInput(prev => prev + e); setShowEmojiPicker(false) }} style={{ fontSize: '1.2rem', background: 'none', border: 'none', cursor: 'pointer', padding: 5, borderRadius: 8 }} className="emoji-btn">{e}</button>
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
                placeholder={`Message in ${room.name}...`}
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
            <motion.button type="submit" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} disabled={!input.trim()} style={{ width: 46, height: 46, borderRadius: 12, background: input.trim() ? `linear-gradient(135deg, ${color}, ${color}cc)` : 'rgba(255,255,255,0.05)', border: 'none', color: 'white', cursor: input.trim() ? 'pointer' : 'default', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'background 0.2s', boxShadow: input.trim() ? `0 4px 20px ${color}50` : 'none' }}>
              <Send size={18} />
            </motion.button>
          </form>

          <motion.button onClick={toggleVoiceInput} animate={voiceInput ? { scale: [1, 1.1, 1] } : {}} transition={{ repeat: voiceInput ? Infinity : 0, duration: 1 }} style={{ width: 42, height: 42, borderRadius: 12, background: voiceInput ? `${color}25` : 'rgba(255,255,255,0.05)', border: `1px solid ${voiceInput ? color + '60' : 'var(--border)'}`, color: voiceInput ? color : 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            {voiceInput ? <MicOff size={18} /> : <Mic size={18} />}
          </motion.button>
        </div>
      </div>
      <AnimatePresence>
        {isCalling && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', inset: 0, background: 'var(--bg)', zIndex: 1000, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 40, textAlign: 'center' }}>
            <div className="glow-orb" style={{ width: 600, height: 600, background: `${color}15`, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }} />
            
            <motion.div animate={{ scale: [1, 1.05, 1], boxShadow: [`0 0 40px ${color}30`, `0 0 80px ${color}60`, `0 0 40px ${color}30`] }} transition={{ repeat: Infinity, duration: 3 }} style={{ width: 160, height: 160, borderRadius: '50%', background: `radial-gradient(circle, ${color}70, ${color}30)`, border: `4px solid ${color}60`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '4rem', marginBottom: 40, overflow: 'hidden', position: 'relative' }}>
              <Users size={60} color="white" />
            </motion.div>

            <h2 style={{ fontSize: '2.5rem', fontWeight: 900, fontFamily: 'Outfit,sans-serif', marginBottom: 12 }}>{room.name}</h2>
            <p style={{ color: color, fontWeight: 700, fontSize: '1.1rem', marginBottom: 60, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              {typingBots.length > 0 ? 'Bots are Thinking...' : voiceInput ? 'Group Listening...' : 'Connected'}
            </p>

            <div style={{ display: 'flex', gap: 30 }}>
              <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={endCall} style={{ width: 70, height: 70, borderRadius: '50%', background: '#EF4444', border: 'none', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 30px rgba(239,68,68,0.4)' }}>
                <Phone size={30} style={{ transform: 'rotate(135deg)' }} />
              </motion.button>
              
              <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={toggleVoiceInput} style={{ width: 70, height: 70, borderRadius: '50%', background: voiceInput ? color : 'rgba(255,255,255,0.1)', border: 'none', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: voiceInput ? `0 10px 30px ${color}40` : 'none' }}>
                {voiceInput ? <MicOff size={30} /> : <Mic size={30} />}
              </motion.button>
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

