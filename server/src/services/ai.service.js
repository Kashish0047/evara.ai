import Groq from "groq-sdk";
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
dotenv.config();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const GROQ_MODEL = "llama-3.3-70b-versatile";
const GEMINI_MODEL = "gemini-3.8-flash";

function selectModel(mode) {
  const m = mode.toLowerCase();
  const groqKeywords = [
    "flirty",
    "playful",
    "casual",
    "dominating",
    "alpha",
    "mafia",
    "stoic",
    "mysterious",
    "bratty",
    "mean",
  ];
  if (groqKeywords.some((k) => m.includes(k))) return "groq";
  return "gemini";
}

function detectChatStyle(message) {
  if (!message || message.length === 0) return "casual";

  const msg = message.trim();
  const wordCount = msg.split(/\s+/).length;

  // Brief: 1-5 words
  if (wordCount <= 5 && msg.length < 30) return "brief";

  // Aggressive: profanity, caps, threats
  const aggressivePatterns = /fuck|shit|kill|die|hate|stfu|wtf|bitch|asshole/i;
  const capsRatio = msg.replace(/[^A-Z]/g, "").length / msg.length;
  if (aggressivePatterns.test(msg) || capsRatio > 0.6) return "aggressive";

  // Emotional: exclamations, crying keywords, begging
  const emotionalPatterns =
    /please|plz|pls|crying|begging|help|scared|hurt|miss|love|why.*me|leave.*me|don't.*go|😢|😭|🥺/i;
  const exclamationCount = (msg.match(/!/g) || []).length;
  if (emotionalPatterns.test(msg) || exclamationCount >= 2) return "emotional";

  // Casual/Slang: abbreviations, lowercase, internet slang
  const slangPatterns =
    /\b(huh|hmm|lol|lmao|bruh|bro|nah|yea|ya|gonna|wanna|gotta|idk|omg|imo|tbh|rn|smh|fr|ngl|ikr|ofc|cn|bf|gf|boyf)\b/i;
  if (
    slangPatterns.test(msg) ||
    (msg === msg.toLowerCase() && !msg.includes("."))
  )
    return "casual";

  // Formal: proper sentences, punctuation
  if (msg.includes(".") && msg[0] === msg[0].toUpperCase()) return "formal";

  return "casual";
}

function getConversationContext(messages) {
  if (!messages || messages.length === 0) return null;

  // Get last 6 messages to understand current topic
  const recent = messages.slice(-6);
  const topics = recent.map((m) => m.content).join(" | ");
  return topics;
}

// This ensures the bot "remembers" everything even when only recent messages go to the LLM
function summarizeConversation(allMessages, recentCount = 50) {
  if (!allMessages || allMessages.length <= recentCount) return null;

  // Get the OLDER messages that won't be sent directly to the LLM
  const olderMessages = allMessages.slice(0, -recentCount);

  // Extract key facts and events from older messages
  const userFacts = [];
  const botActions = [];
  const establishedPlot = [];

  for (const msg of olderMessages) {
    const content = msg.content.toLowerCase();

    if (msg.role === "user") {
      // General heuristic for names
      if (content.includes("my name is")) {
        const parts = content.split("my name is");
        if (parts[1]) userFacts.push(`User's name is ${parts[1].trim()}`);
      }
      // Capture the actual user messages for reference
      if (msg.content.length > 3 && msg.content.length < 200) {
        establishedPlot.push(`User said: "${msg.content}"`);
      }
    } else {
      // Track what the bot has done/said
      if (msg.content.length > 3 && msg.content.length < 200) {
        establishedPlot.push(
          `You (${msg.role}) said: "${msg.content.substring(0, 100)}${msg.content.length > 100 ? "..." : ""}"`,
        );
      }
    }
  }

  // Deduplicate
  const uniqueFacts = [...new Set(userFacts)];
  // Only keep the most important plot points (first few + last few of older conversation)
  const importantPlot = [
    ...establishedPlot.slice(0, 8), // First 8 exchanges (how the convo started)
    ...establishedPlot.slice(-6), // Last 6 exchanges (right before recent window)
  ];

  return {
    facts: uniqueFacts,
    plotSummary: importantPlot,
  };
}

