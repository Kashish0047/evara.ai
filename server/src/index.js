import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import http from 'http'
import { Server } from 'socket.io'
import authRoutes from './routes/auth.routes.js'
import companionRoutes from './routes/companion.routes.js'
import chatRoutes from './routes/chat.routes.js'
import memoryRoutes from './routes/memory.routes.js'
import voiceRoutes from './routes/voice.routes.js'
import roomRoutes from './routes/room.routes.js'
import { setupSocketHandlers } from './socket/chat.socket.js'
import { apiLimiter } from './middleware/rateLimiter.middleware.js'

dotenv.config()

// Fix for SSL/TLS issues in some local environments (e.g. behind a proxy)
if (process.env.NODE_ENV === 'development') {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
}

const app = express()
const server = http.createServer(app)
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true,
  },
})

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000', credentials: true }))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

app.use('/api/', apiLimiter)

app.use('/api/auth', authRoutes)
app.use('/api/companions', companionRoutes)
app.use('/api/chat', chatRoutes)
app.use('/api/memory', memoryRoutes)
app.use('/api/voice', voiceRoutes)
app.use('/api/rooms', roomRoutes)

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString(), service: 'evara-api' })
})

setupSocketHandlers(io)

app.use((err, req, res, next) => {
  console.error('[Error]', err.message)
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' })
})

const PORT = process.env.PORT || 5000
server.listen(PORT, () => {
  console.log(`ðŸš€ Evara API running on http://localhost:${PORT}`)
})

export { io }

