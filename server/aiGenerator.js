/**
 * Secure AI Game & Unlimited Quiz Generator
 * Supports:
 *  - Groq API (gsk_... -> llama-3.3-70b-versatile, fast & free tier!)
 *  - xAI Grok API (xai-... -> grok-3-mini)
 *  - Google Gemini API (GEMINI_API_KEY)
 *  - OpenAI API (OPENAI_API_KEY)
 * Automatically falls back to the built-in kid-safe procedural generator if offline or rate-limited.
 */

const SAFETY_SYSTEM_PROMPT = `You are a joyful, child-safe family game designer for a private family app called "Baba & Daughters" (players: Baba the dad/host, Maheen who loves advanced spelling/crosswords/detective riddles/logic/GK, and Mahnoor who is 5 years old, cannot read yet, and needs big picture/emoji clues with warm spoken audio instructions).
STRICT RULES:
1. All content MUST be 100% wholesome, kind, cheerful, and age-appropriate for young children.
2. Never include violence, scary monsters, danger, or mature themes.
3. For Mahnoor (age 5), always include simple spoken audioText and clear emoji/picture options.
4. Return ONLY valid JSON matching the exact schema requested.`;

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const THEME_LIBRARY = [
  {
    keywords: ['puppy', 'dog', 'pet', 'cat', 'kitten', 'animal', 'rescue'],
    titlePrefix: 'The Rescue of Little',
    heroName: 'Coco the Puppy',
    emoji: '🐶',
    locations: ['Sunny Meadow', 'Bubble Brook', 'Cozy Barn'],
    pictureItems: [
      { label: '🐶', spoken: 'cute puppy', distractors: ['🚗', '⏰', '☂️'] },
      { label: '🦴', spoken: 'yummy puppy bone', distractors: ['📚', '⚽', '🧤'] },
      { label: '🦋', spoken: 'colorful butterfly', distractors: ['🪑', '🔑', '🌙'] }
    ]
  },
  {
    keywords: ['space', 'planet', 'rocket', 'star', 'moon', 'astronaut', 'alien'],
    titlePrefix: 'Starlight Mission:',
    heroName: 'Captain Comet',
    emoji: '🚀',
    locations: ['Moon Crater Station', 'Saturn Ring Bridge', 'Galaxy Candy Lab'],
    pictureItems: [
      { label: '🚀', spoken: 'fast rocket ship', distractors: ['🍌', '🦆', '🏠'] },
      { label: '🪐', spoken: 'planet with rings', distractors: ['🧁', '🚲', '🎸'] },
      { label: '⭐', spoken: 'bright golden star', distractors: ['🧦', '🍎', '🐟'] }
    ]
  },
  {
    keywords: ['cake', 'birthday', 'party', 'sweet', 'bakery', 'chocolate', 'ice cream'],
    titlePrefix: 'The Great Mystery of',
    heroName: 'The Rainbow Birthday Cake',
    emoji: '🎂',
    locations: ['Sprinkle Kitchen', 'Balloon Hall', 'Magic Pantry'],
    pictureItems: [
      { label: '🎂', spoken: 'yummy birthday cake', distractors: ['🪨', '🥾', '🧹'] },
      { label: '🎈', spoken: 'floating red balloon', distractors: ['📚', '🥒', '⚓'] },
      { label: '🍓', spoken: 'sweet red strawberry', distractors: ['🚗', '🧭', '🔑'] }
    ]
  },
  {
    keywords: ['jungle', 'dino', 'dinosaur', 'forest', 'safari', 'lion', 'treasure', 'pirate', 'island', 'park'],
    titlePrefix: 'Treasure Quest:',
    heroName: 'The Golden Crown',
    emoji: '🏝️',
    locations: ['Emerald Bridge', 'Parrot Waterfall', 'Crystal Cave'],
    pictureItems: [
      { label: '🦁', spoken: 'friendly lion', distractors: ['🍦', '📱', '✈️'] },
      { label: '👑', spoken: 'shiny golden crown', distractors: ['🥦', '🧦', '✏️'] },
      { label: '🦜', spoken: 'colorful parrot', distractors: ['🚌', '⏰', '🪑'] }
    ]
  }
];

