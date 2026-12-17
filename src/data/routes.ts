import type { BoardKey, Route } from '@/types';

export interface BoardMeta {
  key: BoardKey;
  name: string;
  icon: string;
  color: string;
  bg: string;
  note: string;
}

export const CATEGORY_MAP: Record<BoardKey, BoardMeta> = {
  weekend: {
    key: 'weekend',
    name: '超级周末',
    icon: '🌙',
    color: '#FF6B35',
    bg: '#FFF0E9',
    note: '2-3天 · 不用请假 · 周五晚上出发，周一照常上班'
  },
  hiking: {
    key: 'hiking',
    name: '山野徒步',
    icon: '🥾',
    color: '#1AAD6E',
    bg: '#EAF7F0',
    note: '体能分级 · 里程爬升透明 · 小团出发'
  },
  smallgroup: {
    key: 'smallgroup',
    name: '小团出行',
    icon: '🤝',
    color: '#0EA5E9',
    bg: '#E8F5FE',
    note: '中文领队全程 · 行程节奏自由 · 深度慢玩'
  },
  domestic: {
    key: 'domestic',
    name: '国内旅行',
    icon: '🏔',
    color: '#8B5CF6',
    bg: '#F1EAFF',
    note: '云南 / 新疆 / 四川 / 西藏，深度长线慢慢走'
  },
  winter: {
    key: 'winter',
    name: '精选冬景',
    icon: '❄️',
    color: '#2563EB',
    bg: '#EAF1FF',
    note: '雪国 · 冰湖 · 温泉，冬季限定精选路线'
  }
};

export const CATEGORY_LIST: BoardMeta[] = [
  CATEGORY_MAP.weekend,
  CATEGORY_MAP.hiking,
  CATEGORY_MAP.smallgroup,
  CATEGORY_MAP.domestic,
  CATEGORY_MAP.winter
];

/** 本地仅保留真实在售路线作为网络异常时的兜底；演示路线已全部下线 */
export const ROUTES: Route[] = [];

export const toBannerImage = (image: string) => image;
