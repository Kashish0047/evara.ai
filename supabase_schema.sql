-- SQL Schema for Evara.ai
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Create Companions table
CREATE TABLE companions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    emoji TEXT DEFAULT '✨',
    personality_mode TEXT NOT NULL, -- flirty, emotional, intellectual, casual, etc.
    warmth INTEGER DEFAULT 70,
    playfulness INTEGER DEFAULT 50,
    depth INTEGER DEFAULT 60,
    flirtiness INTEGER DEFAULT 30,
    backstory TEXT,
    style TEXT DEFAULT 'casual', -- concise, detailed, poetic, casual
    image_url TEXT,
    first_message TEXT,
    tags TEXT[],
    is_public BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create Relationships table
CREATE TABLE relationships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    companion_id UUID REFERENCES companions(id) ON DELETE CASCADE,
    bond_level INTEGER DEFAULT 0,
    total_messages INTEGER DEFAULT 0,
    last_active TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, companion_id)
);

-- 3. Create Messages table
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    companion_id UUID REFERENCES companions(id) ON DELETE CASCADE,
    role TEXT NOT NULL, -- user, assistant
    content TEXT NOT NULL,
    mood_detected TEXT, -- happy, sad, neutral, etc.
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Create Memories table (Long-term facts)
CREATE TABLE memories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    companion_id UUID REFERENCES companions(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Add Function to increment bond
CREATE OR REPLACE FUNCTION increment_bond(p_user_id UUID, p_companion_id UUID)
RETURNS VOID AS $$
BEGIN
    UPDATE relationships
    SET bond_level = LEAST(bond_level + 1, 100),
        total_messages = total_messages + 1,
        last_active = NOW()
    WHERE user_id = p_user_id AND companion_id = p_companion_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. Enable Row Level Security (RLS)
ALTER TABLE companions ENABLE ROW LEVEL SECURITY;
ALTER TABLE relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE memories ENABLE ROW LEVEL SECURITY;

-- 7. Basic Policies (Owner can do everything)
CREATE POLICY "Users can manage their own companions" ON companions FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can see public companions" ON companions FOR SELECT USING (is_public = true);
CREATE POLICY "Users can manage their own relationships" ON relationships FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage their own messages" ON messages FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage their own memories" ON memories FOR ALL USING (auth.uid() = user_id);
