import { create } from 'zustand';
import type { BoardKey, LevelType, Route, RouteSession } from '@/types';
import { CATEGORY_LIST, ROUTES as LOCAL_ROUTES } from '@/data/routes';
import * as api from '@/services/api';

export interface CategoryItem {
  key: BoardKey;
  name: string;
}

const BOARD_KEYS: BoardKey[] = CATEGORY_LIST.map(item => item.key);

const LEVEL_TYPE_MAP: Record<string, LevelType> = {
  轻奢: 'lux',
  高端: 'high',
  亲子: 'kid'
};

const toBoardKey = (value: unknown): BoardKey => {
  const key = String(value || '') as BoardKey;
  return BOARD_KEYS.includes(key) ? key : 'domestic';
};

const strList = (value: unknown, fallback: string[]) =>
  Array.isArray(value) && value.length ? value.map(String) : fallback;

/** 服务端路线存在两种结构（前端完整字段 / 管理台 subtitle、duration、notes 字段），统一归一化为 Route */
const normalizeRoute = (raw: Record<string, any>): Route => {
  const points = String(raw.subtitle || raw.slogan || '')
    .split('·')
    .map(item => item.trim())
    .filter(Boolean);
  const itinerary = Array.isArray(raw.itinerary)
    ? raw.itinerary.map((item: Record<string, any>) => ({
        title: String(item.title || [item.day, item.title].filter(Boolean).join(' ')),
        desc: String(item.desc || item.detail || '')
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
    slogan: String(raw.slogan ?? raw.subtitle ?? ''),
    image: String(raw.image || ''),
    level: String(raw.level || '标准'),
    levelType: (raw.levelType as LevelType) || LEVEL_TYPE_MAP[String(raw.level)] || 'std',
    days: String(raw.days ?? raw.duration ?? ''),
    dayCount: Number(raw.dayCount) || parseInt(String(raw.duration || ''), 10) || 0,
    price: Number(raw.price || 0),
    childPrice: Number(raw.childPrice || 0) || undefined,
    category: toBoardKey(raw.category),
    tags: strList(raw.tags, points),
    sellPoints: strList(raw.sellPoints, points),
    difficulty: (raw.difficulty as number) ?? null,
    stats: (raw.stats as string) ?? null,
    ageRange: (raw.ageRange as string) ?? null,
    ageLimit: String(raw.ageLimit || ''),
    groupSize: String(raw.groupSize || ''),
    province: (raw.province as string) ?? null,
    visa: (raw.visa as string) ?? null,
    sessions,
    highlights: strList(raw.highlights, points),
    story: String(raw.story || ''),
    itinerary,
    includes: strList(raw.includes, []),
    excludes: strList(raw.excludes, []),
    notices: strList(
      raw.notices,
      String(raw.notes || '')
        .split('\n')
        .map(item => item.trim())
        .filter(Boolean)
    )
  };
};

interface CatalogState {
  routes: Route[];
  categories: CategoryItem[];
  loaded: boolean;
  load: () => Promise<void>;
}

let pending: Promise<void> | null = null;

export const useCatalogStore = create<CatalogState>()((set, get) => ({
  // 本地数据兜底：拉取失败或未返回前先渲染本地路线，成功后替换为服务端数据
  routes: LOCAL_ROUTES,
  categories: CATEGORY_LIST.map(item => ({ key: item.key, name: item.name })),
  loaded: false,
  load: async () => {
    if (get().loaded) return;
    if (!pending) {
      pending = Promise.all([
        api
          .fetchRoutes()
          .then(items => set({ routes: items.map(normalizeRoute) }))
          .catch(error => {
            console.info('[Store] 路线拉取失败，使用本地数据', error);
          }),
        api
          .fetchCategories()
          .then(items => {
            const cats = items
              .map(item => ({ key: toBoardKey(item.key), name: String(item.name || '') }))
              .filter((item, idx, arr) => item.name && arr.findIndex(x => x.key === item.key) === idx);
            if (cats.length === BOARD_KEYS.length) set({ categories: cats });
          })
          .catch(error => {
            console.info('[Store] 分类拉取失败，使用本地分类', error);
          })
      ])
        .then(() => set({ loaded: true }))
        .finally(() => {
          pending = null;
        });
    }
    return pending;
  }
}));

export const useRoutes = () => useCatalogStore(state => state.routes);

export const useCategories = () => useCatalogStore(state => state.categories);

export const useCatalogLoaded = () => useCatalogStore(state => state.loaded);
