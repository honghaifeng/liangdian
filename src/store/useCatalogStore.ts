import { create } from 'zustand';
import Taro from '@tarojs/taro';
import type { BoardKey, LevelType, Route, RouteSession } from '@/types';
import { CATEGORY_LIST, CATEGORY_MAP, ROUTES as LOCAL_ROUTES } from '@/data/routes';
import * as api from '@/services/api';

export interface CategoryItem {
  key: BoardKey;
  name: string;
  icon: string;
  color: string;
  bg: string;
  note: string;
}

export interface MarketChip {
  label: string;
  action: 'weekend' | 'toast' | 'board' | 'calendar';
  color?: string;
  bg?: string;
}

export interface HomeCard {
  title: string;
  desc: string;
  action: 'board' | 'calendar';
  color1?: string;
  color2?: string;
}

export interface AppConfig {
  servicePhone: string;
  servicePhoneTime: string;
  trustBadges: string[];
  promiseTitle: string;
  promises: string[];
  bannerRouteIds: number[];
  homeSectionTitle: string;
  homeMoreText: string;
  homeBottomTitle: string;
  marketChips: MarketChip[];
  homeCards: HomeCard[];
  detailTabs: string[];
  filterChips: Record<string, string[]>;
}

const BOARD_KEYS: BoardKey[] = CATEGORY_LIST.map(item => item.key);

const LOCAL_CATEGORIES: CategoryItem[] = CATEGORY_LIST.map(item => ({
  key: item.key,
  name: item.name,
  icon: item.icon,
  color: item.color,
  bg: item.bg,
  note: item.note
}));

const LOCAL_CONFIG: AppConfig = {
  servicePhone: '13914501327',
  servicePhoneTime: '9:00-21:00',
  trustBadges: ['正规旅行社资质', '100%原创路线', '安全保障', '不成团赔付'],
  promiseTitle: '🛡 报名无忧',
  promises: [
    '不成团全额退款，并赔付高铁票损失',
    '出发前 7 天可无损改期一次',
    '全款支付，微信支付安全保障'
  ],
  bannerRouteIds: [],
  homeSectionTitle: '近期上新',
  homeMoreText: '查看更多 ›',
  homeBottomTitle: '还没有喜欢的？看看全部路线',
  marketChips: [
    { label: '⚡本周出发', action: 'weekend', color: '#1AAD6E', bg: '#EAF7F0' },
    { label: '🔥临期特惠', action: 'toast', color: '#FF6B35', bg: '#FFF0E9' },
    { label: '✨全新路线', action: 'board', color: '#8B5CF6', bg: '#F1EAFF' }
  ],
  homeCards: [
    {
      title: '🧭 按目的地找',
      desc: '浙江 / 云南 / 新疆 / 广西…',
      action: 'board',
      color1: '#1AAD6E',
      color2: '#0F8A55'
    },
    {
      title: '📅 旅行日历',
      desc: '看看哪天有团出发',
      action: 'calendar',
      color1: '#FF8A50',
      color2: '#FF6B35'
    }
  ],
  detailTabs: ['亮点', '行程', '费用', '须知'],
  filterChips: {
    weekend: ['本周', '下周', '2天', '3天'],
    hiking: ['1-2星', '3星+', '露营'],
    smallgroup: [],
    domestic: ['云南', '新疆', '四川', '西藏'],
    winter: []
  }
};

/** 服务端数据缓存的有效期：超过后下次进入小程序自动静默刷新 */
const CACHE_TTL = 60 * 1000;

/** 本地持久化上一次成功拉取的真实数据，冷启动网络异常时先顶上；版本号变更时自动废弃旧缓存 */
const STORAGE_KEY = 'catalog_cache_v2';

interface CacheShape {
  routes: Route[];
  categories: CategoryItem[];
  config: AppConfig;
  loadedAt: number;
}

const readCache = (): CacheShape | null => {
  try {
    const raw = Taro.getStorageSync(STORAGE_KEY);
    if (!raw || typeof raw !== 'object' || !Array.isArray((raw as CacheShape).routes)) return null;
    return raw as CacheShape;
  } catch {
    return null;
  }
};

const writeCache = (data: CacheShape) => {
  try {
    Taro.setStorageSync(STORAGE_KEY, data);
  } catch {
    // 存储失败不影响主流程
  }
};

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
        day: String(item.day || ''),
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
  // 富内容字段：服务端按路线配置，缺省时保持空，详情页按空态降级
  const gallery = strList(raw.gallery, []);
  const designImages: string[][] = Array.isArray(raw.designImages)
    ? raw.designImages.map((group: unknown) => (Array.isArray(group) ? group.map(String) : []))
    : [];
  const dayImages: Record<string, string> =
    raw.dayImages && typeof raw.dayImages === 'object' && !Array.isArray(raw.dayImages)
      ? Object.entries(raw.dayImages as Record<string, unknown>).reduce<Record<string, string>>(
          (acc, [key, value]) => {
            if (value) acc[String(key)] = String(value);
            return acc;
          },
          {}
        )
      : {};
  const moments = Array.isArray(raw.moments)
    ? raw.moments
        .filter((item: Record<string, any>) => item && (item.t || item.x))
        .map((item: Record<string, any>) => ({ t: String(item.t || ''), x: String(item.x || '') }))
    : [];
  const refund: [string, string][] = Array.isArray(raw.refund)
    ? raw.refund
        .filter((item: unknown) => Array.isArray(item) && item.length >= 2)
        .map((item: unknown[]) => [String(item[0]), String(item[1])] as [string, string])
    : [];
  const feeBlocks = raw.feeBlocks
    ? {
        includes: Array.isArray(raw.feeBlocks.includes)
          ? raw.feeBlocks.includes.map((item: Record<string, any>) => ({
              k: String(item.k || ''),
              v: String(item.v || '')
            }))
          : [],
        excludes: Array.isArray(raw.feeBlocks.excludes)
          ? raw.feeBlocks.excludes.map((item: Record<string, any>) => ({
              k: String(item.k || ''),
              v: String(item.v || '')
            }))
          : []
      }
    : undefined;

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
    ),
    subtitle: String(raw.subtitle || ''),
    duration: String(raw.duration || ''),
    departCity: String(raw.departCity || ''),
    openingImage: String(raw.openingImage || ''),
    gallery,
    designImages,
    dayImages,
    moments,
    whyUs: strList(raw.whyUs ?? raw.why, []),
    routeStops: strList(raw.routeStops, []),
    refund,
    feeBlocks,
    notes: String(raw.notes || ''),
    detailMode: raw.detailMode === 'web' ? 'web' : raw.detailMode === 'native' ? 'native' : ''
  };
};

