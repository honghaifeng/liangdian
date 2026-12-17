export type BoardKey = 'weekend' | 'hiking' | 'smallgroup' | 'domestic' | 'winter';

export type LevelType = 'std' | 'lux' | 'high' | 'kid';

export interface RouteSession {
  date: string;
  week: string;
  left: number;
  note?: string;
}

export interface ItineraryItem {
  title: string;
  desc: string;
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
