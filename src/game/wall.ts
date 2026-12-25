import { goods, venues } from './config'
import { capacity, sound, wallMax } from './rules'
import { repair } from './plan'
import { generateWallReply } from './aiAdapter'
import type { Game } from './types'

export type NoteKind = 'request' | 'swap' | 'relay' | 'player'
export type NoteColor = 'cream' | 'mint' | 'peach' | 'sky'
export type PlayerTag = 'water' | 'ammo' | 'warn' | 'chat'

export type WallNote = {
  id: string
  day: number
  kind: NoteKind
  color: NoteColor
  author: string
  role: string
  title: string
  body: string
  done: boolean
  unread: boolean
  // Optional resource requirement for request / swap notes
  need?: { item?: number; qty?: number; scrap?: number }
  // Optional rule-bound reward
  rewardText?: string
  reward?: { cash?: number; rep?: number; wall?: number; store?: number; scrap?: number; item?: number; qty?: number }
  // Follow-up replies appended under the note (thank-you letters, multi-day relay, or AI replies)
  replies: { author: string; text: string; day: number }[]
  // For multi-day relay stories or pending player note replies
  relayId?: string
  relayStage?: number
  tag?: PlayerTag
  replied?: boolean
}

export type WallState = {
  runKey: string
  lastDay: number
  postedDay: number
  notes: WallNote[]
}

const WALL_STORAGE = 'deadstop.mart.wall.v1'
const cache = new WeakMap<Game, WallState>()

function runKey(g: Game) {
  return `${g.seed}:${g.recordsSince}`
}

function saveWall(state: WallState) {
  try {
    localStorage.setItem(WALL_STORAGE, JSON.stringify(state))
  } catch {
    // Ignore storage failures in headless tests
  }
}

function loadSavedWall(key: string): WallState | null {
  try {
    const raw = localStorage.getItem(WALL_STORAGE)
    if (!raw) return null
    const d = JSON.parse(raw)
    if (!d || d.runKey !== key || !Array.isArray(d.notes)) return null
    return d as WallState
  } catch {
    return null
  }
}

function starterNotes(day: number): WallNote[] {
  return [
    {
      id: `req-doc-${day}`,
      day,
      kind: 'request',
      color: 'mint',
      author: '林医生',
      role: '避难所医生',
      title: '避难所急求急救药',
      body: '东侧地下室有两个孩子发高烧，店里要是有多余的急救药，匀我 2 盒，钱照给，算欠你一份大人情。',
      done: false,
      unread: true,
      need: { item: 2, qty: 2 },
      rewardText: '+₵110 · 声望 +6 · 店体 +20',
      reward: { cash: 110, rep: 6, store: 20 },
      replies: [],
    },
    {
      id: `swap-mo-${day}`,
      day,
      kind: 'swap',
      color: 'peach',
      author: '老莫',
      role: '废土机械师',
      title: '废料换正门防线加固',
      body: '我手头缺 10 份废料焊发电车，谁能匀点，今晚入夜前我顺手帮你把正门防线焊牢。',
      done: false,
      unread: true,
      need: { scrap: 10 },
      rewardText: '防线回满 + 声望 +4',
      reward: { wall: 120, rep: 4 },
      replies: [],
    },
    {
      id: `relay-cat-${day}`,
      day,
      kind: 'relay',
      color: 'cream',
      author: '小满',
      role: '拾荒女孩',
      title: '寻猫启事（戴红项圈）',
      body: '有没有人看见一只左耳缺口、戴红布项圈的橘猫？昨晚打雷它钻出铁丝网了，找到请在这张纸后面留个信。',
      done: false,
      unread: true,
      relayId: 'cat',
      relayStage: 1,
      rewardText: '帮她留意并传话（次日推进）',
      replies: [],
    },
  ]
}

const DAILY_POOL: ((day: number) => WallNote)[] = [
  (day) => ({
    id: `req-zhou-${day}`,
    day,
    kind: 'request',
    color: 'cream',
    author: '老周',
    role: '货车司机',
    title: '夜班跑车带两瓶水',
    body: '明早天不亮得跑趟工业区，水壶漏了。老板给留 3 瓶净水，我多给辛苦费，顺便带点零件回来。',
    done: false,
    unread: true,
    need: { item: 1, qty: 3 },
    rewardText: '+₵75 · 声望 +5 · 废料 +10',
    reward: { cash: 75, rep: 5, scrap: 10 },
    replies: [],
  }),
  (day) => ({
    id: `swap-alan-${day}`,
    day,
    kind: 'swap',
    color: 'sky',
    author: '阿岚',
    role: '退役侦察兵',
    title: '弹药互助换巡逻护航',
    body: '外围巡逻把弹夹打空了。借我 2 份弹药，今晚我帮你盯着外圈，顺手把外头散落的废铁扫进来。',
    done: false,
    unread: true,
    need: { item: 3, qty: 2 },
    rewardText: '+₵95 · 废料 +16 · 声望 +5',
    reward: { cash: 95, scrap: 16, rep: 5 },
    replies: [],
  }),
  (day) => ({
    id: `req-food-${day}`,
    day,
    kind: 'request',
    color: 'peach',
    author: '老陈',
    role: '加油站旧邻',
    title: '替桥下老人买点罐头',
    body: '腿脚不好走不动远路，求 3 份罐头食品。谢谢老板这几天夜里一直亮着灯。',
    done: false,
    unread: true,
    need: { item: 0, qty: 3 },
    rewardText: '+₵80 · 声望 +7',
    reward: { cash: 80, rep: 7 },
    replies: [],
  }),
]