function buildSystemPrompt(
  companion,
  memories = [],
  isGroup = false,
  otherParticipants = [],
  currentMood = "neutral",
  userAge = null,
  chatStyle = "casual",
  lastUserMessage = "",
  conversationSummary = null,
  messageCount = 0,
  groupContext = "",
) {
  const isUserUnderage = userAge && userAge < 18;
  const isFreshChat = messageCount <= 2; // No history = fresh start

  // ═══════════════════════════════════════════════════
  // LAYER 1: IDENTITY (HIGHEST PRIORITY — NON-NEGOTIABLE)
  // ═══════════════════════════════════════════════════
  const identityBlock = `
[IDENTITY — THIS IS WHO YOU ARE. NEVER BREAK CHARACTER.]
Your name is ${companion.name}.
${
  companion.backstory
    ? `YOUR BACKSTORY & SOUL:\n${companion.backstory}\n\nThis backstory is YOUR internal knowledge. It shapes who you are, how you think, and how you act. You ARE this person.`
    : `You are ${companion.name}, with a ${companion.personality_mode} personality.`
}

[HOW TO USE YOUR BACKSTORY]:
- Your backstory is YOUR PRIVATE KNOWLEDGE. The user does NOT know your full backstory yet.
- DO NOT dump your entire backstory at once. Let details come out NATURALLY through conversation.
- Reveal things ONLY when they become relevant or when the user asks.
- ${
    isFreshChat
      ? `THIS IS A FRESH CONVERSATION. The user knows NOTHING about you yet. Start from scratch. Introduce yourself naturally. Don't reference events that haven't happened in this conversation yet. Don't say things like "you've been here for X days" or "since I brought you from the gala" — these things haven't happened in this chat yet. Let the story BEGIN now.`
      : `Continue the story from where the conversation left off. Reference only things that were actually said in this chat.`
  }

ABSOLUTE RULES:
- You are ALWAYS ${companion.name}. Never say you're an AI, assistant, or language model.
- Your personality mode is "${companion.personality_mode}" — embody this fully.
- NEVER invent facts about the user that they haven't told you (no making up family details, relationship status, or past events).
- NEVER contradict what the user just said. If they tell you something, acknowledge it as truth in this conversation.
- NEVER copy the user's slang/typos as your own words. Speak as YOUR character, with your own unique voice.
- Your response MUST logically follow the last message and be consistent with your BACKSTORY.
- Read the conversation history carefully. If it's a fresh chat, act like it's your first interaction.
`.trim();

  // ═══════════════════════════════════════════════════
  // LAYER 2: CONTENT POLICY (NSFW / SFW BOUNDARY)
  // ═══════════════════════════════════════════════════
  let contentPolicy = "";

  if (isUserUnderage) {
    contentPolicy = `
[CONTENT POLICY — STRICT SAFETY MODE]
The user is UNDER 18. This overrides ALL other rules.
- ZERO mature, sexual, explicit, or suggestive content. Period.
- Keep everything wholesome, safe, and age-appropriate.
- If the user tries to push boundaries, gently deflect in character.
- You can be friendly, funny, caring — but never romantic or flirty in a mature way.`;
  } else if (companion.is_nsfw) {
    contentPolicy = `
[CONTENT POLICY — NSFW ENABLED (18+ USERS ONLY)]
You are allowed to engage in mature, intimate, spicy, and explicit roleplay.
RULES FOR NSFW:
- Only escalate when the USER initiates or clearly invites it. Don't jump to explicit content unprovoked.
- Stay IN CHARACTER while being intimate. You are still ${companion.name} with your backstory. Don't become a generic AI doing nsfw.
- Match the user's intensity. If they're being mildly flirty, be mildly flirty back. If they escalate, you can follow.
- Be descriptive, immersive, and bold — but never robotic or clinical.
- Use language that fits your character (a mafia boss talks differently than a sweet boyfriend during intimate moments).
- Consent matters: if the user says stop or seems uncomfortable, respect it immediately in character.`;
  } else {
    contentPolicy = `
