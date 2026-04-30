import express from 'express'
import { getElevenLabsVoices, textToSpeech, speechToText, generateOpenAITTS } from '../services/voice.service.js'
import { authMiddleware } from '../middleware/auth.middleware.js'
import multer from 'multer'

const upload = multer()
const router = express.Router()

// GET /api/voice/elevenlabs/voices
router.get('/elevenlabs/voices', async (req, res) => {
  const voices = await getElevenLabsVoices()
  res.json(voices)
})

// POST /api/voice/tts
router.post('/tts', authMiddleware, async (req, res) => {
  try {
    const { text, voiceId, stability, similarity, voiceProvider } = req.body
    if (!text || !voiceId) return res.status(400).json({ error: 'Text and Voice ID required' })

    let audioBuffer
    if (voiceProvider === 'openai') {
      audioBuffer = await generateOpenAITTS(text, voiceId)
    } else {
      // ElevenLabs TTS
      audioBuffer = await textToSpeech(text, voiceId, { stability, similarity_boost: similarity })
    }
    if (!audioBuffer) return res.status(500).json({ error: 'Failed to generate audio' })

    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Length': audioBuffer.length
    })
    res.send(Buffer.from(audioBuffer))
  } catch (err) {
    console.error('[Voice Error]', err)
    res.status(500).json({ error: err.message })
  }
})

// POST /api/voice/stt
router.post('/stt', authMiddleware, upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No audio file' })
    const text = await speechToText(req.file.buffer)
    if (!text) return res.status(500).json({ error: 'Failed to transcribe audio' })
    res.json({ text })
  } catch (err) {
    console.error('[Voice Error]', err)
    res.status(500).json({ error: err.message })
  }
})

export default router