const MAHEEN_LOGIC_POOL = [
  {
    question: 'Code Lock! Complete the number pattern to open the secret door: 2, 6, 12, 20, ?',
    options: ['28', '30', '32', '24'],
    correctIndex: 1,
    hint: 'Look at the jump each time: +4, +6, +8, so next is +10!'
  },
  {
    question: 'Detective Riddle: I have cities without houses, rivers without water, and forests without trees. What am I?',
    options: ['A Dream', 'A Map', 'A Cloud', 'A Mirror'],
    correctIndex: 1,
    hint: 'Explorers use me to find treasure!'
  },
  {
    question: 'Logic Clue: Baba has 3 keys — Gold, Silver, and Bronze. The treasure key is NOT Gold and NOT the heaviest (Bronze). Which key opens it?',
    options: ['Gold Key', 'Silver Key', 'Bronze Key', 'Wooden Key'],
    correctIndex: 1,
    hint: 'Rule out Gold and Bronze!'
  },
  {
    question: 'Compass Puzzle: You walk North 5 steps, turn Right (East) 5 steps, and turn Right again. Which direction are you facing now?',
    options: ['North', 'West', 'South', 'East'],
    correctIndex: 2,
    hint: 'North -> Right is East -> Right again is South!'
  },
  {
    question: 'Science Clue: Which planet in our solar system is famous for its giant icy rings?',
    options: ['Mars', 'Mercury', 'Saturn', 'Venus'],
    correctIndex: 2,
    hint: 'It starts with the letter S!'
  },
  {
    question: 'Word Cipher: Shift every letter back by 1 (B→A, C→B). What does "D B U" spell?',
    options: ['DOG', 'CAT', 'SUN', 'HAT'],
    correctIndex: 1,
    hint: 'D goes to C, B goes to A, U goes to T!'
  },
  {
    question: 'Time Mystery: Our mission started at 3:15 and takes 45 minutes. What time will we finish?',
    options: ['3:55', '4:00', '4:15', '3:50'],
    correctIndex: 1,
    hint: '15 minutes + 45 minutes = 60 minutes = 1 full hour!'
  }
];

const QUIZ_POOL_MAHEEN = [
  {
    emoji: '🌍',
    question: 'Which ocean is the largest and deepest on Earth?',
    options: ['Atlantic Ocean', 'Pacific Ocean', 'Indian Ocean', 'Arctic Ocean'],
    correctIndex: 1,
    hint: 'Its name means peaceful!'
  },
  {
    emoji: '🧪',
    question: 'What gas do plants breathe IN to make food from sunlight?',
    options: ['Oxygen', 'Carbon Dioxide', 'Helium', 'Neon'],
    correctIndex: 1,
    hint: 'It is also called CO2!'
  },
  {
    emoji: '🐙',
    question: 'How many hearts does an octopus have?',
    options: ['1', '2', '3', '4'],
    correctIndex: 2,
    hint: 'More than two!'
  },
  {
    emoji: '🧭',
    question: 'Which continent has the most countries?',
    options: ['Asia', 'Europe', 'Africa', 'South America'],
    correctIndex: 2,
    hint: 'Home to the Sahara Desert and Nile River!'
  },
  {
    emoji: '⚡',
    question: 'Which travels faster: light or sound?',
    options: ['Sound', 'Light', 'Both are equal', 'Depends on wind'],
    correctIndex: 1,
    hint: 'That is why you see lightning before hearing thunder!'
  }
];

const QUIZ_POOL_MAHNOOR = [
  {
    emoji: '🐘',
    question: 'Tap the Elephant!',
    audioText: 'Mahnoor! Tap the big grey elephant with a long trunk!',
    options: ['🐘', '🐝', '🐟', '🐔'],
    correctIndex: 0,
    hint: 'It sprays water with its trunk!'
  },
  {
    emoji: '☀️',
    question: 'Tap the bright Sun!',
    audioText: 'Look up in the sky, Mahnoor! Tap the bright yellow sun!',
    options: ['☀️', '🛋️', '🥾', '🧁'],
    correctIndex: 0,
    hint: 'It is yellow and round!'
  },
  {
    emoji: '🍌',
    question: 'Tap the yellow Banana!',
    audioText: 'Yum yum! Which yellow fruit do monkeys love to eat?',
    options: ['🍌', '🥦', '🥕', '🍄'],
    correctIndex: 0,
    hint: 'Peel it before eating!'
  },
  {
    emoji: '✈️',
    question: 'Tap the Airplane!',
    audioText: 'Zoom! Tap the airplane that flies high in the clouds!',
    options: ['🚢', '✈️', '🚲', '🚂'],
    correctIndex: 1,
    hint: 'It has two big wings!'
  },
  {
    emoji: '🐼',
    question: 'Tap the cute Panda!',
    audioText: 'Tap the cute black and white panda bear!',
    options: ['🐼', '🦩', '🐊', '🐙'],
    correctIndex: 0,
    hint: 'Black ears and black spots around its eyes!'
  }
];

