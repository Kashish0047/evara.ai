import { supabase } from '../lib/supabase.js'

export async function saveMemory(userId, companionId, content) {
  if (!content || content.length < 5) return

  try {
    // Generate embedding via Supabase pgvector
    // For now, store as text — embedding can be added when pgvector is set up
    await supabase.from('memories').insert({
      user_id: userId,
      companion_id: companionId,
      content,
    })
  } catch (err) {
    console.error('[Memory] Save failed:', err.message)
  }
}

export async function getRelevantMemories(userId, companionId, query, limit = 8) {
  try {
    // Simple text search for now (upgrade to pgvector similarity search later)
    const { data, error } = await supabase
      .from('memories')
      .select('content, created_at')
      .eq('user_id', userId)
      .eq('companion_id', companionId)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) throw error
    return data || []
  } catch (err) {
    console.error('[Memory] Retrieval failed:', err.message)
    return []
  }
}

export async function clearMemories(userId, companionId) {
  const { error } = await supabase
    .from('memories')
    .delete()
    .eq('user_id', userId)
    .eq('companion_id', companionId)
    
  if (error) {
    console.error('[Memory] Clear failed:', error.message)
    throw error
  }
  console.log(`[Memory] Cleared all memories for user ${userId} and companion ${companionId}`)
}