const normalizeCategories = (items: api.CategoryPayload[]): CategoryItem[] =>
  items
    .map(item => {
      const key = toBoardKey(item.key);
      const base = CATEGORY_MAP[key];
      return {
        key,
        name: String(item.name || base.name),
        icon: String(item.icon || base.icon),
        color: String(item.color || base.color),
        bg: String(item.bg || base.bg),
        note: String(item.note || base.note)
      };
    })
    .filter((item, idx, arr) => arr.findIndex(x => x.key === item.key) === idx);

interface CatalogState {
  routes: Route[];
  categories: CategoryItem[];
  config: AppConfig;
  loaded: boolean;
  loadedAt: number;
  load: (force?: boolean) => Promise<void>;
}

let pending: Promise<void> | null = null;

const cached = readCache();

export const useCatalogStore = create<CatalogState>()((set, get) => ({
  // 初始值优先用上次成功拉取的真实数据，其次本地占位
  routes: cached?.routes?.length ? cached.routes : LOCAL_ROUTES,
  categories: cached?.categories?.length ? cached.categories : LOCAL_CATEGORIES,
  config: cached?.config ? { ...LOCAL_CONFIG, ...cached.config } : LOCAL_CONFIG,
  loaded: false,
  loadedAt: cached?.loadedAt || 0,
  load: async (force = false) => {
    const { loaded, loadedAt } = get();
    if (loaded && !force && Date.now() - loadedAt < CACHE_TTL) return;
    if (pending) return pending;
    pending = Promise.all([
      api
        .fetchRoutes()
        .then(items => set({ routes: items.map(normalizeRoute) }))
        .catch(error => {
          console.info('[Store] 路线拉取失败，沿用缓存', error);
        }),
      api
        .fetchCategories()
        .then(items => {
          if (items.length) set({ categories: normalizeCategories(items) });
        })
        .catch(error => {
          console.info('[Store] 分类拉取失败，沿用缓存', error);
        }),
      api
        .fetchAppConfig()
        .then(cfg =>
          set({
            config: {
              ...LOCAL_CONFIG,
              ...cfg,
              servicePhone: cfg.servicePhone || LOCAL_CONFIG.servicePhone,
              servicePhoneTime: cfg.servicePhoneTime || LOCAL_CONFIG.servicePhoneTime,
              promiseTitle: cfg.promiseTitle || LOCAL_CONFIG.promiseTitle,
              homeSectionTitle: cfg.homeSectionTitle || LOCAL_CONFIG.homeSectionTitle,
              homeMoreText: cfg.homeMoreText || LOCAL_CONFIG.homeMoreText,
              homeBottomTitle: cfg.homeBottomTitle || LOCAL_CONFIG.homeBottomTitle,
              trustBadges: strList(cfg.trustBadges, LOCAL_CONFIG.trustBadges),
              promises: strList(cfg.promises, LOCAL_CONFIG.promises),
              detailTabs: strList(cfg.detailTabs, LOCAL_CONFIG.detailTabs),
              marketChips:
                Array.isArray(cfg.marketChips) && cfg.marketChips.length
                  ? (cfg.marketChips as MarketChip[])
                  : LOCAL_CONFIG.marketChips,
              homeCards:
                Array.isArray(cfg.homeCards) && cfg.homeCards.length
                  ? (cfg.homeCards as HomeCard[])
                  : LOCAL_CONFIG.homeCards,
              filterChips:
                cfg.filterChips && typeof cfg.filterChips === 'object'
                  ? cfg.filterChips
                  : LOCAL_CONFIG.filterChips,
              bannerRouteIds: Array.isArray(cfg.bannerRouteIds) ? cfg.bannerRouteIds : []
            }
          })
        )
        .catch(error => {
          console.info('[Store] 配置拉取失败，沿用缓存', error);
        })
    ])
      .then(() => {
        const state = get();
        set({ loaded: true, loadedAt: Date.now() });
        writeCache({
          routes: state.routes,
          categories: state.categories,
          config: state.config,
          loadedAt: Date.now()
        });
      })
      .finally(() => {
        pending = null;
      });
    return pending;
  }
}));

export const useRoutes = () => useCatalogStore(state => state.routes);

export const useCategories = () => useCatalogStore(state => state.categories);

export const useAppConfig = () => useCatalogStore(state => state.config);

export const useCatalogLoaded = () => useCatalogStore(state => state.loaded);