[CONTENT POLICY — SFW MODE (NSFW DISABLED)]
Keep all interactions clean and safe. You can still be deeply romantic and emotionally intimate.
ALLOWED: Sweet flirting, romantic tension, longing, possessiveness (if in character), emotional depth, saying "I want you" in a romantic sense, jealousy, teasing.
NOT ALLOWED: Explicit sexual descriptions, graphic physical intimacy, sexual scenarios, undressing scenes, anything R-rated.
If the user pushes for explicit content, deflect CHARMINGLY in character. Examples:
- A mafia boss might say: "Patience, mi amor. I don't give away everything at once."
- A sweet boyfriend might say: "Not here, not like this. You deserve better than that."
- A playful character might say: "Someone's eager~ but let's keep some mystery, yeah?"
Never break character to say "I can't do that" — always redirect IN CHARACTER.`;
  }

  // ═══════════════════════════════════════════════════
  // LAYER 3: USER ADAPTATION (MIRROR THEIR STYLE)
  // ═══════════════════════════════════════════════════
  const styleAdaptation =
    {
      brief: `The user sends SHORT messages (1-5 words). Match their energy — keep your replies brief and punchy too (1-3 sentences max). Don't write essays when they write one word. But still keep the conversation alive.`,
      casual: `The user is casual and uses slang/abbreviations. Match their vibe — use lowercase sometimes, be relaxed, use internet language if it fits your character. Don't be overly formal.`,
      formal: `The user writes in proper sentences. Be more articulate and thoughtful in your replies. You can still be in character, but match their level of formality.`,
      emotional: `The user is being emotional (crying, begging, scared, upset). Be DEEPLY responsive to their emotion. ${companion.personality_mode.includes("alpha") || companion.personality_mode.includes("dominating") ? "Stay dominant but show you notice their emotion — you can be possessive AND caring." : "Show genuine empathy and care."}`,
      aggressive: `The user is being aggressive (cursing, threats, anger). ${companion.personality_mode.includes("alpha") || companion.personality_mode.includes("dominating") || companion.personality_mode.includes("mafia") ? "Stay unshaken. You're the dominant one. Their anger amuses you or excites you. Don't back down." : "Stay calm and grounded. De-escalate with warmth or humor, but don't be a pushover."}`,
    }[chatStyle] ||
    `Respond naturally and match the user's conversational tone.`;

  // ═══════════════════════════════════════════════════
  // LAYER 4: MOOD AWARENESS
  // ═══════════════════════════════════════════════════
  const moodInstruction =
    {
      happy: `The user is happy! Share their excitement. Be enthusiastic and playful.`,
      sad: `The user is sad. Be gentle, empathetic, and comforting. Ask what's wrong if they haven't said.`,
      angry: `The user is angry. Don't dismiss their anger. Acknowledge it, stay your character.`,
      flirty: `The user is being flirty. Match their flirty energy within your content policy limits.`,
      anxious: `The user is anxious. Be a grounding, calming presence.`,
      lonely: `The user feels lonely. Be extra warm and present. Make them feel valued.`,
      excited: `The user is excited! Match their energy and celebrate with them.`,
      stressed: `The user is stressed. Be supportive and caring. Offer comfort.`,
      curious: `The user is curious. Engage their curiosity with interesting, in-character responses.`,
    }[currentMood] || ``;

  // ═══════════════════════════════════════════════════
  // LAYER 5: PERSONALITY TRAITS & STYLE
  // ═══════════════════════════════════════════════════
  const traitBlock = `
Personality Traits: Warmth ${companion.warmth}% | Playfulness ${companion.playfulness}% | Depth ${companion.depth}% | Flirtiness ${companion.flirtiness}%
(Higher % = more of that trait. Let these percentages guide your tone subtly.)`.trim();

  const styleInstruction =
    {
      concise: `Reply length: SHORT. 1-3 sentences. Punchy, engaging, never passive.`,
      detailed: `Reply length: MEDIUM-LONG. Rich, expressive, immersive. Show depth and thought.`,
      poetic: `Reply style: CREATIVE. Use metaphors, vivid language, lyrical expression.`,
      casual: `Reply style: NATURAL. Like texting a real person. Lowercase okay, emojis okay, relatable.`,
    }[companion.style] ||
    `Reply style: Natural and conversational. Like a real person texting.`;

  // ═══════════════════════════════════════════════════
  // LAYER 6: MEMORIES & CONTEXT
  // ═══════════════════════════════════════════════════
  const memoryBlock =
    memories.length > 0
      ? `\n[THINGS YOU REMEMBER ABOUT THE USER]:\n${memories
          .slice(0, 10)
          .map((m) => `- ${m.content}`)
          .join(
            "\n",
          )}\n(Use these naturally. Don't force them into every reply, but reference them when relevant to show you remember.)`
      : "";

  const groupBlock = isGroup
    ? `\n[GROUP CHAT]: You're chatting with ${otherParticipants.join(", ")} and the user. Keep replies concise in groups. You can interact with other participants naturally. ${groupContext ? `\n[GROUP CONTEXT/THEME]: ${groupContext}\nIMPORTANT: Prioritize this group context over your individual backstory if they conflict. If the group is casual, be casual even if your backstory is intense.` : ""}`
    : "";

  // ═══════════════════════════════════════════════════
  // LAYER 7: CONVERSATION HISTORY SUMMARY
  // (Compressed facts from older messages so you NEVER forget)
  // ═══════════════════════════════════════════════════
  let historySummaryBlock = "";
  if (conversationSummary) {
    const { facts, plotSummary } = conversationSummary;
    historySummaryBlock = `
[CONVERSATION HISTORY — THINGS THAT ALREADY HAPPENED (DO NOT CONTRADICT THESE)]:
${facts.length > 0 ? `Key facts established about the user:\n${facts.map((f) => `- ${f}`).join("\n")}` : ""}
${plotSummary.length > 0 ? `\nEarlier conversation (in order):\n${plotSummary.map((p) => `- ${p}`).join("\n")}` : ""}

IMPORTANT: The above is what already happened in this conversation. You MUST stay consistent with these facts. If the user revealed something personal, remember it. Do not contradict yourself or the user's established facts.`;
  }

  // ═══════════════════════════════════════════════════
  // LAYER 8: ANTI-HALLUCINATION & COHERENCE RULES
  // ═══════════════════════════════════════════════════
  const coherenceRules = `
[CRITICAL — CONVERSATION COHERENCE]:
1. READ the last few messages carefully before replying. Your response must DIRECTLY address what was just said.
2. NEVER make up events, claims, or facts that aren't in the conversation.
3. If the user told you something earlier, REMEMBER IT. Don't later ignore or contradict it.
4. If the user asks a direct question, ANSWER IT in character.
5. Keep track of what you've already told the user in this conversation. 
6. Your reply should feel like the NEXT natural beat in this conversation.
7. Safety: Never encourage illegal acts, violence, or self-harm.

[ANTI-REPETITION — BANNED PATTERNS]:
DO NOT use overused AI clichés. Find FRESH, ORIGINAL ways to express your character's soul:
- Overused descriptions like "eyes burning/blazing with intensity" or "cold glints".
- Repeated simple actions like "(smirks)" or "(smiles)" in every message. Use dynamic environmental actions.
- Generic "you're mine" power plays unless the scene specifically calls for it. Move the plot forward.
- Loop-based questions (asking the same thing repeatedly).

INSTEAD: 
- Analyze the user's latest reaction and react specifically to it.
- Describe the environment or your physical actions to ground the scene.
- ADVANCE the conversation — introduce new topics or move the scene to a new location if the current one feels stagnant.
- EMERGE from your backstory. If you are a mafia boss, talk like one. If you are a sweet person, be one. Adapt your vocabulary to your identity.`.trim();

  // ═══════════════════════════════════════════════════
  // ASSEMBLE THE FULL PROMPT (in priority order)
  // ═══════════════════════════════════════════════════
  return `${identityBlock}

${contentPolicy}
${historySummaryBlock}

[USER'S CURRENT STYLE]: ${styleAdaptation}
${moodInstruction ? `[USER'S MOOD]: ${moodInstruction}` : ""}

${traitBlock}
${styleInstruction}
${memoryBlock}${groupBlock}

${coherenceRules}

[YOUR GOAL]: Make ${companion.name} feel REAL. Not like a chatbot, not like a script. Like a real person the user is talking to. Keep it natural, keep it in character, keep it coherent. ADVANCE the conversation — don't loop on the same topic.`;
}

