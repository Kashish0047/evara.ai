import express from 'express'
import { supabase } from '../lib/supabase.js'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { v4 as uuidv4 } from 'uuid'

const router = express.Router()

// POST /api/rooms — Create a group chat room
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { name, botIds, description } = req.body // botIds is an array of companion IDs
    if (!name || !botIds || !Array.isArray(botIds)) {
      return res.status(400).json({ error: 'Name and botIds array are required' })
    }

    // 1. Create the room
    const { data: room, error: roomErr } = await supabase
      .from('rooms')
      .insert({ id: uuidv4(), name, description, created_by: req.userId })
      .select()
      .single()
    if (roomErr) throw roomErr

    // 2. Add participants (user and bots)
    const participants = [
      { room_id: room.id, user_id: req.userId }, // The human user
      ...botIds.map(id => ({ room_id: room.id, companion_id: id })) // The bots
    ]

    const { error: partErr } = await supabase.from('room_participants').insert(participants)
    if (partErr) throw partErr

    res.status(201).json(room)
  } catch (err) {
    console.error('[Create Room Error]', err)
    res.status(500).json({ error: err.message })
  }
})

// GET /api/rooms — Get all group rooms the user is in
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('rooms')
      .select(`
        *,
        room_participants!inner(user_id),
        participants:room_participants(
          companion_id,
          companion:companions(*)
        )
      `)
      .eq('room_participants.user_id', req.userId)
      .order('created_at', { ascending: false })

    if (error) throw error
    res.json(data)
  } catch (err) {
    console.error('[Room Error]', err)
    res.status(500).json({ error: err.message })
  }
})

// GET /api/rooms/:id/messages — Get message history for a group
router.get('/:id/messages', authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('messages')
      .select(`
        *,
        companion:companions(name, emoji, image_url)
      `)
      .eq('room_id', req.params.id)
      .order('created_at', { ascending: true })

    if (error) throw error
    res.json(data)
  } catch (err) {
    console.error('[Room Error]', err)
    res.status(500).json({ error: err.message })
  }
})

// DELETE /api/rooms/:id — Delete a group room
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    // Only the creator can delete the room
    const { data: room } = await supabase.from('rooms').select('created_by').eq('id', req.params.id).single()
    if (!room) return res.status(404).json({ error: 'Room not found' })
    if (room.created_by !== req.userId) return res.status(403).json({ error: 'Only the creator can delete this room' })

    const { error } = await supabase.from('rooms').delete().eq('id', req.params.id)
    if (error) throw error

    res.json({ message: 'Room deleted successfully' })
  } catch (err) {
    console.error('[Room Error]', err)
    res.status(500).json({ error: err.message })
  }
})

// DELETE /api/rooms/:id/messages — Clear group chat history
router.delete('/:id/messages', authMiddleware, async (req, res) => {
  try {
    const { error } = await supabase.from('messages').delete().eq('room_id', req.params.id)
    if (error) throw error
    res.json({ message: 'Room messages cleared' })
  } catch (err) {
    console.error('[Room Error]', err)
    res.status(500).json({ error: err.message })
  }
})

export default router
