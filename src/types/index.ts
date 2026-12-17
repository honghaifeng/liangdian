export type BoardKey = 'weekend' | 'hiking' | 'smallgroup' | 'domestic' | 'winter';

export type LevelType = 'std' | 'lux' | 'high' | 'kid';

export interface RouteSession {
  date: string;
  week: string;
  left: number;
  note?: string;
}

export interface ItineraryItem {
  /** 天序号，如 D1 */
  day?: string;
  title: string;
  desc: string;
}

/** 路线瞬间卡片：标题 + 描述 */
export interface RouteMoment {
  t: string;
  x: string;
}

/** 费用条目：小标题 + 说明 */
export interface FeeBlockItem {
  k: string;
  v: string;
}

export interface Route {
  id: number;
  name: string;
  slogan: string;
  image: string;
  level: string;
  levelType: LevelType;
  days: string;
  dayCount: number;
  price: number;
  childPrice?: number;
  category: BoardKey;
  tags: string[];
  sellPoints: string[];
  difficulty: number | null;
  stats: string | null;
  ageRange: string | null;
  ageLimit: string;
  groupSize: string;
  province: string | null;
  visa: string | null;
  sessions: RouteSession[];
  highlights: string[];
  story: string;
  itinerary: ItineraryItem[];
  includes: string[];
  excludes: string[];
  notices: string[];
  /** 副标题，形如「2-6 人私家小团 · 成都出发」 */
  subtitle?: string;
  /** 行程时长文案，如 6天5晚 */
  duration?: string;
  /** 出发 / 集合城市 */
  departCity?: string;
  /** 亮点长图 */
  openingImage?: string;
  /** 图集（hero 轮播 + 查看全部） */
  gallery?: string[];
  /** 路线设计配图，与 highlights 一一对应 */
  designImages?: string[][];
  /** 每日配图，如 { D2: 'url' } */
  dayImages?: Record<string, string>;
  /** 这一路的几个瞬间 */
  moments?: RouteMoment[];
  /** 为什么和我们一起去 */
  whyUs?: string[];
  /** 行程点顺序 */
  routeStops?: string[];
  /** 退改规则：[条件, 结果] */
  refund?: [string, string][];
  /** 结构化费用说明 */
  feeBlocks?: { includes: FeeBlockItem[]; excludes: FeeBlockItem[] };
  /** 原始分节长文，形如「【门票参考】…」 */
  notes?: string;
  /** 单条路线的详情打开方式，留空=跟随全站配置 */
  detailMode?: 'native' | 'web' | '';
}

export type TravelerType = 'adult' | 'child';

export interface Traveler {
  name: string;
  phone: string;
  type: TravelerType;
}

/** 常用出行人（本地出行人库） */
export interface TravelerProfile {
  id: string;
  name: string;
  phone: string;
  idCard: string;
  type: TravelerType;
}

export type InvoiceStatus = 'processing' | 'done';

/** 发票申请记录 */
export interface InvoiceInfo {
  orderId: string;
  titleType: 'personal' | 'company';
  title: string;
  taxNo?: string;
  amount: number;
  status: InvoiceStatus;
  createdAt: number;
}

export type OrderStatus = 'pending' | 'paid' | 'completed' | 'cancelled' | 'refunded';

export interface Order {
  id: string;
  routeId: number;
  routeName: string;
  routeImage: string;
  level: string;
  sessionIndex: number;
  sessionDate: string;
  sessionWeek: string;
  adults: number;
  children: number;
  adultPrice: number;
  childPrice: number;
  travelers: Traveler[];
  couponAmount: number;
  total: number;
  status: OrderStatus;
  createdAt: number;
  expireAt: number;
  paidAt?: number;
  refundedAt?: number;
  noticeEnabled: boolean;
}

export interface UserInfo {
  loggedIn: boolean;
  nickname: string;
  phone: string;
  avatar: string;
}
