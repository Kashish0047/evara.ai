import { generateResponse, detectMood, extractMemoryFacts, generateNudge } from '../services/ai.service.js'
import { supabase } from '../lib/supabase.js'
import { saveMemory, getRelevantMemories } from '../services/memory.service.js'

export function setupSocketHandlers(io) {
  io.on('connection', (socket) => {
    console.log(`[Socket] Client connected: ${socket.id}`)

    // Join a companion room
    socket.on('join_room', ({ companionId, userId }) => {
      const room = `${userId}:${companionId}`
      socket.join(room)
      console.log(`[Socket] ${userId} joined room ${room}`)
    })

    // Join a group room
    socket.on('join_group', ({ roomId }) => {
      socket.join(roomId)
      console.log(`[Socket] joined group room ${roomId}`)
    })

    // Handle incoming message
    socket.on('send_message', async ({ companionId, userId, content, companion, tempId }) => {
      const room = `${userId}:${companionId}`

      // 1. Emit typing indicator
      socket.to(room).emit('typing', { companionId, isTyping: true })
      socket.emit('typing', { companionId, isTyping: true })

      try {
        // 2. Detect mood from user message
        const mood = await detectMood(content)
        socket.emit('mood_update', { mood })

        // 3. Fetch ALL messages for this companion (bot summarizes older ones automatically)
        const { data: history } = await supabase
          .from('messages')
          .select('role, content, created_at')
          .eq('companion_id', companionId)
          .eq('user_id', userId)
          .is('room_id', null) // Only fetch individual messages
          .order('created_at', { ascending: true })
          .limit(200)

        // 4. Get relevant long-term memories
        const memories = await getRelevantMemories(userId, companionId, content)

        // 5. Build messages array with current user input
        const messages = [
          ...(history || []).map(m => ({ role: m.role, content: m.content })),
          { role: 'user', content },
        ]

        // Fetch user metadata for age verification
        const { data: { user: authUser } } = await supabase.auth.admin.getUserById(userId)
        const userAge = authUser?.user_metadata?.age || null

        // 6. Generate AI response
        const { text: responseText, model } = await generateResponse({
          companion: companion || { name: 'Evara', personality_mode: 'casual', warmth: 70, playfulness: 60, depth: 50, flirtiness: 30, style: 'casual' },
          messages,
          memories,
          currentMood: mood,
          userAge
        })

        // 7. Save user message to DB
        const { data: userSavedMsg } = await supabase.from('messages').insert({
          companion_id: companionId,
          user_id: userId,
          role: 'user',
          content,
          mood_detected: mood,
        }).select().single()

        // 8. Save AI response to DB
        const { data: aiSavedMsg } = await supabase.from('messages').insert({
          companion_id: companionId,
          user_id: userId,
          role: 'assistant',
          content: responseText,
        }).select().single()

        // 9. Extract and save new memories (async — don't wait)
        extractMemoryFacts(content, companion?.name).then(facts => {
          facts.forEach(fact => saveMemory(userId, companionId, fact))
        }).catch(() => {})

        // 11. Stop typing & send response
        socket.emit('typing', { companionId, isTyping: false })
        
        // Notify user about their saved message ID
        if (userSavedMsg && tempId) {
          socket.emit('message_saved', { tempId, realId: userSavedMsg.id })
        }

        socket.emit('receive_message', {
          id: aiSavedMsg?.id || Date.now().toString(),
          role: 'assistant',
          content: responseText,
          mood,
          model,
          time: new Date().toISOString(),
        })

      } catch (err) {
        console.error('[Socket] Error generating response:', err.message)
        socket.emit('typing', { companionId, isTyping: false })
        socket.emit('error', { message: 'Sorry, something went wrong. Please try again!' })
      }
    })

    // Handle Nudge Request (Smart Inactivity Follow-ups)
    socket.on('request_nudge', async ({ companionId, userId, companion, nudgeLevel }) => {
      console.log(`[Nudge] Level ${nudgeLevel} for User: ${userId}, Companion: ${companionId}`)
      const room = `${userId}:${companionId}`

      try {
        // 1. Fetch recent history for conversation context (more messages = better context)
        const { data: history } = await supabase
          .from('messages')
          .select('role, content')
          .eq('companion_id', companionId)
          .eq('user_id', userId)
          .is('room_id', null)
          .order('created_at', { ascending: true })
          .limit(30)

        // 2. Check how many consecutive assistant messages there are
        // Prevent spam: if the last 3+ messages are all from assistant (previous nudges), skip
        if (history && history.length >= 3) {
          const lastThree = history.slice(-3)
          if (lastThree.every(m => m.role === 'assistant')) {
            console.log(`[Nudge] Skipping — already sent 3 consecutive messages without user reply`)
            return
          }
        }

        // 3. Generate context-aware nudge
        const { text: responseText, model } = await generateNudge({
          companion: companion,
          messages: (history || []).map(m => ({ role: m.role, content: m.content })),
          currentMood: 'lonely',
          nudgeLevel: nudgeLevel || 1
        })

        // 4. Save to DB
        const { data: aiSavedMsg } = await supabase.from('messages').insert({
          companion_id: companionId,
          user_id: userId,
          role: 'assistant',
          content: responseText,
        }).select().single()

        // 5. Send to user
        io.to(room).emit('receive_message', {
          id: aiSavedMsg?.id || Date.now().toString(),
          role: 'assistant',
          content: responseText,
          time: new Date().toISOString(),
          isNudge: true
        })

        console.log(`[Nudge] Sent level ${nudgeLevel} nudge via ${model}: "${responseText.substring(0, 50)}..."`)

      } catch (err) {
        console.error('[Socket] Nudge error:', err.message)
      }
    })

    // Handle Group Messages (Multi-bot)
    socket.on('send_group_message', async ({ roomId, userId, content, tempId, replyToId }) => {
      try {
        // 0. Detect mood from user message
        const mood = await detectMood(content)

        // 1. Save user message
        const { data: userSavedMsg } = await supabase.from('messages').insert({
          room_id: roomId,
          user_id: userId,
          role: 'user',
          content,
          reply_to_id: replyToId,
          mood_detected: mood
        }).select().single()

        if (tempId && userSavedMsg) {
          socket.emit('message_saved', { tempId, realId: userSavedMsg.id })
        }

        // 2. Fetch room participants (Bots)
        const { data: participants } = await supabase
          .from('room_participants')
          .select('companion_id, companion:companions(*)')
          .eq('room_id', roomId)
          .not('companion_id', 'is', null)

        if (!participants || participants.length === 0) return

        // 3. Detect mentions (e.g., @Zen)
        const mentions = content.match(/@(\w+)/g) || []
        const mentionedNames = mentions.map(m => m.substring(1).toLowerCase())

        let responders = participants
        if (mentionedNames.length > 0) {
          responders = participants.filter(p => 
            mentionedNames.includes(p.companion.name.toLowerCase().split(' ')[0]) || // Match first name
            mentionedNames.includes(p.companion.name.toLowerCase().replace(/\s/g, '')) // Match full name without spaces
          )
        }

        // If mentions were used but no matching bot found, default back to all or none? 
        if (mentionedNames.length > 0 && responders.length === 0) return

        // 4. Sequential responses from filtered bots
        for (const part of responders) {
          const bot = part.companion
          
          // Emit typing for this specific bot
          io.to(roomId).emit('typing', { companionId: bot.id, isTyping: true })
          
          // Small delay for realism
          await new Promise(r => setTimeout(r, 1500))

          // Get history for this room (with companion names for context)
          const { data: history } = await supabase
            .from('messages')
            .select('role, content, companion_id, companion:companions(name)')
            .eq('room_id', roomId)
            .order('created_at', { ascending: true })
            .limit(50)

          // Fetch user age for group chat safety
          const { data: { user: authUser } } = await supabase.auth.admin.getUserById(userId)
          const userAge = authUser?.user_metadata?.age || null

          // Fetch relevant long-term memories for this specific bot
          const memories = await getRelevantMemories(userId, bot.id, content)

          // Fetch room details for group context (description)
          const { data: roomData } = await supabase.from('rooms').select('description').eq('id', roomId).single()
          const groupContext = roomData?.description || ''

          let { text: responseText } = await generateResponse({
            companion: bot,
            messages: (history || []).map(m => ({ 
              role: m.role, 
              content: m.role === 'assistant' 
                ? `[${m.companion?.name || 'Bot'}]: ${m.content}` 
                : m.content 
            })),
            memories,
            isGroup: true,
            otherParticipants: participants.map(p => p.companion.name).filter(n => n !== bot.name),
            currentMood: mood,
            userAge,
            groupContext
          })

          if (!responseText) responseText = "(nods thoughtfully)" // Fallback for empty replies

          // Save AI response
          const { data: aiSavedMsg } = await supabase.from('messages').insert({
            room_id: roomId,
            companion_id: bot.id,
            user_id: userId,
            role: 'assistant',
            content: responseText
          }).select().single()

          // Extract and save new memories (async — don't wait)
          extractMemoryFacts(content, bot.name).then(facts => {
            facts.forEach(fact => saveMemory(userId, bot.id, fact))
          }).catch(() => {})

          io.to(roomId).emit('typing', { companionId: bot.id, isTyping: false })
          io.to(roomId).emit('receive_message', {
            id: aiSavedMsg.id,
            role: 'assistant',
            content: responseText,
            companion_id: bot.id,
            companion: { name: bot.name, emoji: bot.emoji, image_url: bot.image_url },
            time: new Date().toISOString(),
            reply_to_id: null
          })

          // Wait before next bot speaks
          await new Promise(r => setTimeout(r, 1000))
        }
      } catch (err) {
        console.error('[Socket] Group Chat Error:', err)
      }
    })
  })
}
