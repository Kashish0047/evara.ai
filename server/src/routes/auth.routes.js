import express from 'express'
import { supabase } from '../lib/supabase.js'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const router = express.Router()

const generateToken = (userId, email) => {
  return jwt.sign({ userId, email }, process.env.JWT_SECRET, { expiresIn: '30d' })
}

// POST /api/auth/signup
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body
    if (!name || !email || !password) return res.status(400).json({ error: 'All fields required' })
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' })

    const { data, error } = await supabase.auth.signUp({ 
      email, 
      password, 
      options: { data: { name, age: parseInt(req.body.age) || null } } 
    })
    if (error) return res.status(400).json({ error: error.message })

    const token = generateToken(data.user.id, email)
    res.status(201).json({ 
      user: { 
        id: data.user.id, 
        email, 
        name, 
        age: data.user.user_metadata?.age 
      }, 
      token 
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return res.status(401).json({ error: 'Invalid credentials' })

    const token = generateToken(data.user.id, email)
    res.json({ 
      user: { 
        id: data.user.id, 
        email, 
        name: data.user.user_metadata?.name,
        age: data.user.user_metadata?.age
      }, 
      token 
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /api/auth/sync — Sync Supabase session with backend JWT
router.post('/sync', async (req, res) => {
  try {
    const { supabaseToken } = req.body
    if (!supabaseToken) return res.status(400).json({ error: 'No supabase token' })

    console.log('[Auth] Syncing session with Supabase...')
    const { data: { user }, error } = await supabase.auth.getUser(supabaseToken)
    
    if (error) {
      console.error('[Auth] Supabase verify error:', error.message)
      return res.status(401).json({ error: error.message })
    }

    if (!user) {
      console.error('[Auth] No user found for this token')
      return res.status(401).json({ error: 'Invalid supabase session' })
    }

    console.log('[Auth] Sync successful for:', user.email)
    const token = generateToken(user.id, user.email)
    res.json({ 
      user: { 
        id: user.id, 
        email: user.email, 
        name: user.user_metadata?.name || user.email.split('@')[0],
        age: user.user_metadata?.age || null
      }, 
      token 
    })
  } catch (err) {
    console.error('[Auth] Sync crash:', err.message)
    res.status(500).json({ error: err.message })
  }
})

// POST /api/auth/logout
router.post('/logout', async (req, res) => {
  await supabase.auth.signOut()
  res.json({ message: 'Logged out successfully' })
})

// GET /api/auth/me
router.get('/me', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1]
    if (!token) return res.status(401).json({ error: 'No token provided' })
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    
    const { data: { user }, error } = await supabase.auth.admin.getUserById(decoded.userId)
    if (error || !user) throw new Error('User not found')

    res.json({ 
      userId: decoded.userId, 
      email: decoded.email,
      name: user.user_metadata?.name,
      age: user.user_metadata?.age
    })
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' })
  }
})

// POST /api/auth/update-profile
router.post('/update-profile', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1]
    if (!token) return res.status(401).json({ error: 'No token provided' })
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    
    const { age, name } = req.body
    const updates = {}
    if (age) updates.age = parseInt(age)
    if (name) updates.name = name

    const { data, error } = await supabase.auth.admin.updateUserById(decoded.userId, {
      user_metadata: updates
    })

    if (error) return res.status(400).json({ error: error.message })
    res.json({ message: 'Profile updated', user: { id: data.user.id, ...data.user.user_metadata } })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
