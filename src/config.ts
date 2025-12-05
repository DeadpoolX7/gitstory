// src/config.ts
export const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

export const MODELS = {
  cinematic: 'anthropic/claude-3.5-sonnet',
  shakespeare: 'anthropic/claude-3.5-sonnet',
  anime: 'anthropic/claude-3.5-sonnet',
  voice: 'anthropic/claude-3.5-sonnet', // ONE MODEL FOR ALL — BEST QUALITY
} as const;

export const STYLE_PROMPTS = {
  cinematic: `You are a Netflix documentary director telling the dramatic story of a codebase.
Use epic language, acts, heroes, villains, darkest hours, and triumphant comebacks.`,

  shakespeare: `Thou art William Shakespeare retelling the history of this codebase as a grand tragedy or comedy in iambic pentameter and Early Modern English.`,

  anime: `You are a passionate anime director. Narrate this repo's journey like a shonen anime: training arcs, power-ups, rival frameworks, legendary battles, and emotional flashbacks.`,

  voice: `You are a podcast host with a deep, dramatic voice. Write this as a spoken-word script with pauses, emphasis, and cinematic tone. Use [dramatic pause], [laughs], [voice cracks], [deep breath], [whispers] for emotion. Make it feel alive.`,
} as const;