import { create } from 'zustand';
import type { BoardKey, LevelType, Route, RouteSession } from '@/types';
import { ROUTES as LOCAL_ROUTES } from '@/data/routes';
import * as api from '@/services/api';

const CATEGORY_TO_BOARD: Record<string, BoardKey> = {
  weekend: 'weekend',
  hiking: 'hike',
  smallgroup: 'cn',
  domestic: 'cn',
  winter: 'cn'
};

const LEVEL_TYPE_MAP: Record<string, LevelType> = {
  轻奢: 'lux',
  高端: 'high',
  亲子: 'kid'
};

/** 管理台创建的路线使用 subtitle/duration/notes 等字段，这里统一映射为前端 Route 结构 */
const normalizeRoute = (raw: Record<string, any>): Route => {
  if (Array.isArray(raw.boards)) return raw as Route;

  const points = String(raw.subtitle || '')
    .split('·')
    .map(item => item.trim())
    .filter(Boolean);
  const itinerary = Array.isArray(raw.itinerary)
    ? raw.itinerary.map((item: Record<string, any>) => ({
        title: [item.day, item.title].filter(Boolean).join(' '),
        desc: String(item.detail || item.desc || '')
      }))
    : [];
  const sessions: RouteSession[] = Array.isArray(raw.sessions)
    ? raw.sessions.map((item: Record<string, any>) => ({
        date: String(item.date || ''),
        week: String(item.week || ''),
        left: Number(item.left || 0)
      }))
    : [];

  return {
    id: Number(raw.id),
    name: String(raw.name || ''),
    slogan: String(raw.subtitle || ''),
    image: String(raw.image || ''),
    level: String(raw.level || '标准'),
    levelType: LEVEL_TYPE_MAP[String(raw.level)] || 'std',
    days: String(raw.duration || ''),
    dayCount: parseInt(String(raw.duration || ''), 10) || 0,
    price: Number(raw.price || 0),
    childPrice: Number(raw.childPrice || 0) || undefined,
    boards: [CATEGORY_TO_BOARD[String(raw.category)] || 'cn'],
    tags: points,
    sellPoints: points,
    difficulty: null,
    stats: null,
    ageRange: null,
    ageLimit: '',
    groupSize: '',
    province: null,
    visa: null,
    sessions,
    highlights: points,
    story: '',
    itinerary,
    includes: Array.isArray(raw.includes) ? raw.includes.map(String) : [],
    excludes: Array.isArray(raw.excludes) ? raw.excludes.map(String) : [],
    notices: String(raw.notes || '')
      .split('\n')
      .map(item => item.trim())
      .filter(Boolean)
  };
};

interface CatalogState {
  routes: Route[];
  loaded: boolean;
  load: () => Promise<void>;
}

let pending: Promise<void> | null = null;

export const useCatalogStore = create<CatalogState>()((set, get) => ({
  // 本地数据兜底：拉取失败或未返回前先渲染本地路线，成功后替换为服务端数据
  routes: LOCAL_ROUTES,
  loaded: false,
  load: async () => {
    if (get().loaded) return;
    if (!pending) {
      pending = api
        .fetchRoutes()
        .then(items => set({ routes: items.map(normalizeRoute), loaded: true }))
        .catch(error => {
          console.info('[Store] 路线拉取失败，使用本地数据', error);
          set({ loaded: true });
        })
        .finally(() => {
          pending = null;
        });
    }
    return pending;
  }
}));

export const useRoutes = () => useCatalogStore(state => state.routes);

export const useCatalogLoaded = () => useCatalogStore(state => state.loaded);
