-- Group Chat Schema Extension for Evara.ai

-- 1. Create Rooms Table
CREATE TABLE rooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create Room Participants Table
CREATE TABLE room_participants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE, -- If human
    companion_id UUID REFERENCES companions(id) ON DELETE CASCADE, -- If bot
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    -- Ensure a participant is either a user or a bot
    CONSTRAINT participant_type CHECK (
        (user_id IS NOT NULL AND companion_id IS NULL) OR
        (user_id IS NULL AND companion_id IS NOT NULL)
    )
);

-- 3. Update Messages Table to support Rooms
ALTER TABLE messages ADD COLUMN room_id UUID REFERENCES rooms(id) ON DELETE CASCADE;

-- 4. Enable RLS
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_participants ENABLE ROW LEVEL SECURITY;

-- 5. Policies
CREATE POLICY "Users can manage their own rooms" ON rooms FOR ALL USING (auth.uid() = created_by);
CREATE POLICY "Participants can see rooms they belong to" ON rooms FOR SELECT USING (
    id IN (SELECT room_id FROM room_participants WHERE user_id = auth.uid())
);
CREATE POLICY "Users can manage their own participation" ON room_participants FOR ALL USING (user_id = auth.uid());
CREATE POLICY "Participants can see other participants in the same room" ON room_participants FOR SELECT USING (
    room_id IN (SELECT room_id FROM room_participants WHERE user_id = auth.uid())
);

-- 6. Update Message Policies for Rooms
CREATE POLICY "Users can manage messages in their rooms" ON messages FOR ALL USING (
    room_id IN (SELECT room_id FROM room_participants WHERE user_id = auth.uid())
);