// Built-in Dynamic Park Challenge Generator Pool (Riddles, Spelling, Scramble, Vocabulary!)
const DYNAMIC_PARK_POOLS = {
  riddle: {
    mahnoor: [
      { emoji: '🐝', prompt: 'Tap who makes yummy honey!', audioText: 'Mahnoor! I buzz around flowers and make sweet yellow honey! Tap my picture!', options: ['🐝', '🐳', '🚗', '👟'], correctIndex: 0, hint: 'Buzz buzz! Yellow and black stripes!' },
      { emoji: '🐸', prompt: 'Tap the green hopper!', audioText: 'Mahnoor! I am green, I sit on lily pads, and I say ribbit! Tap my picture!', options: ['🦁', '🐸', '✈️', '🎂'], correctIndex: 1, hint: 'Ribbit ribbit!' },
      { emoji: '🌧️', prompt: 'Tap what keeps you dry!', audioText: 'Mahnoor! When rain falls from the clouds, what keeps you dry? Tap the umbrella!', options: ['☂️', '🍦', '⚽', '🎸'], correctIndex: 0, hint: 'Hold it over your head in the rain!' },
      { emoji: '🐢', prompt: 'Tap the animal with a shell!', audioText: 'Mahnoor! I walk very slowly and carry my little green house on my back! Tap my picture!', options: ['🐦', '🐢', '🍌', '🎈'], correctIndex: 1, hint: 'Slow and steady green turtle!' }
    ],
    maheen: [
      { emoji: '🪞', prompt: 'Riddle: I look right back at you whenever you smile, yet I have no eyes or heart. What am I?', options: ['A Shadow', 'A Mirror', 'A Painting', 'A Cloud'], correctIndex: 1, hint: 'You check your hair in me every morning!' },
      { emoji: '⏰', prompt: 'Riddle: I have hands that can never clap and a face that never frowns. What am I?', options: ['A Clock', 'A Robot', 'A Statue', 'A Book'], correctIndex: 0, hint: 'Tick-tock!' },
      { emoji: '🧽', prompt: 'Riddle: I am full of holes, yet I can still hold lots of water. What am I?', options: ['A Bucket', 'A Sponge', 'A Net', 'A Straw'], correctIndex: 1, hint: 'Used for washing dishes or bubbles!' },
      { emoji: '🎹', prompt: 'Riddle: I have 88 keys, yet I cannot unlock a single door. What am I?', options: ['A Treasure Chest', 'A Piano', 'A Map', 'A Computer'], correctIndex: 1, hint: 'Play music on my black and white keys!' }
    ]
  },
  spelling: {
    mahnoor: [
      { emoji: '🍎', prompt: 'Tap the first letter for APPLE!', audioText: 'Mahnoor! Look at the red Apple! A-A-Apple starts with letter A! Tap the letter A!', options: ['🅰️ A', '🅱️ B', '🐱 C', '🐶 D'], correctIndex: 0, hint: 'A for Apple!' },
      { emoji: '🐶', prompt: 'Tap the first letter for DOG!', audioText: 'Mahnoor! Woof woof! D-D-Dog starts with letter D! Tap the letter D!', options: ['☀️ S', '🐶 D', '🐟 F', '🍌 B'], correctIndex: 1, hint: 'D for Dog!' },
      { emoji: '☀️', prompt: 'Tap the first letter for SUN!', audioText: 'Mahnoor! S-S-Sun shines in the sky! Tap the letter S!', options: ['🌙 M', '☀️ S', '🍎 A', '🐸 F'], correctIndex: 1, hint: 'S for Sun!' }
    ],
    maheen: [
      { emoji: '🦋', prompt: 'Spelling Detective! Spot the CORRECT spelling:', options: ['BUTERFLY', 'BUTTERFLY', 'BUTTERFLIE', 'BATTERFLY'], correctIndex: 1, hint: 'Two Ts and ends with FLY!' },
      { emoji: '🏰', prompt: 'Spelling Detective! Which spelling is CORRECT?', options: ['ADVENTURE', 'ADVANTURE', 'ADVENCHER', 'ADVENTUR'], correctIndex: 0, hint: 'AD-VEN-TURE!' },
      { emoji: '💎', prompt: 'Spelling Detective! Fix the typo in "TRESURE":', options: ['TRESHURE', 'TREASUR', 'TREASURE', 'TREAZURE'], correctIndex: 2, hint: 'Has E-A in the middle and ends with E!' },
      { emoji: '🌈', prompt: 'Spelling Detective! Spot the CORRECT spelling:', options: ['BEUTIFUL', 'BEAUTIFULL', 'BEAUTIFUL', 'BYUTIFUL'], correctIndex: 2, hint: 'B-E-A-U-T-I-F-U-L (only one L at the end!)' }
    ]
  },
  vocab: {
    mahnoor: [
      { emoji: '🍓', prompt: 'Tap the SWEET fruit!', audioText: 'Mahnoor! Tap the sweet red fruit you can eat!', options: ['🍓', '🪨', '🔑', '🪑'], correctIndex: 0, hint: 'Yummy red strawberry!' },
      { emoji: '🚀', prompt: 'Tap the FAST rocket!', audioText: 'Mahnoor! Which one zooms SUPER FAST into outer space?', options: ['🐌', '🚀', '🐢', '🛏️'], correctIndex: 1, hint: 'Zoom! Blast off!' }
    ],
    maheen: [
      { emoji: '🦁', prompt: 'Vocabulary Challenge: What does "COURAGEOUS" mean?', options: ['Very sleepy', 'Brave and fearless', 'Super loud', 'Very tiny'], correctIndex: 1, hint: 'Think of a brave lion!' },
      { emoji: '🔍', prompt: 'Vocabulary Challenge: What does "CURIOUS" mean?', options: ['Eager to learn and discover', 'Angry about rain', 'Ready for a nap', 'Afraid of puzzles'], correctIndex: 0, hint: 'Every great detective is this!' },
      { emoji: '✨', prompt: 'Vocabulary Challenge: What does "MAGNIFICENT" mean?', options: ['Broken and old', 'Extremely impressive and wonderful', 'Boring', 'Invisible'], correctIndex: 1, hint: 'Like a shining magical castle!' }
    ]
  }
};