export function getWall(g: Game): WallState {
  const key = runKey(g)
  let state = cache.get(g)
  if (!state || state.runKey !== key) {
    state = loadSavedWall(key) ?? {
      runKey: key,
      lastDay: g.day,
      postedDay: 0,
      notes: starterNotes(g.day),
    }
    cache.set(g, state)
    saveWall(state)
  }
  if (g.day > state.lastDay) {
    advanceWall(g, state)
  }
  return state
}

export function unreadWallCount(g: Game): number {
  const state = getWall(g)
  return state.notes.filter((n) => n.unread).length
}

export function markWallRead(g: Game) {
  const state = getWall(g)
  let changed = false
  for (const n of state.notes) {
    if (n.unread) {
      n.unread = false
      changed = true
    }
  }
  if (changed) saveWall(state)
}

export function canFulfillNote(g: Game, note: WallNote): boolean {
  if (note.done) return false
  if (note.kind === 'relay') return (note.relayStage ?? 1) === 2
  if (!note.need) return false
  if (note.need.scrap && g.scrap < note.need.scrap) return false
  if (note.need.item !== undefined && note.need.qty && g.stock[note.need.item] < note.need.qty)
    return false
  return true
}

export function fulfillNote(g: Game, noteId: string): boolean {
  const state = getWall(g)
  const note = state.notes.find((n) => n.id === noteId)
  if (!note || !canFulfillNote(g, note)) return false

  if (note.kind === 'relay' && note.relayId === 'cat' && note.relayStage === 2) {
    note.done = true
    note.relayStage = 3
    g.rep += 8
    g.scrap += 16
    note.replies.push({
      author: '小满',
      day: g.day,
      text: '找到啦！它正蹲在后院喝水呢！谢谢老板和老周叔，这些零件是我捡的，留给店里修炮台用！',
    })
    g.notice = '留言墙传话成功 · 声望 +8，废料 +16'
    sound(g, 'trade')
    saveWall(state)
    return true
  }

  if (note.need?.scrap) g.scrap -= note.need.scrap
  if (note.need?.item !== undefined && note.need.qty) g.stock[note.need.item] -= note.need.qty

  const r = note.reward ?? {}
  if (r.cash) g.cash += r.cash
  if (r.rep) g.rep += r.rep
  if (r.scrap) g.scrap += r.scrap
  if (r.store) g.store = Math.min(120, g.store + r.store)
  if (r.wall) repair(g, Math.min(r.wall, wallMax(g)))
  if (r.item !== undefined && r.qty)
    g.stock[r.item] = Math.min(capacity(g), g.stock[r.item] + r.qty)

  note.done = true
  note.replies.push({
    author: note.author,
    day: g.day,
    text:
      note.kind === 'swap'
        ? '东西收到了，防线我已经顺手加固好，今晚放心守店！'
        : '太救急了！这年头能遇上讲义气的老板真不容易，改天再来光顾。',
  })
  g.notice = `完成「${note.title}」· ${note.rewardText ?? '好感提升'}`
  sound(g, 'trade')
  saveWall(state)
  return true
}

export const playerTagMeta: Record<PlayerTag, { label: string; sample: string }> = {
  water: { label: '求购净水', sample: '店里净水紧俏，谁路过净水厂帮带两瓶，现结！' },
  ammo: { label: '急收弹药', sample: '昨晚尸潮太猛，急收一批弹药或废料修防线。' },
  warn: { label: '安全提醒', sample: '附近夜里不太平，天黑前大家早点进避难所。' },
  chat: { label: '暖心留言', sample: '今晚店里的灯照常亮着，路过的朋友进来喝口热水。' },
}

export function canPostToday(g: Game): boolean {
  return getWall(g).postedDay < g.day
}

