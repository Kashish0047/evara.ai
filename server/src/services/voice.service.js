import axios from 'axios'

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY
const OPENAI_API_KEY = process.env.OPENAI_API_KEY

export const getElevenLabsVoices = async () => {
  if (!ELEVENLABS_API_KEY) return []
  try {
    const res = await axios.get('https://api.elevenlabs.io/v1/voices', {
      headers: { 'xi-api-key': ELEVENLABS_API_KEY }
    })
    return res.data.voices.map(v => ({
      id: v.voice_id,
      name: v.name,
      preview_url: v.preview_url,
      category: v.category,
      labels: v.labels
    }))
  } catch (err) {
    console.error('[ElevenLabs Voices Error]', err.response?.data || err.message)
    return []
  }
}

export const textToSpeech = async (text, voiceId, settings = {}) => {
  if (!ELEVENLABS_API_KEY) {
    console.error('[ElevenLabs] API Key is missing in .env');
    return null;
  }
  if (!voiceId) {
    console.error('[ElevenLabs] Voice ID is missing');
    return null;
  }
  
  try {
    const res = await axios.post(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        text,
        model_id: 'eleven_turbo_v2_5', // Latest & Free-Tier compatible
        voice_settings: {
          stability: settings.stability ?? 0.5,
          similarity_boost: settings.similarity_boost ?? 0.75
        }
      },
      {
        headers: {
          'xi-api-key': ELEVENLABS_API_KEY,
          'Content-Type': 'application/json'
        },
        responseType: 'arraybuffer'
      }
    )
    return res.data
  } catch (err) {
    const errorData = err.response?.data ? Buffer.from(err.response.data).toString() : err.message;
    console.error('[ElevenLabs TTS Error Details]:', errorData);
    return null
  }
}

export const speechToText = async (audioBuffer) => {
  if (!OPENAI_API_KEY) return null
  try {
    const formData = new FormData()
    const blob = new Blob([audioBuffer], { type: 'audio/webm' })
    formData.append('file', blob, 'audio.webm')
    formData.append('model', 'whisper-1')

    const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
      },
      body: formData
    })
    
    if (!res.ok) {
      const errorText = await res.text()
      throw new Error(`OpenAI STT failed: ${errorText}`)
    }
    
    const data = await res.json()
    return data.text
  } catch (err) {
    console.error('[OpenAI STT Error]', err.message)
    return null
  }
}

export const generateOpenAITTS = async (text, voice = 'alloy') => {
  if (!OPENAI_API_KEY) return null
  try {
    const res = await axios.post('https://api.openai.com/v1/audio/speech', {
      model: 'tts-1',
      input: text,
      voice: voice.toLowerCase()
    }, {
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json'
      },
      responseType: 'arraybuffer'
    })
    return res.data
  } catch (err) {
    console.error('[OpenAI TTS Error]', err.response?.data?.toString() || err.message)
    return null
  }
}
