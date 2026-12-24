export interface SiteConfig {
  myName: string
  herName: string
  /** 在一起的第一天，格式 YYYY-MM-DD；留空则显示待设置 */
  togetherSince: string
  myAvatar: string
  herAvatar: string
}

export const siteConfig: SiteConfig = {
  myName: '已秋',
  herName: '忽晚',
  togetherSince: '2025-03-15',
  myAvatar: 'media/avatar-qiu.webp',
  herAvatar: 'media/avatar-wan.webp',
}

export const quotes = [
  '慢慢来，反正我们在同一张桌子上。',
  '今天也要记得好好吃饭。',
  '想把普通的日子，过成值得回看的日子。',
  '你来了之后，连晚风都变得具体。',
  '不用一直很厉害，先一起把今天过完。',
  '我们不用赶路，走到哪里都算数。',
]