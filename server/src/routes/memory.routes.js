import express from 'express'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { getRelevantMemories, saveMemory, clearMemories } from '../services/memory.service.js'
import { supabase } from '../lib/supabase.js'

const router = express.Router()

// GET /api/memory/:companionId — get all memories
router.get('/:companionId', authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('memories')
      .select('id, content, created_at')
      .eq('user_id', req.userId)
      .eq('companion_id', req.params.companionId)
      .order('created_at', { ascending: false })
      .limit(100)
    if (error) throw error
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /api/memory/:companionId — manually add a memory
router.post('/:companionId', authMiddleware, async (req, res) => {
  try {
    const { content } = req.body
    if (!content?.trim()) return res.status(400).json({ error: 'Content required' })
    await saveMemory(req.userId, req.params.companionId, content)
    res.status(201).json({ message: 'Memory saved' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// DELETE /api/memory/:companionId — clear all memories
router.delete('/:companionId', authMiddleware, async (req, res) => {
  try {
    await clearMemories(req.userId, req.params.companionId)
    res.json({ message: 'All memories cleared' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// DELETE /api/memory/:companionId/:memoryId — delete single memory
router.delete('/:companionId/:memoryId', authMiddleware, async (req, res) => {
  try {
    const { error } = await supabase
      .from('memories')
      .delete()
      .eq('id', req.params.memoryId)
      .eq('user_id', req.userId)
    if (error) throw error
    res.json({ message: 'Memory deleted' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