function buildLocalGeneratedPack(prompt, mode = 'auto') {
  const lower = (prompt || '').toLowerCase();
  const isQuiz = mode === 'quiz' || (mode === 'auto' && lower.includes('quiz') && !lower.includes('mystery') && !lower.includes('detective') && !lower.includes('adventure') && !lower.includes('rescue'));

  let theme = THEME_LIBRARY.find((t) => t.keywords.some((k) => lower.includes(k)));
  if (!theme) {
    theme = THEME_LIBRARY[Math.floor(Math.random() * THEME_LIBRARY.length)];
  }

  const minMatch = lower.match(/(\d+)\s*[- ]?\s*min/);
  const durationMinutes = minMatch ? Math.min(30, Math.max(5, parseInt(minMatch[1], 10))) : 15;

  if (isQuiz) {
    const maheenQs = shuffleArray(QUIZ_POOL_MAHEEN).slice(0, 4).map((q, idx) => ({
      ...q,
      id: `ai-q-m-${Date.now()}-${idx}`,
      target: 'maheen',
      difficulty: 'advanced'
    }));
    const mahnoorQs = shuffleArray(QUIZ_POOL_MAHNOOR).slice(0, 4).map((q, idx) => ({
      ...q,
      id: `ai-q-n-${Date.now()}-${idx}`,
      target: 'mahnoor',
      difficulty: 'picture-audio'
    }));

    return {
      id: `ai-quiz-${Date.now()}`,
      type: 'quiz',
      title: `Custom Family Quiz: ${prompt.slice(0, 42)}${prompt.length > 42 ? '…' : ''}`,
      prompt,
      durationMinutes,
      approved: false,
      source: 'local-ai-engine',
      createdAt: new Date().toISOString(),
      questions: shuffleArray([...maheenQs, ...mahnoorQs])
    };
  }

  const logicClues = shuffleArray(MAHEEN_LOGIC_POOL).slice(0, 3);
  const pics = shuffleArray(theme.pictureItems);

  const stages = [0, 1, 2].map((idx) => {
    const pic = pics[idx % pics.length];
    const shuffledOptions = shuffleArray([pic.label, ...pic.distractors]);
    const correctPicIdx = shuffledOptions.indexOf(pic.label);
    return {
      id: `stage-${idx + 1}`,
      location: theme.locations[idx],
      emoji: `${theme.emoji}✨`,
      maheenClue: logicClues[idx],
      mahnoorClue: {
        question: `Tap the ${pic.spoken}!`,
        audioText: `Explorer Mahnoor! Can you find and tap the ${pic.spoken}?`,
        options: shuffledOptions,
        correctIndex: correctPicIdx,
        hint: `Look closely for the ${pic.spoken}!`
      }
    };
  });

  return {
    id: `ai-adv-${Date.now()}`,
    type: 'mystery',
    title: `${theme.titlePrefix} ${theme.heroName}`,
    prompt,
    durationMinutes,
    approved: false,
    source: 'local-ai-engine',
    createdAt: new Date().toISOString(),
    storyIntro: `Special Mission from Baba: "${prompt}". Maheen will crack the tricky detective clues, Mahnoor will spot the picture clues with voice guidance, and Baba will cheer and guide the team!`,
    stages,
    victoryMessage: `🎉 Mission Accomplished! Baba, Maheen & Mahnoor solved "${theme.titlePrefix} ${theme.heroName}" together!`
  };
}