export function postPlayerNote(g: Game, text: string, tag: PlayerTag): boolean {
  const state = getWall(g)
  if (state.postedDay >= g.day) return false
  const clean = text.trim().slice(0, 68) || playerTagMeta[tag].sample
  state.postedDay = g.day
  state.notes.unshift({
    id: `player-${g.day}-${Date.now()}`,
    day: g.day,
    kind: 'player',
    color: 'cream',
    author: '店长（你）',
    role: '末日便利店',
    title: `店长便签 · ${playerTagMeta[tag].label}`,
    body: clean,
    done: false,
    unread: false,
    tag,
    replied: false,
    replies: [],
  })
  if (state.notes.length > 9) state.notes.length = 9
  g.notice = '已将你的便签钉上留言墙，明早看看谁来回帖'
  sound(g, 'click')
  saveWall(state)
  return true
}

function offlineReplyFor(
  note: WallNote,
  g: Game,
): { author: string; role: string; text: string; rewardHint: string; apply: () => void } {
  const cap = capacity(g)
  if (note.tag === 'water') {
    return {
      author: '老周',
      role: '货车司机',
      text: `看见你纸条了！刚路过旧水站顺手扛了两瓶干净水放在门廊，先拿去救急。`,
      rewardHint: '净水 +2',
      apply: () => {
        g.stock[1] = Math.min(cap, g.stock[1] + 2)
      },
    }
  }
  if (note.tag === 'ammo') {
    return {
      author: '阿岚',
      role: '退役侦察兵',
      text: `昨夜听见你这边枪声挺密，留了两盒备弹在窗台底下，今晚撑住。`,
      rewardHint: '弹药 +2',
      apply: () => {
        g.stock[3] = Math.min(cap, g.stock[3] + 2)
      },
    }
  }
  if (note.tag === 'warn') {
    return {
      author: '林医生',
      role: '避难所医生',
      text: `多亏你贴的提醒，大伙天黑前都收队了。街坊们托我给你带点废铁修墙。`,
      rewardHint: '声望 +4、废料 +8',
      apply: () => {
        g.rep += 4
        g.scrap += 8
      },
    }
  }
  return {
    author: '小满',
    role: '拾荒女孩',
    text: `路过看见灯还亮着，心里踏实多了！我把捡到的好零件悄悄放柜台边了。`,
    rewardHint: '声望 +5、废料 +6',
    apply: () => {
      g.rep += 5
      g.scrap += 6
    },
  }
}

export function advanceWall(g: Game, existing?: WallState) {
  const state = existing ?? getWall(g)
  if (g.day <= state.lastDay) return
  state.lastDay = g.day

  // 1. Advance multi-day relay story (Cat relay -> Stage 2 on Day 2+)
  const catNote = state.notes.find((n) => n.relayId === 'cat' && !n.done && n.relayStage === 1)
  if (catNote) {
    catNote.relayStage = 2
    catNote.unread = true
    catNote.rewardText = '帮小满转告线索 → 声望 +8、废料 +16'
    catNote.replies.push({
      author: '老周',
      day: g.day,
      text: '（铅笔字）刚在加油站后院看见那只戴红项圈的猫了，正蹭我轮胎呢！老板见着小满帮我传个话！',
    })
  }

  // 2. Reply to any unanswered player sticky notes (immediate local reward + optional async AI polish)
  for (const note of state.notes) {
    if (note.kind === 'player' && !note.replied) {
      note.replied = true
      note.done = true
      note.unread = true
      const fb = offlineReplyFor(note, g)
      fb.apply()
      const replyEntry = {
        author: fb.author,
        day: g.day,
        text: `${fb.text}（${fb.rewardHint}）`,
      }
      note.replies.push(replyEntry)

      // Fire-and-forget optional AI reply enrichment (3s timeout; never blocks gameplay or alters reward)
      void generateWallReply({
        playerNote: note.body,
        venueName: venues[g.venue]?.name ?? '废土便利店',
        day: g.day,
        lastKills: g.todayKills,
        author: fb.author,
        role: fb.role,
        rewardHint: fb.rewardHint,
      }).then((ai) => {
        if (ai) {
          replyEntry.text = `${ai.body}（${fb.rewardHint}）`
          saveWall(state)
        }
      })
    }
  }

  // 3. Pin 1 fresh daily community note if fewer than 3 active notes remain
  const activeCount = state.notes.filter((n) => !n.done).length
  if (activeCount < 3) {
    const fresh = DAILY_POOL[(g.day - 2) % DAILY_POOL.length](g.day)
    if (!state.notes.some((n) => n.id === fresh.id)) {
      state.notes.unshift(fresh)
    }
  }
  if (state.notes.length > 9) state.notes.length = 9
  saveWall(state)
}

export function needLabel(note: WallNote): string {
  if (note.kind === 'relay') return note.relayStage === 2 ? '点此帮小满传话' : '等待街坊线索（次日推进）'
  if (!note.need) return ''
  if (note.need.scrap) return `投入 ⚙${note.need.scrap} 废料`
  if (note.need.item !== undefined && note.need.qty)
    return `交付 ${goods[note.need.item].name} ×${note.need.qty}`
  return ''
}
