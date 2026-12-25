// Dual-mode AI adapter for the Wasteland Notice Wall.
// Default: zero-key offline curated replies. Optional: OpenAI-compatible BYOK or local Ollama.

export type AiConfig = {
  enabled: boolean
  endpoint: string
  model: string
  apiKey: string
}

const CFG_KEY = 'deadstop.mart.ai.cfg.v1'
const SECRET_KEY = 'deadstop.mart.ai.key.v1'

export function loadAiConfig(): AiConfig {
  try {
    const raw = localStorage.getItem(CFG_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    const apiKey = typeof sessionStorage !== 'undefined' ? (sessionStorage.getItem(SECRET_KEY) ?? '') : ''
    return {
      enabled: !!parsed.enabled,
      endpoint:
        typeof parsed.endpoint === 'string' && parsed.endpoint.trim()
          ? parsed.endpoint.trim()
          : 'http://localhost:11434/v1/chat/completions',
      model:
        typeof parsed.model === 'string' && parsed.model.trim()
          ? parsed.model.trim()
          : 'gpt-4o-mini',
      apiKey,
    }
  } catch {
    return {
      enabled: false,
      endpoint: 'http://localhost:11434/v1/chat/completions',
      model: 'gpt-4o-mini',
      apiKey: '',
    }
  }
}

export function saveAiConfig(cfg: AiConfig) {
  try {
    localStorage.setItem(
      CFG_KEY,
      JSON.stringify({ enabled: cfg.enabled, endpoint: cfg.endpoint.trim(), model: cfg.model.trim() }),
    )
    if (typeof sessionStorage !== 'undefined') {
      if (cfg.apiKey.trim()) sessionStorage.setItem(SECRET_KEY, cfg.apiKey.trim())
      else sessionStorage.removeItem(SECRET_KEY)
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export type ReplyDraft = {
  author: string
  body: string
}

/**
 * Requests a short in-character handwritten reply for a player's sticky note.
 * Enforces a strict 3s timeout and returns null on any error so local fallback always wins.
 */
export async function generateWallReply(context: {
  playerNote: string
  venueName: string
  day: number
  lastKills: number
  author: string
  role: string
  rewardHint: string
}): Promise<ReplyDraft | null> {
  const cfg = loadAiConfig()
  if (!cfg.enabled || !cfg.endpoint || typeof fetch === 'undefined') return null

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 3000)
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`
    const res = await fetch(cfg.endpoint, {
      method: 'POST',
      headers,
      signal: ctrl.signal,
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0.7,
        max_tokens: 140,
        messages: [
          {
            role: 'system',
            content:
              '你是末日废土便利店留言墙上的幸存者熟客。请用简短温暖、有烟火气的中文手写便签口吻回复店长，不超过45个字，不要使用Markdown，直接返回JSON：{"body":"你的回复"}。',
          },
          {
            role: 'user',
            content: `角色：${context.author}（${context.role}）。地点：${context.venueName}，第${context.day}天，昨夜守店击杀${context.lastKills}只丧尸。店长贴的纸条：「${context.playerNote}」。你顺手给店长留了小礼（${context.rewardHint}）。请回复店长。`,
          },
        ],
      }),
    })
    if (!res.ok) return null
    const data = await res.json()
    const raw = data?.choices?.[0]?.message?.content
    if (typeof raw !== 'string') return null
    const match = raw.match(/\{[\s\S]*\}/)
    const parsed = match ? JSON.parse(match[0]) : null
    const body = typeof parsed?.body === 'string' ? parsed.body.trim().slice(0, 80) : ''
    if (!body) return null
    return { author: context.author, body }
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}
