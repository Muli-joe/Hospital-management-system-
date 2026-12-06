// Phrases that indicate a possible emergency. We match whole phrases,
// not single words, so "severe headache" or "sudden itching" don't trigger it.
export const RED_FLAG_PATTERNS = [
  /chest (pain|pressure|tightness|discomfort)|heart attack/,
  /(difficulty|trouble|hard to) (breathing|breathe)|short(ness)? of breath|can'?t breathe|cannot breathe/,
  /(sudden|new) (weakness|numbness)|slurred speech|face droop/,
  /(heavy|severe|uncontrolled|won'?t stop) bleeding|bleeding (heavily|a lot)/,
  /faint(ed|ing)|passed out|lost consciousness|unconscious|confus(ed|ion)/,
  /suicid|kill myself|end my life|self[- ]harm|hurt myself/,
]

export function hasRedFlag(text) {
  const normalised = String(text).toLowerCase().replace(/[’‘]/g, "'")
  return RED_FLAG_PATTERNS.some((pattern) => pattern.test(normalised))
}