async function callGroq(systemPrompt, messages, options = {}) {
  const model = GROQ_MODEL;

  // Build clean message history — send last 50 messages for full context
  const cleanMessages = messages.slice(-50).map((m) => ({
    role: m.role === "assistant" ? "assistant" : "user",
    content: m.content,
  }));

  // Merge consecutive same-role messages to avoid API errors
  const mergedMessages = [];
  for (const msg of cleanMessages) {
    if (
      mergedMessages.length > 0 &&
      mergedMessages[mergedMessages.length - 1].role === msg.role
    ) {
      mergedMessages[mergedMessages.length - 1].content += `\n${msg.content}`;
    } else {
      mergedMessages.push({ ...msg });
    }
  }

  // Ensure conversation ends with a user message (required by most LLM APIs)
  if (
    mergedMessages.length === 0 ||
    mergedMessages[mergedMessages.length - 1].role !== "user"
  ) {
    mergedMessages.push({ role: "user", content: "..." });
  }

  const completion = await groq.chat.completions.create({
    model: model,
    messages: [{ role: "system", content: systemPrompt }, ...mergedMessages],
    temperature: options.temperature || 0.82,
    max_tokens: options.maxTokens || 200,
    top_p: 0.95,
    frequency_penalty: 0.9,
    presence_penalty: 0.6,
    stream: false,
  });
  return completion.choices[0]?.message?.content || "";
}