async function callGeminiJson(userPrompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: `${SAFETY_SYSTEM_PROMPT}\n\n${userPrompt}` }] }],
        generationConfig: { responseMimeType: 'application/json' }
      })
    }
  );
  if (!response.ok) return null;
  const json = await response.json();
  const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  return text ? JSON.parse(text) : null;
}

function extractJsonObject(rawText) {
  const cleaned = String(rawText || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('Model did not return valid JSON');
  }
}

async function callOpenAiCompatibleJson({ url, apiKey, model, fallbackModels = [], userPrompt }) {
  const candidates = [model, ...fallbackModels.filter((m) => m && m !== model)];
  let lastError = null;

  for (const currentModel of candidates) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: currentModel,
          temperature: 0.85,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SAFETY_SYSTEM_PROMPT },
            { role: 'user', content: userPrompt }
          ]
        })
      });
      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        throw new Error(`HTTP ${response.status} (${currentModel}): ${errText.slice(0, 160)}`);
      }
      const json = await response.json();
      const text = json?.choices?.[0]?.message?.content;
      if (!text) throw new Error(`Empty response from ${currentModel}`);
      return extractJsonObject(text);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('All AI model candidates failed');
}

export function getActiveAiProvider() {
  const rawGrok = (process.env.GROQ_API_KEY || process.env.GROK_API_KEY || process.env.XAI_API_KEY || '').trim();
  if (rawGrok && !rawGrok.startsWith('PASTE_')) {
    if (rawGrok.startsWith('xai-') || (process.env.XAI_API_KEY && !rawGrok.startsWith('gsk_'))) {
      return {
        name: 'xai-grok',
        url: 'https://api.x.ai/v1/chat/completions',
        apiKey: rawGrok,
        model: process.env.GROK_MODEL || 'grok-3-mini',
        fallbackModels: ['grok-2-latest']
      };
    }
    return {
      name: 'groq',
      url: 'https://api.groq.com/openai/v1/chat/completions',
      apiKey: rawGrok,
      model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
      fallbackModels: ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b']
    };
  }
  const gem = (process.env.GEMINI_API_KEY || '').trim();
  if (gem && !gem.startsWith('PASTE_')) {
    return { name: 'gemini', apiKey: gem, model: 'gemini-2.0-flash', fallbackModels: [] };
  }
  const oai = (process.env.OPENAI_API_KEY || '').trim();
  if (oai && !oai.startsWith('PASTE_')) {
    return {
      name: 'openai',
      url: 'https://api.openai.com/v1/chat/completions',
      apiKey: oai,
      model: 'gpt-4o-mini',
      fallbackModels: []
    };
  }
  return null;
}

async function callActiveLlmJson(userPrompt) {
  const provider = getActiveAiProvider();
  if (!provider) return null;
  if (provider.name === 'gemini') {
    const parsed = await callGeminiJson(userPrompt);
    return parsed ? { parsed, source: 'gemini-api' } : null;
  }
  const parsed = await callOpenAiCompatibleJson({
    url: provider.url,
    apiKey: provider.apiKey,
    model: provider.model,
    fallbackModels: provider.fallbackModels || [],
    userPrompt
  });
  return parsed ? { parsed, source: `${provider.name}-api` } : null;
}

