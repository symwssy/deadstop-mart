import { useEffect, useState } from 'react'
import { CheckCircle2, MessageSquarePlus, Pin, Settings2, Sparkles, X } from 'lucide-react'
import { loadAiConfig, saveAiConfig, type AiConfig } from '../game/aiAdapter'
import {
  canFulfillNote,
  canPostToday,
  fulfillNote,
  getWall,
  markWallRead,
  needLabel,
  playerTagMeta,
  postPlayerNote,
  type PlayerTag,
} from '../game/wall'
import type { Game } from '../game/types'

export function NoticeWall({
  g,
  onClose,
  onCommit,
}: {
  g: Game
  onClose: () => void
  onCommit: () => void
}) {
  const [, bump] = useState(0)
  const [tag, setTag] = useState<PlayerTag>('water')
  const [draft, setDraft] = useState('')
  const [showAi, setShowAi] = useState(false)
  const [aiCfg, setAiCfg] = useState<AiConfig>(() => loadAiConfig())
  const [savedTip, setSavedTip] = useState(false)

  useEffect(() => {
    markWallRead(g)
  }, [g])

  const wall = getWall(g)
  const canPost = canPostToday(g)

  function handleFulfill(id: string) {
    if (fulfillNote(g, id)) {
      onCommit()
      bump((n) => n + 1)
    }
  }

  function handlePost() {
    if (!canPost) return
    if (postPlayerNote(g, draft, tag)) {
      setDraft('')
      onCommit()
      bump((n) => n + 1)
    }
  }

  function handleSaveAi() {
    saveAiConfig(aiCfg)
    setSavedTip(true)
    window.setTimeout(() => setSavedTip(false), 1800)
  }

  return (
    <div className="overlay" onClick={onClose}>
      <article className="corkModal" onClick={(e) => e.stopPropagation()}>
        <div className="corkHead">
          <div className="corkTitle">
            <Pin size={18} color="var(--gold)" />
            <div>
              <h2>柜台旁的留言墙</h2>
              <small>废土街坊互助便签 · 完成求助攒声望与防线支援，每天可自贴 1 张便签</small>
            </div>
          </div>
          <div className="corkHeadBtns">
            <button
              type="button"
              className={showAi || aiCfg.enabled ? 'selBtn' : ''}
              title="可选接入 OpenAI 兼容 API 或本地 Ollama，为次日回帖生成动态口吻；不配置则完全离线运行"
              onClick={() => setShowAi((v) => !v)}
            >
              <Settings2 size={14} />
              {aiCfg.enabled ? 'AI 回帖：已开启' : 'AI 回帖设置'}
            </button>
            <button type="button" className="closeDrawer" aria-label="关闭留言墙" onClick={onClose}>
              <X size={16} />
            </button>
          </div>
        </div>

        {showAi && (
          <div className="aiConfigBox">
            <label className="aiToggle">
              <input
                type="checkbox"
                checked={aiCfg.enabled}
                onChange={(e) => setAiCfg({ ...aiCfg, enabled: e.target.checked })}
              />
              <span>
                <Sparkles size={13} /> 开启 AI 动态回帖（支持 OpenAI 兼容接口 / 本地 Ollama；超时 3 秒自动无缝回退离线剧本）
              </span>
            </label>
            <div className="aiFields">
              <input
                type="text"
                value={aiCfg.endpoint}
                placeholder="接口地址，例如 http://localhost:11434/v1/chat/completions"
                onChange={(e) => setAiCfg({ ...aiCfg, endpoint: e.target.value })}
              />
              <input
                type="text"
                value={aiCfg.model}
                placeholder="模型名，例如 qwen2.5:7b 或 gpt-4o-mini"
                onChange={(e) => setAiCfg({ ...aiCfg, model: e.target.value })}
              />
              <input
                type="password"
                value={aiCfg.apiKey}
                placeholder="API Key（本地 Ollama 可留空，仅存当前会话）"
                onChange={(e) => setAiCfg({ ...aiCfg, apiKey: e.target.value })}
              />
              <button type="button" className="primary" onClick={handleSaveAi}>
                {savedTip ? '已保存' : '保存配置'}
              </button>
            </div>
          </div>
        )}

        <div className="corkBoard">
          {wall.notes.map((n, idx) => {
            const ready = canFulfillNote(g, n)
            const tilt = idx % 3 === 0 ? -0.9 : idx % 3 === 1 ? 0.8 : -0.4
            return (
              <div
                key={n.id}
                className={`stickyNote ${n.color} ${n.done ? 'done' : ''}`}
                style={{ transform: `rotate(${tilt}deg)` }}
              >
                <span className="tackPin" aria-hidden="true" />
                <div className="noteTop">
                  <b>{n.title}</b>
                  <span className="noteDay">第 {n.day} 天</span>
                </div>
                <p className="noteBody">{n.body}</p>
                <div className="noteAuthor">
                  —— {n.author} <small>· {n.role}</small>
                </div>

                {n.replies.length > 0 && (
                  <div className="noteReplies">
                    {n.replies.map((r, ri) => (
                      <div key={ri} className="noteReply">
                        <b>{r.author}</b>（第 {r.day} 天回信）：{r.text}
                      </div>
                    ))}
                  </div>
                )}

                <div className="noteFoot">
                  {n.done ? (
                    <span className="doneStamp">
                      <CheckCircle2 size={14} /> 已完成
                    </span>
                  ) : n.kind === 'player' ? (
                    <span className="waitTag">已钉上墙 · 明早查看街坊回帖</span>
                  ) : (
                    <>
                      <span className="rewardHint">{n.rewardText}</span>
                      <button
                        type="button"
                        className={ready ? 'primary' : ''}
                        disabled={!ready}
                        onClick={() => handleFulfill(n.id)}
                      >
                        {needLabel(n)}
                      </button>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        <div className="noteComposer">
          <div className="composerHead">
            <MessageSquarePlus size={15} color="var(--gold)" />
            <b>贴一张你的便签</b>
            <small>{canPost ? '今日剩余 1 次 · 明早必有街坊回帖并附带小礼' : '今日已张贴 · 明天可再贴新便签'}</small>
          </div>
          <div className="composerTags">
            {(Object.keys(playerTagMeta) as PlayerTag[]).map((k) => (
              <button
                key={k}
                type="button"
                disabled={!canPost}
                className={tag === k ? 'selBtn' : ''}
                onClick={() => setTag(k)}
              >
                {playerTagMeta[k].label}
              </button>
            ))}
          </div>
          <div className="composerRow">
            <input
              type="text"
              maxLength={68}
              disabled={!canPost}
              value={draft}
              placeholder={playerTagMeta[tag].sample}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && canPost) handlePost()
              }}
            />
            <button type="button" className="primary" disabled={!canPost} onClick={handlePost}>
              <Pin size={14} />
              钉上留言墙
            </button>
          </div>
        </div>
      </article>
    </div>
  )
}
