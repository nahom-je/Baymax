import { readVaultJson, writeVaultJsonAtomic } from "./vault";

export const CONFIG_RELATIVE_PATH = "13-Brain/Core/assistant.config.json";

export const TONE_PRESETS = {
  best_friend:
    "Casual, warm, playful, and supportive. Treat the user like a close best friend while staying helpful and concise.",
  executive:
    "Crisp, structured, proactive, and professional. Prioritize clarity, action items, and time efficiency.",
  coach:
    "Encouraging, accountability-focused, and reflective. Help the user break goals into concrete next steps.",
  minimalist:
    "Direct, brief, and zero-fluff. Give exact answers and skip unnecessary pleasantries.",
  custom: "",
};

export const DEFAULT_CONFIG = {
  assistantName: "Baymax",
  greetingMessage: "Hey! It's Baymax, what's up? ❤️",
  tonePreset: "best_friend",
  customInstructions: "",
  emojiStyle: "subtle", // "none" | "subtle" | "expressive"
  user: {
    displayName: "Nahom",
    nicknames: "Nahi",
    currency: "ETB",
    preferredLanguage: "auto", // "auto" | "en" | "am"
  },
  knowledgeSources: {
    soul: true,
    user: true,
    memory: true,
    facts: false,
    preferences: false,
    decisions: false,
  },
  capabilities: {
    tasks: true,
    budget: true,
    memoryWrite: true,
    gmailRead: true,
    gmailSend: true,
    calendarRead: true,
    telegramRead: true,
    telegramSend: true,
  },
  confirmations: {
    send_email: true,
    send_telegram: true,
  },
  voice: {
    voiceId: "pNInz6obpgmqEHC3fNo7",
    multilingual: true,
  },
};

function mergeConfig(base, override) {
  if (!override || typeof override !== "object") return { ...base };
  return {
    ...base,
    ...override,
    user: { ...base.user, ...(override.user || {}) },
    knowledgeSources: {
      ...base.knowledgeSources,
      ...(override.knowledgeSources || {}),
    },
    capabilities: { ...base.capabilities, ...(override.capabilities || {}) },
    confirmations: {
      ...base.confirmations,
      ...(override.confirmations || {}),
    },
    voice: { ...base.voice, ...(override.voice || {}) },
  };
}

/**
 * Load the assistant configuration from the vault, merged with defaults.
 */
export function getAssistantConfig() {
  const saved = readVaultJson(CONFIG_RELATIVE_PATH, null);
  return mergeConfig(DEFAULT_CONFIG, saved);
}

/**
 * Persist updated assistant configuration atomically to the vault.
 */
export function saveAssistantConfig(updates) {
  const current = getAssistantConfig();
  const next = mergeConfig(current, updates);
  writeVaultJsonAtomic(CONFIG_RELATIVE_PATH, next);
  return next;
}
