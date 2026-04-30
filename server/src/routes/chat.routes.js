import express from 'express'
import { supabase } from '../lib/supabase.js'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { generateResponse, detectMood } from '../services/ai.service.js'
import { getRelevantMemories, clearMemories } from '../services/memory.service.js'

const router = express.Router()

// GET /api/chat/:companionId/history — last 24h messages
router.get('/:companionId/history', authMiddleware, async (req, res) => {
  try {
    const since = req.query.since
      ? new Date(req.query.since).toISOString()
      : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()

    const { data, error } = await supabase
      .from('messages')
      .select('id, role, content, mood_detected, created_at, reply_to_id')
      .eq('companion_id', req.params.companionId)
      .eq('user_id', req.userId)
      .is('room_id', null) // Only fetch individual messages
      .gte('created_at', since)
      .order('created_at', { ascending: true })
      .limit(300)

    if (error) throw error
    res.json(data)
  } catch (err) {
    console.error('[Chat Error]', err)
    res.status(500).json({ error: err.message })
  }
})

// POST /api/chat/:companionId/message — REST fallback (Socket.io preferred)
router.post('/:companionId/message', authMiddleware, async (req, res) => {
  try {
    const { content } = req.body
    if (!content?.trim()) return res.status(400).json({ error: 'Message content required' })

    const { data: companion } = await supabase.from('companions').select('*').eq('id', req.params.companionId).single()
    if (!companion) return res.status(404).json({ error: 'Companion not found' })

    const mood = await detectMood(content)
    const memories = await getRelevantMemories(req.userId, req.params.companionId, content)

    const { data: history } = await supabase
      .from('messages')
      .select('role, content')
      .eq('companion_id', req.params.companionId)
      .eq('user_id', req.userId)
      .is('room_id', null)
      .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
      .order('created_at', { ascending: true })
      .limit(200)

    const messages = [...(history || []).map(m => ({ role: m.role, content: m.content })), { role: 'user', content }]
    const { text } = await generateResponse({ companion, messages, memories })

    await supabase.from('messages').insert([
      { companion_id: req.params.companionId, user_id: req.userId, role: 'user', content, mood_detected: mood },
      { companion_id: req.params.companionId, user_id: req.userId, role: 'assistant', content: text },
    ])

    res.json({ role: 'assistant', content: text, mood })
  } catch (err) {
    console.error('[Chat Error]', err)
    res.status(500).json({ error: err.message })
  }
})

// DELETE /api/chat/:companionId/history — clear history
router.delete('/:companionId/history', authMiddleware, async (req, res) => {
  try {
    // 1. Delete all messages
    const { error: msgError } = await supabase
      .from('messages')
      .delete()
      .eq('companion_id', req.params.companionId)
      .eq('user_id', req.userId)
      .is('room_id', null)

    if (msgError) throw msgError
    
    // 2. Delete all long-term memories
    await clearMemories(req.userId, req.params.companionId)
    
    res.json({ message: 'Chat history and memories cleared' })
  } catch (err) {
    console.error('[Delete History Error]', err.message)
    res.status(500).json({ error: err.message })
  }
})

// DELETE /api/chat/message/:id — delete single message
router.delete('/message/:id', authMiddleware, async (req, res) => {
  try {
    const { error } = await supabase.from('messages').delete().eq('id', req.params.id).eq('user_id', req.userId)
    if (error) throw error
    res.json({ message: 'Message deleted' })
  } catch (err) {
    console.error('[Chat Error]', err)
    res.status(500).json({ error: err.message })
  }
})

// PATCH /api/chat/message/:id — edit single message
router.patch('/message/:id', authMiddleware, async (req, res) => {
  try {
    const { content } = req.body
    const { data, error } = await supabase.from('messages').update({ content }).eq('id', req.params.id).eq('user_id', req.userId).select().single()
    if (error) throw error
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