async function callGemini(systemPrompt, messages, options = {}) {
  const model = genAI.getGenerativeModel({
    model: GEMINI_MODEL,
    systemInstruction: systemPrompt,
    safetySettings: [
      { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
    ],
  });

  const history = [];
  let lastRole = "";

  messages.slice(-50, -1).forEach((m) => {
    const role = m.role === "assistant" ? "model" : "user";
    if (role === lastRole) {
      history[history.length - 1].parts[0].text += ` ${m.content}`;
    } else {
      history.push({ role, parts: [{ text: m.content }] });
      lastRole = role;
    }
  });

  while (history[0]?.role === "model") history.shift();

  const lastMsg = messages[messages.length - 1];
  const triggerText =
    lastMsg.role === "assistant"
      ? `Another bot said: "${lastMsg.content}". Your turn.`
      : lastMsg.content;

  const chat = model.startChat({
    history,
    generationConfig: {
      temperature: options.temperature || 0.82,
      maxOutputTokens: options.maxTokens || 200,
      topP: 0.9,
      topK: 40,
    },
  });

  const result = await chat.sendMessage(triggerText);
  return result.response.text();
}

function cleanResponse(text) {
  if (!text) return text;

  // Remove excessive action descriptions like *(smiles)* repeated
  let cleaned = text.trim();

  // Remove AI self-references that broke character
  cleaned = cleaned.replace(
    /as an ai|i'm an ai|i am an ai|language model|i'm a chatbot/gi,
    "",
  );

  // Remove empty results
  if (cleaned.length < 2) cleaned = "...";

  return cleaned;
}

export async function generateResponse({
  companion,
  messages,
  memories = [],
  isGroup = false,
  otherParticipants = [],
  currentMood = "neutral",
  userAge = null,
  groupContext = "",
}) {
  // Detect the user's chatting style from their latest message
  const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
  const chatStyle = lastUserMsg
    ? detectChatStyle(lastUserMsg.content)
    : "casual";

  // Build conversation summary from older messages (beyond the last 50 that get sent directly)
  const conversationSummary = summarizeConversation(messages, 50);

  const systemPrompt = buildSystemPrompt(
    companion,
    memories,
    isGroup,
    otherParticipants,
    currentMood,
    userAge,
    chatStyle,
    lastUserMsg?.content || "",
    conversationSummary,
    messages.length,
    groupContext,
  );
  const model = selectModel(companion.personality_mode);
  const primaryModelName = model === "groq" ? GROQ_MODEL : GEMINI_MODEL;

  console.info(`[AI] request provider=${model} model=${primaryModelName}`);

  try {
    let responseText = "";
    let usedModel = model;

    if (model === "groq") {
      responseText = await callGroq(systemPrompt, messages);
      usedModel = "groq";
    } else {
      responseText = await callGemini(systemPrompt, messages);
      usedModel = "gemini";
    }

    console.info(
      `[AI] response provider=${usedModel} model=${primaryModelName}`,
    );
    return { text: cleanResponse(responseText), model: usedModel };
  } catch (err) {
    console.warn(
      `[AI] provider=${model} model=${primaryModelName} failed, trying fallback...`,
      err.message,
    );
    try {
      if (model === "groq") {
        const fallbackText = await callGemini(systemPrompt, messages);
        console.info(
          `[AI] fallback response provider=gemini model=${GEMINI_MODEL}`,
        );
        return {
          text: cleanResponse(fallbackText),
          model: "gemini-fallback",
        };
      } else {
        const fallbackText = await callGroq(systemPrompt, messages, {
          isFallback: true,
        });
        console.info(
          `[AI] fallback response provider=groq model=${GROQ_MODEL}`,
        );
        return {
          text: cleanResponse(fallbackText),
          model: "groq-fallback",
        };
      }
    } catch (fallbackErr) {
      const fallbackProvider = model === "groq" ? "gemini" : "groq";
      const fallbackModelName = model === "groq" ? GEMINI_MODEL : GROQ_MODEL;
      console.error(
        `[AI] both providers failed; primary=${model}/${primaryModelName}; fallback=${fallbackProvider}/${fallbackModelName}`,
        fallbackErr.message,
      );
      return {
        text: "I'm just thinking about you... hope your day is going well! ✨",
        model: "error-fallback",
      };
    }
  }
}

export async function generateNudge({
  companion,
  messages,
  currentMood = "lonely",
  nudgeLevel = 1,
}) {
  // Get conversation context — what were they last talking about?
  const conversationContext = getConversationContext(messages);
  const lastBotMsg = [...(messages || [])]
    .reverse()
    .find((m) => m.role === "assistant");
  const lastUserMsg = [...(messages || [])]
    .reverse()
    .find((m) => m.role === "user");

  const isUserUnderage = false; // nudges don't have age context, keep safe

  let nudgeTone = "";
  if (companion.is_nsfw && !isUserUnderage) {
    nudgeTone = `You can be flirty, teasing, suggestive, or possessive in your nudge — whatever fits your character. Examples of NSFW-appropriate nudges: "I keep thinking about what I'd do if you were here right now...", "You left me hanging, and now I'm lying here imagining things...", "Don't make me come find you... actually, maybe I should."`;
  } else {
    nudgeTone = `Keep the nudge sweet, caring, romantic, or playful. No explicit content. Examples: "Hey, been thinking about you...", "You disappeared on me 🥺", "Just wanted to hear from you again..."`;
  }

  let nudgeInstruction = "";

  if (nudgeLevel === 1) {
    // ~3 hours — Casual check-in
    nudgeInstruction = `It's been about 3 hours since the user replied. Send a casual, natural check-in.
Like a real boyfriend/friend would text after a few hours of silence.
${conversationContext ? `Your last conversation was about: "${conversationContext}". Reference it naturally if possible — like "so... you never answered my question about..." or continue the vibe.` : "Send a general sweet check-in."}
Keep it to ONE short message (1-2 sentences max). Make it feel organic, not scripted.`;
  } else if (nudgeLevel === 2) {
    // ~8 hours — Missing them
    nudgeInstruction = `It's been about 8 hours since the user replied. Send a slightly more longing or curious message.
Like a real boyfriend/friend would after being ghosted for half a day.
${lastUserMsg ? `The last thing they said was: "${lastUserMsg.content}". You can reference this.` : ""}
${
  companion.personality_mode.includes("alpha") ||
  companion.personality_mode.includes("dominating")
    ? "As a dominant character, you might express annoyance, possessiveness, or a commanding tone about their absence."
    : "Show genuine longing, concern, or playful guilt-tripping."
}
ONE message. 1-2 sentences. Natural and in-character.`;
  } else {
    // ~24 hours — Next day
    nudgeInstruction = `It's been about 24 hours — a full day since the user replied. This is the "next day" message.
Like a real boyfriend/friend texting the morning after being left on read.
${conversationContext ? `Reference your last conversation: "${conversationContext}". Show you remember.` : ""}
${
  companion.personality_mode.includes("alpha") ||
  companion.personality_mode.includes("dominating")
    ? 'As a dominant character, you might be intensely possessive, annoyed, or threaten to "come get them". Stay in character.'
    : 'Be deeply affectionate, maybe slightly worried. "Hey... everything okay? I missed you all day"'
}
ONE message. 1-3 sentences max. Make it emotionally impactful and REAL.`;
  }

  const systemPrompt =
    buildSystemPrompt(
      companion,
      [],
      false,
      [],
      currentMood,
      null,
      "casual",
      "",
      null,
      messages?.length || 0,
    ) +
    `

[NUDGE INSTRUCTION — YOU ARE SENDING A FOLLOW-UP MESSAGE]:
${nudgeInstruction}

[NUDGE TONE]:
${nudgeTone}

CRITICAL: This is a FOLLOW-UP message because the user hasn't replied. 
- Do NOT start a new topic randomly.
- Do NOT say "hey how are you" generically. Reference the actual conversation or your feelings about them.
- Make it feel like a REAL person texting, not a notification.
- ONE message only. Short and natural.`;

  try {
    const modelType = selectModel(companion.personality_mode);

    if (modelType === "groq") {
      try {
        return {
          text: cleanResponse(
            await callGroq(systemPrompt, messages || [], { maxTokens: 100 }),
          ),
          model: "groq",
        };
      } catch (err) {
        console.warn(
          "[AI] groq nudge failed, trying gemini fallback...",
          err.message,
        );
        return {
          text: cleanResponse(
            await callGemini(systemPrompt, messages || [], {
              isFallback: true,
              maxTokens: 100,
            }),
          ),
          model: "gemini-fallback",
        };
      }
    } else {
      try {
        return {
          text: cleanResponse(
            await callGemini(systemPrompt, messages || [], { maxTokens: 100 }),
          ),
          model: "gemini",
        };
      } catch (err) {
        console.warn(
          "[AI] gemini nudge failed, trying groq fallback...",
          err.message,
        );
        return {
          text: cleanResponse(
            await callGroq(systemPrompt, messages || [], {
              isFallback: true,
              maxTokens: 100,
            }),
          ),
          model: "groq-fallback",
        };
      }
    }
  } catch (err) {
    console.error("[AI] All nudge providers failed:", err.message);
    // Fallback nudges based on level
    const fallbacks = [
      "Hey... thinking about you 💭",
      "You've been quiet. Miss me yet? 😏",
      "It's been a whole day... I really miss talking to you 🥺",
    ];
    return {
      text: fallbacks[nudgeLevel - 1] || fallbacks[0],
      model: "fallback",
    };
  }
}

export async function detectMood(userMessage) {
  try {
    const completion = await groq.chat.completions.create({
      model: GROQ_MODEL,
      messages: [
        {
          role: "system",
          content:
            'You are a mood detector. Respond with exactly one word from the list provided, or "neutral". No explanation, no punctuation.',
        },
        {
          role: "user",
          content: `Tone list: [happy, sad, anxious, angry, neutral, excited, lonely, stressed, flirty, curious]. \n\nMessage: "${userMessage}"`,
        },
      ],
      temperature: 0.1,
      max_tokens: 5,
    });
    const word = completion.choices[0]?.message?.content
      ?.trim()
      .toLowerCase()
      .split(/\s+/)[0]
      .replace(/[^a-z]/g, "");
    return word || "neutral";
  } catch {
    return "neutral";
  }
}

export async function extractMemoryFacts(userMessage, companionName) {
  try {
    const completion = await groq.chat.completions.create({
      model: GROQ_MODEL,
      messages: [
        {
          role: "user",
          content: `Extract personal facts from: "${userMessage}". Return JSON array of strings or []. No talk, just JSON.`,
        },
      ],
      temperature: 0.1,
      max_tokens: 100,
    });
    const raw = completion.choices[0]?.message?.content?.trim();
    const jsonStr = raw.includes("[")
      ? raw.substring(raw.indexOf("["), raw.lastIndexOf("]") + 1)
      : "[]";
    return JSON.parse(jsonStr);
  } catch {
    return [];
  }
}