export async function generateFamilyContent(prompt, mode = 'auto', customTitle = '') {
  const schemaDesc =
    mode === 'quiz'
      ? `{ "type": "quiz", "title": string, "durationMinutes": number, "questions": [ { "target": "maheen"|"mahnoor"|"all", "difficulty": "advanced"|"picture-audio"|"family", "emoji": string, "question": string, "audioText": string, "options": [string,string,string,string], "correctIndex": 0|1|2|3, "hint": string } ] }`
      : `{ "type": "mystery", "title": string, "durationMinutes": number, "storyIntro": string, "stages": [ { "id": string, "location": string, "emoji": string, "maheenClue": { "question": string, "options": [string,string,string,string], "correctIndex": 0|1|2|3, "hint": string }, "mahnoorClue": { "question": string, "audioText": string, "options": [string,string,string,string], "correctIndex": 0|1|2|3, "hint": string } } ], "victoryMessage": string }`;

  const nonce = Math.floor(Math.random() * 999999);
  const titleHint = customTitle.trim() ? `Use this exact title: "${customTitle.trim()}".` : 'Invent a fresh, unique, creative title (never repeat generic titles).';
  const reqPrompt = `Baba's Request (unique seed #${nonce}): ${prompt}\n${titleHint}\nGenerate 3 rich stages (or 8 brand-new questions for quiz) with cute single-emoji picture options for 5-year-old Mahnoor + spoken audioText. Return strictly valid JSON:\n${schemaDesc}`;

  try {
    const res = await callActiveLlmJson(reqPrompt);
    if (res?.parsed) {
      return {
        ...res.parsed,
        title: customTitle.trim() || res.parsed.title || `Family Adventure #${nonce % 100}`,
        id: `ai-${Date.now()}`,
        prompt,
        approved: false,
        source: res.source,
        createdAt: new Date().toISOString()
      };
    }
  } catch (err) {
    console.warn('[AI Generator] External API failed, using built-in family generator:', err.message);
  }
  const local = buildLocalGeneratedPack(prompt, mode);
  if (customTitle.trim()) local.title = customTitle.trim();
  else local.title = `${local.title} #${Math.floor(10 + Math.random() * 89)}`;
  return local;
}

const UNLIMITED_TOPICS = [
  'World Geography & Landmarks', 'Space & Planets', 'Amazing Animals & Nature',
  'Fun Science & Inventions', 'Ocean Creatures', 'Fairy Tales & Cartoons',
  'Food, Fruits & Healthy Eating', 'Sports, Music & Art', 'Brain Teasers & Logic',
  'Dinosaurs & Ancient Wonders', 'Weather & Seasons', 'Everyday Super Objects'
];

/**
 * Generates an UNLIMITED fresh batch of questions (both Maheen/Baba + 5-yr-old Mahnoor picture questions!)
 */
export async function generateUnlimitedQuizBatch({ topic = '', mode = 'family-sync', count = 8 }) {
  const randomTopic = topic.trim() || UNLIMITED_TOPICS[Math.floor(Math.random() * UNLIMITED_TOPICS.length)];
  const nonce = Math.floor(Math.random() * 999999);

  const reqPrompt = `Create ${count} BRAND-NEW, creative, never-repeated family quiz questions about "${randomTopic}" (variation seed #${nonce}).
Include:
- Half the questions with "target": "maheen", "mode": "gk", "difficulty": "advanced" (fun clever questions for an older kid & dad).
- Half the questions with "target": "mahnoor", "mode": "picture", "difficulty": "picture-audio" (for a 5-year-old who CANNOT read: each option MUST start with a clear single emoji like "🦁", "🍌", "🚗", "🌈", and include a super warm spoken "audioText" like "Mahnoor! Tap the picture of...").
Return ONLY valid JSON:
{ "topic": string, "questions": [ { "target": "maheen"|"mahnoor"|"all", "mode": "gk"|"picture"|"five-second"|"baba-test", "difficulty": "advanced"|"picture-audio"|"family", "emoji": string, "question": string, "audioText": string, "options": [string,string,string,string], "correctIndex": 0|1|2|3, "hint": string } ] }`;

  try {
    const res = await callActiveLlmJson(reqPrompt);
    if (res?.parsed?.questions?.length >= 4) {
      return {
        ok: true,
        source: res.source,
        topic: res.parsed.topic || randomTopic,
        questions: res.parsed.questions.map((q, i) => ({
          ...q,
          id: `ai-unlim-${Date.now()}-${i}`
        }))
      };
    }
  } catch (err) {
    console.warn('[Unlimited Quiz AI] External API failed, using local pool:', err.message);
  }

  // Fallback local shuffled batch so game NEVER breaks
  const localMix = shuffleArray([
    ...QUIZ_POOL_MAHEEN.map((q, i) => ({ ...q, id: `loc-m-${Date.now()}-${i}`, target: 'maheen', mode: 'gk', difficulty: 'advanced' })),
    ...QUIZ_POOL_MAHNOOR.map((q, i) => ({ ...q, id: `loc-n-${Date.now()}-${i}`, target: 'mahnoor', mode: 'picture', difficulty: 'picture-audio' }))
  ]).slice(0, count);
  return { ok: true, source: 'local-ai-engine', topic: randomTopic, questions: localMix };
}

