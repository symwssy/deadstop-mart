import { ReceiptText, Skull } from 'lucide-react'
import type { Game } from '../game/types'
import { venues } from '../game/config'
import { lanes } from '../game/plan'
import { cheapest } from '../game/rules'

export function FailureReport({
  g,
  restart,
  home,
}: {
  g: Game
  restart: () => void
  home: () => void
}) {
  const closed = g.defeatCause === 'bankrupt'
  const records = [
    ['生存天数', g.day - 1 + ' 天'],
    ['累计营业额', '₵' + g.total.toLocaleString()],
    ['击杀丧尸', g.kills + ' 只'],
    ['接待顾客', g.visits + ' 人次'],
    ['满足求购', g.helped + ' 人次'],
    ['达成目标', g.milestones + ' 次'],
    ['迁徙', g.moves + ' 次'],
    ['原地扩建', g.upgrades + ' 次'],
    ['剩余现金', '₵' + g.cash.toLocaleString()],
  ]
  return (
    <div className="overlay">
      <article
        role="dialog"
        aria-labelledby="endTitle"
        className={'finalLedger ' + (closed ? 'insolvent' : '')}
      >
        <div className="between">
          <b>07 号补给站　/　最终营业记录</b>
          {closed ? <ReceiptText /> : <Skull />}
        </div>
        <h2 id="endTitle">{closed ? '破产清算' : '最后一道防线'}</h2>
        <div>
          第 {g.day} 天 · {closed ? '清晨' : '夜间'}　{venues[g.venue].name}
        </div>
        <p>
          {closed
            ? '供货车在门口等了一会儿，开走了。你把空白的进货单折好，最后一次翻过门上的牌子。'
            : '卷闸门倒下时，收银机还亮着。电台里有人在问，明早还有没有净水。'}
        </p>
        <div className="cause">
          {closed
            ? '连续三个清晨货架为空，现金不足以进货。今日最低进价 ₵' +
              cheapest(g) +
              '，账上仅剩 ₵' +
              g.cash +
              '。'
            : (g.breach ? lanes[g.breach - 1] + '失守，' : '') +
              '尸潮摧毁了超市。店体耐久 0 / 120。'}
        </div>
        <dl>
          {records.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <small>
          生存天数按已度过的整天计算。满足求购统计买家及异能者的成交人次。
          {g.recordsSince > 1 ? '接待与求购从第 ' + g.recordsSince + ' 天更新存档后起算。' : ''}
        </small>
        <div className="actions">
          <button onClick={home}>返回标题</button>
          <button className="primary" onClick={restart}>
            重新开局
          </button>
        </div>
      </article>
    </div>
  )
}
