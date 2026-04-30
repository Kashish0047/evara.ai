import express from 'express'
import { supabase } from '../lib/supabase.js'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { v4 as uuidv4 } from 'uuid'
import { upload } from '../lib/cloudinary.js'

const router = express.Router()

// GET /api/companions — get user's companions
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('companions')
      .select('*, relationships(total_messages, last_active)')
      .eq('user_id', req.userId)
      .order('created_at', { ascending: false })
    if (error) throw error
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// GET /api/companions/public — browse public companions
router.get('/public', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('companions')
      .select('id, name, emoji, personality_mode, backstory, user_id, image_url')
      .eq('is_public', true)
      .order('created_at', { ascending: false })
      .limit(50)
    if (error) throw error
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// GET /api/companions/:id — get single companion
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('companions')
      .select('*, relationships(total_messages, last_active)')
      .eq('id', req.params.id)
      .single()
    if (error) throw error
    if (data.user_id !== req.userId && !data.is_public) return res.status(403).json({ error: 'Forbidden' })
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /api/companions — create companion
router.post('/', authMiddleware, upload.fields([{ name: 'avatar', maxCount: 1 }, { name: 'background', maxCount: 1 }]), async (req, res) => {
  try {
    console.log('[Create Bot] Body:', req.body)
    const { name, emoji, personality_mode, warmth, playfulness, depth, flirtiness, backstory, style, is_public, is_nsfw, is_3d, chat_background_url, first_message, tags, voice_id, voice_pitch, voice_rate, voice_provider, voice_stability, voice_similarity } = req.body
    if (!name || !personality_mode) return res.status(400).json({ error: 'Name and personality are required' })

    const image_url = req.files?.avatar?.[0]?.path || null
    const uploaded_bg_url = req.files?.background?.[0]?.path || null
    const final_bg_url = uploaded_bg_url || chat_background_url || null
    const tagsArray = tags ? (Array.isArray(tags) ? tags : tags.split(',').map(t => t.trim())) : []

    const { data: companion, error: compErr } = await supabase
      .from('companions')
      .insert({ 
        id: uuidv4(), 
        user_id: req.userId, 
        name, 
        emoji: emoji || '✨', 
        personality_mode, 
        warmth: parseInt(warmth) || 70, 
        playfulness: parseInt(playfulness) || 50, 
        depth: parseInt(depth) || 60, 
        flirtiness: parseInt(flirtiness) || 30, 
        backstory, 
        style: style || 'casual', 
        image_url,
        is_3d: is_3d === 'true' || is_3d === true || false,
        chat_background_url: final_bg_url,
        first_message,
        tags: tagsArray,
        is_public: is_public === 'true' || is_public === true || false,
        is_nsfw: is_nsfw === 'true' || is_nsfw === true || false,
        voice_id,
        voice_pitch: parseFloat(voice_pitch) || 1.0,
        voice_rate: parseFloat(voice_rate) || 1.0,
        voice_provider: voice_provider || 'system',
        voice_stability: parseFloat(voice_stability) || 0.5,
        voice_similarity: parseFloat(voice_similarity) || 0.75
      })
      .select()
      .single()
    if (compErr) throw compErr

    // Create initial relationship record
    await supabase.from('relationships').insert({ user_id: req.userId, companion_id: companion.id, total_messages: 0 })

    // Insert first message if provided
    if (first_message) {
      await supabase.from('messages').insert({
        user_id: req.userId,
        companion_id: companion.id,
        role: 'assistant',
        content: first_message
      })
    }

    res.status(201).json(companion)
  } catch (err) {
    console.error('[Create Companion Error]', err)
    res.status(500).json({ error: err.message })
  }
})

// PATCH /api/companions/:id — update companion
router.patch('/:id', authMiddleware, upload.single('avatar'), async (req, res) => {
  try {
    const allowed = ['name', 'emoji', 'personality_mode', 'warmth', 'playfulness', 'depth', 'flirtiness', 'backstory', 'style', 'is_public', 'is_nsfw', 'first_message', 'tags', 'voice_id', 'voice_pitch', 'voice_rate', 'voice_provider', 'voice_stability', 'voice_similarity']
    const updates = Object.fromEntries(Object.entries(req.body).filter(([k]) => allowed.includes(k)))
    
    if (req.file) {
      updates.image_url = req.file.path
    }

    if (updates.tags && typeof updates.tags === 'string') {
      updates.tags = updates.tags.split(',').map(t => t.trim())
    }

    const { data, error } = await supabase.from('companions').update(updates).eq('id', req.params.id).eq('user_id', req.userId).select().single()
    if (error) throw error
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// DELETE /api/companions/:id
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { error } = await supabase.from('companions').delete().eq('id', req.params.id).eq('user_id', req.userId)
    if (error) throw error
    res.json({ message: 'Companion deleted' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