/**
 * Dynamic low-cost AI challenge generator for Baba's Adventure Park!
 */
export async function generateParkChallenge({ playerId = 'maheen', challengeType = 'riddle', streak = 0 }) {
  const isMahnoor = playerId === 'mahnoor';
  const levelLabel = isMahnoor ? '5-year-old non-reader (single emoji picture options + friendly spoken audioText)' : streak >= 3 ? 'challenging smart kid' : 'intermediate kid';
  const nonce = Math.floor(Math.random() * 999999);

  const reqPrompt = `Create 1 brand-new fun "${challengeType}" challenge (seed #${nonce}) for ${playerId} (${levelLabel}) in Baba's Adventure Park. Return strict JSON: { "emoji": string, "prompt": string, "audioText": string, "options": [string,string,string,string], "correctIndex": 0|1|2|3, "hint": string }`;

  try {
    const res = await callActiveLlmJson(reqPrompt);
    if (res?.parsed?.options?.length >= 2) {
      return { ...res.parsed, id: `ai-pk-${Date.now()}`, source: res.source, challengeType };
    }
  } catch (err) {
    console.warn('[Park AI] Fallback to local pool:', err.message);
  }

  const bucket = DYNAMIC_PARK_POOLS[challengeType] || DYNAMIC_PARK_POOLS.riddle;
  const list = isMahnoor ? bucket.mahnoor : bucket.maheen;
  const pick = list[Math.floor(Math.random() * list.length)];
  const indexed = pick.options.map((text, idx) => ({ text, ok: idx === pick.correctIndex }));
  const mixed = shuffleArray(indexed);
  return {
    ...pick,
    id: `ai-pk-local-${Date.now()}`,
    options: mixed.map((m) => m.text),
    correctIndex: Math.max(0, mixed.findIndex((m) => m.ok)),
    source: 'local-ai-engine',
    challengeType
  };
}

export async function testAiConnection() {
  const provider = getActiveAiProvider();
  if (!provider) {
    return { configured: false, working: false, provider: 'none', message: 'No API key found in server/.env yet.' };
  }
  try {
    const res = await callActiveLlmJson('Return valid JSON: { "ok": true, "greeting": "Hello Baba, Maheen and Mahnoor!" }');
    return {
      configured: true,
      working: Boolean(res?.parsed),
      provider: provider.name,
      model: provider.model,
      reply: res?.parsed
    };
  } catch (err) {
    return {
      configured: true,
      working: false,
      provider: provider.name,
      model: provider.model,
      error: err.message
    };
  }
}

/**
 * UNIFIED UNLIMITED AI SHUFFLE GENERATOR FOR EVERY SINGLE GAME!
 * Called whenever Baba/Player clicks "Shuffle" inside any game zone.
 */
