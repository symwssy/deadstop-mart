export const goods = [
  { name: '罐头食品', short: '食', color: '#ffae54', cost: 10, price: 18 },
  { name: '瓶装净水', short: '水', color: '#6bceff', cost: 8, price: 15 },
  { name: '急救药品', short: '✚', color: '#52e6ac', cost: 24, price: 44 },
  { name: '弹药工具', short: '弹', color: '#ffe263', cost: 20, price: 36 },
  { name: '稀缺奢侈品', short: '奢', color: '#dc9bff', cost: 35, price: 68 },
  { name: '建材废料', short: '⚙', color: '#c9d0d9', cost: 4, price: 0 },
]
export const venues = [
  {
    name: '城郊废弃加油站',
    desc: '低热度起步 · 食品净水畅销',
    target: 380,
    base: 12,
    road: '#695951',
    edge: '#a47854',
    light: '#ffbd75',
    bias: [1, 1, 1, 1, 1],
  },
  {
    name: '废弃地铁枢纽口',
    desc: '水食旺销 · 疾行者出没',
    target: 680,
    base: 15,
    road: '#445663',
    edge: '#607e85',
    light: '#70e5ff',
    bias: [1.2, 1.3, 1, 1, 1],
  },
  {
    name: '隔离医院外围',
    desc: '药价 +45% · 医疗区 · 酸液提前',
    target: 920,
    base: 16,
    road: '#53665e',
    edge: '#81977d',
    light: '#91ffbe',
    bias: [1, 1, 4, 1, 1],
  },
  {
    name: '锈带货运工业区',
    desc: '弹药热销 · 富裕佣兵 · 重装密集',
    target: 1250,
    base: 18,
    road: '#68483e',
    edge: '#b65b32',
    light: '#ff8947',
    bias: [1, 1, 1, 1.4, 1],
  },
  {
    name: '市中心死寂广场',
    desc: '全品售价 +35% · 混合尸潮 · 终局',
    target: 1800,
    base: 22,
    road: '#403856',
    edge: '#664e79',
    light: '#fc79ff',
    bias: [1, 1, 1, 1, 1.5],
  },
  {
    name: '跨海断桥检查站',
    desc: '三排断桥窄道 · 奢侈品 +30% · 高密度冲锋',
    target: 1450,
    base: 19,
    road: '#354959',
    edge: '#1d3247',
    light: '#47f0ff',
    bias: [1, 1, 1.1, 1.3, 1.6],
  },
]
export const broadcasts = [
  ['供水管道爆裂', '净水需求权重 +60%，售价 +25%'],
  ['武装车队路过', '拾荒货量翻倍，弹药和废料充足'],
  ['流感爆发', '伤员涌入，药品需求权重翻倍'],
  ['大雾弥漫', '热度增长减半，夜间能见度降低'],
  ['尸潮异动', '夜袭数量 +25%，击杀废料 +50%'],
  ['和平微风', '求生者心情愉悦，声望获取 +30%'],
]
export const perks = [
  ['扩建货架与仓储', '库存上限 +40%，客单价 +20%'],
  ['移动堡垒改造', '防线上限 +60% 并回满，加装炮台与反伤装甲'],
  ['黑市收货窗口', '每日多 1 名拾荒卖家，收购 85 折且稀有货增加'],
  ['高功率霓虹广播', '每日多 2 名买家，声望 +30%，热度增长 +20%'],
  ['弹药复装工坊', '每夜补给 6 发，炮台伤害 +25%'],
]
export const threats = ['安全微光', '游荡尸群', '饥饿潮涌', '失控警戒', '末日血月']
export const zombies = [
  { name: '行尸', icon: '☠', hp: 42, speed: 41, damage: 6, color: '#9cb971' },
  { name: '疾行者', icon: 'ϟ', hp: 30, speed: 86, damage: 7, color: '#ed905e' },
  { name: '重装撞击者', icon: '◆', hp: 145, speed: 34, damage: 22, color: '#c4a89d' },
  { name: '酸液丧尸', icon: '☣', hp: 55, speed: 45, damage: 10, color: '#acff46' },
  { name: '自爆者', icon: '爆', hp: 48, speed: 45, damage: 18, color: '#ff7056' },
]
export const wallY = 348
export const shelfX = [238, 344, 450, 556, 662]
export const shutterSeconds = 1
export const hushCost = 35
export const coilOrigin = { x: 450, y: 258 }
export const strikeText = {
  emp: '⚡ 高压过载：今晚炮台开局停机 6 秒',
  heat: '⚡ 强电引爆：无炮台 · 防线 −15 且热度 +8',
  scorch: '🔥 烈焰爆燃：当场烧毁防线 30 点，玻璃焦裂',
  runners: '👁 精神共鸣：今晚额外召唤 4 只高速疾行者',
}
export const boonText = {
  overcharge: '⚡ 过载充能：今晚炮台伤害与射速 +35%',
  ember: '🔥 余烬火墙：今晚开战前 8 秒自动燃起烈焰火带',
  shroud: '👁 念力迷障：今晚驱散 30% 尸潮，且丧尸减速 25%',
}
export const esperMeta = {
  arc: { title: '⚡ 电磁操控', color: '#79c6ff', boon: 'overcharge' as const },
  fire: { title: '🔥 烈焰释放', color: '#ff8a38', boon: 'ember' as const },
  guide: { title: '👁 尸潮念控', color: '#da9aff', boon: 'shroud' as const },
}
