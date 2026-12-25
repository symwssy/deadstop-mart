import { describe, expect, it } from 'vitest'
import { createGame } from '../game/engine'
import {
  canFulfillNote,
  canPostToday,
  fulfillNote,
  getWall,
  markWallRead,
  postPlayerNote,
  unreadWallCount,
} from '../game/wall'

describe('柜台旁的留言墙', () => {
  it('开局自带 3 张初始便签，可完成求助/换工并追加感谢回信', () => {
    const g = createGame(88)
    const wall = getWall(g)
    expect(wall.notes).toHaveLength(3)
    expect(unreadWallCount(g)).toBe(3)
    markWallRead(g)
    expect(unreadWallCount(g)).toBe(0)

    const doc = wall.notes.find((n) => n.kind === 'request')!
    expect(canFulfillNote(g, doc)).toBe(true)
    const cash0 = g.cash,
      med0 = g.stock[2]
    expect(fulfillNote(g, doc.id)).toBe(true)
    expect(g.stock[2]).toBe(med0 - 2)
    expect(g.cash).toBe(cash0 + 110)
    expect(doc.done).toBe(true)
    expect(doc.replies.length).toBe(1)
  })

  it('玩家每天可自贴 1 张便签，次日自动获得街坊回帖、小礼并推进跨天寻猫接力', () => {
    const g = createGame(99)
    expect(canPostToday(g)).toBe(true)
    expect(postPlayerNote(g, '急求两瓶干净水！', 'water')).toBe(true)
    expect(canPostToday(g)).toBe(false)
    expect(postPlayerNote(g, '再贴一张', 'chat')).toBe(false)

    const waterBefore = g.stock[1]
    g.day = 2
    const wall = getWall(g)
    const playerNote = wall.notes.find((n) => n.kind === 'player')!
    expect(playerNote.replied).toBe(true)
    expect(playerNote.replies.length).toBe(1)
    expect(g.stock[1]).toBe(waterBefore + 2)

    // 寻猫接力进入第 2 阶段，可直接点击传话完成
    const cat = wall.notes.find((n) => n.relayId === 'cat')!
    expect(cat.relayStage).toBe(2)
    expect(canFulfillNote(g, cat)).toBe(true)
    const rep0 = g.rep
    expect(fulfillNote(g, cat.id)).toBe(true)
    expect(g.rep).toBe(rep0 + 8)
    expect(cat.done).toBe(true)
  })
})