export async function generateUnlimitedGameDeck(gameType, opts = {}) {
  const nonce = Math.floor(Math.random() * 999999);
  const playerId = opts.playerId || 'maheen';
  const isMahnoor = playerId === 'mahnoor';

  const promptsByType = {
    'mystery-rescue': `Create 1 brand-new, creative 3-stage collaborative family Mystery Rescue Adventure (seed #${nonce}, random fun theme like jungle, ocean, space, magic bakery, snow mountain, pirate cove, dinosaur valley). Maheen gets clever logic/riddle clues; 5-year-old Mahnoor gets single-emoji picture options with warm spoken audioText. Return ONLY valid JSON:
{ "id": "ai-mys-${nonce}", "type": "mystery", "title": string, "storyIntro": string, "victoryMessage": string, "stages": [ { "id": string, "location": string, "emoji": string, "maheenClue": { "question": string, "options": [string,string,string,string], "correctIndex": 0|1|2|3, "hint": string }, "mahnoorClue": { "question": string, "audioText": string, "options": [string,string,string,string], "correctIndex": 0|1|2|3, "hint": string } } ] }`,

    'whoami': `Create 5 brand-new fun "Who Am I?" animal/object/character mystery cards for a family with a 5-year-old and an older sister (seed #${nonce}). Each option must start with an emoji. Return ONLY valid JSON:
{ "cards": [ { "id": string, "emoji": string, "clues": [string, string, string], "answer": string, "options": [string,string,string,string], "correctIndex": 0|1|2|3 } ] }`,

    'brain-gym': `Create fresh Brain Gym visual puzzles for kids (seed #${nonce}): 5 "Odd One Out" sets (each item starts with an emoji, plus a spoken audioText for 5-year-old Mahnoor and short reason) AND 5 "Pattern Sequence" puzzles (5 symbols/numbers + "?" as 6th item, 4 emoji/number options). Return ONLY valid JSON:
{ "oddOneOut": [ { "id": string, "items": [string,string,string,string], "oddIndex": 0|1|2|3, "reason": string, "audioText": string } ], "patterns": [ { "id": string, "sequence": [string,string,string,string,string,"?"], "options": [string,string,string,string], "correctIndex": 0|1|2|3, "hint": string } ] }`,

    'funny-town': `Create EXACTLY 8 hilarious, 100% wholesome family party cards (seed #${nonce}) featuring Baba, Maheen, and Mahnoor across: "Wrong Answers Only", "Don't Laugh Challenge", "Charades", "Opposite Game", "Forbidden Word", and "Crazy News Reporter". The "cards" array MUST contain 8 distinct objects. Return ONLY valid JSON:
{ "cards": [ { "id": string, "game": string, "emoji": string, "text": string } ] }`,

    'creative-studio': `Create 10 fun kid-friendly "Draw & Guess" words (each with a cute emoji and level "easy"|"medium") AND 2 hilarious mad-lib story templates for Baba, Maheen & Mahnoor (seed #${nonce}). Return ONLY valid JSON:
{ "words": [ { "id": string, "word": string, "emoji": string, "level": "easy"|"medium" } ], "stories": [ { "id": string, "title": string, "blanks": [ { "key": "a", "label": string, "placeholder": string }, { "key": "b", "label": string, "placeholder": string }, { "key": "c", "label": string, "placeholder": string }, { "key": "d", "label": string, "placeholder": string } ], "templateText": string } ] }`,

    'park-scramble': isMahnoor
      ? `Create 4 brand-new simple 3-letter animal/object words (UPPERCASE, e.g. FOX, OWL, CUP, ANT) for a 5-year-old with emoji, hint, and warm spoken audioText (seed #${nonce}). Return ONLY valid JSON: { "items": [ { "id": string, "emoji": string, "word": string, "hint": string, "audioText": string } ] }`
      : `Create 4 brand-new 5-to-8 letter UPPERCASE adventure/science/nature words for an older kid to unscramble (seed #${nonce}). Return ONLY valid JSON: { "items": [ { "id": string, "emoji": string, "word": string, "hint": string } ] }`,

    'park-crossword': isMahnoor
      ? `Create 4 brand-new simple 3-letter UPPERCASE words with emoji & warm spoken audioText for a 5-year-old picture block builder (seed #${nonce}). Return ONLY valid JSON: { "items": [ { "id": string, "emoji": string, "word": string, "audioText": string } ] }`
      : `Create 1 brand-new 3-clue mini crossword for kids (seed #${nonce}) with short 3-to-6 letter UPPERCASE answers, emoji, and fun clues. Return ONLY valid JSON: { "crossword": { "id": string, "title": string, "clues": [ { "id": "c1", "dir": "ACROSS 1", "emoji": string, "clue": string, "answer": string }, { "id": "c2", "dir": "DOWN 2", "emoji": string, "clue": string, "answer": string }, { "id": "c3", "dir": "ACROSS 3", "emoji": string, "clue": string, "answer": string } ] } }`,

    'park-mcq': `Create 4 brand-new "${opts.subType || 'riddle'}" challenges (seed #${nonce}) for ${isMahnoor ? '5-year-old Mahnoor (single-emoji picture options + warm spoken audioText, zero reading needed)' : 'smart older kid Maheen & Baba'}. Return ONLY valid JSON:
{ "items": [ { "id": string, "emoji": string, "prompt": string, "audioText": string, "options": [string,string,string,string], "correctIndex": 0|1|2|3, "hint": string, "level": string } ] }`
  };

  const prompt = promptsByType[gameType];
  if (!prompt) return { ok: false, source: 'unknown-type' };

  try {
    const res = await callActiveLlmJson(prompt);
    if (res?.parsed) {
      return { ok: true, source: res.source, data: res.parsed };
    }
  } catch (err) {
    console.warn(`[AI Shuffle:${gameType}] Fallback:`, err.message);
  }
  return { ok: false, source: 'local-fallback', data: null };
}
