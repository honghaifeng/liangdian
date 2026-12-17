import Taro from '@tarojs/taro';
import type {
  InvoiceInfo,
  Order,
  Traveler,
  TravelerProfile,
  UserInfo
} from '@/types';

const BASE_URL = 'https://ld.fronted.love/api';
const TOKEN_KEY = 'liangdian-token-v2';

export const wxacodeUrl = (routeId: number) => `${BASE_URL}/wxacode/${routeId}`;

export interface CreateOrderPayload {
  routeId: number;
  sessionIndex: number;
  adults: number;
  children: number;
  travelers: Traveler[];
  coupon: boolean;
}

const getToken = () => {
  const token = Taro.getStorageSync(TOKEN_KEY);
  return typeof token === 'string' ? token : '';
};

export const clearToken = () => Taro.removeStorageSync(TOKEN_KEY);

async function request<T>(
  path: string,
  options: { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; data?: unknown } = {}
): Promise<T> {
  const token = getToken();
  const res = await Taro.request({
    url: `${BASE_URL}${path}`,
    method: options.method || 'GET',
    data: options.data as Record<string, unknown> | undefined,
    timeout: 15000,
    header: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    }
  });

  if (res.statusCode === 401) {
    clearToken();
    throw new Error('登录已失效，请重新登录');
  }
  if (res.statusCode >= 400) {
    const detail = (res.data as { detail?: unknown })?.detail;
    throw new Error(typeof detail === 'string' ? detail : '请求失败，请稍后再试');
  }
  return res.data as T;
}

export async function login(nickname = '体验用户', phone = ''): Promise<UserInfo> {
  const data: Record<string, unknown> = {};
  if (process.env.TARO_ENV === 'weapp') {
    const result = await Taro.login();
    data.code = result.code;
  } else {
    data.nickname = nickname;
    data.phone = phone;
  }
  const result = await request<{ token: string; user: UserInfo }>('/auth/login', {
    method: 'POST',
    data
  });
  Taro.setStorageSync(TOKEN_KEY, result.token);
  return result.user;
}

export const hasToken = () => Boolean(getToken());

export const fetchMe = () => request<UserInfo>('/me');

/** 服务端路线为宽松结构（管理台字段），由 catalog store 统一归一化为 Route */
export const fetchRoutes = () => request<Array<Record<string, unknown>>>('/routes');

export interface CategoryPayload {
  key: string;
  name: string;
  icon?: string;
  color?: string;
  bg?: string;
  note?: string;
}

export interface AppConfigPayload {
  servicePhone?: string;
  servicePhoneTime?: string;
  trustBadges?: string[];
  promiseTitle?: string;
  promises?: string[];
  bannerRouteIds?: number[];
  homeSectionTitle?: string;
  homeMoreText?: string;
  homeBottomTitle?: string;
  marketChips?: Array<{ label: string; action: string; color?: string; bg?: string }>;
  homeCards?: Array<{
    title: string;
    desc: string;
    action: string;
    color1?: string;
    color2?: string;
  }>;
  detailTabs?: string[];
  filterChips?: Record<string, string[]>;
  detailMode?: 'native' | 'web';
}

export const fetchCategories = () => request<CategoryPayload[]>('/categories');

export const fetchAppConfig = () => request<AppConfigPayload>('/app-config');

export const updateProfile = (payload: { nickname?: string; avatar?: string }) =>
  request<UserInfo>('/me', { method: 'PUT', data: payload });

export const fetchOrders = () => request<Order[]>('/orders');

export const createOrder = (payload: CreateOrderPayload) =>
  request<Order>('/orders', { method: 'POST', data: payload });

export const payOrder = (orderId: string) =>
  request<Order>(`/orders/${orderId}/pay`, { method: 'POST' });

export interface WxPayParams {
  timeStamp: string;
  nonceStr: string;
  package: string;
  signType: 'RSA';
  paySign: string;
}

export const prepayOrder = (orderId: string) =>
  request<{ order: Order; payParams: WxPayParams }>(`/orders/${orderId}/prepay`, {
    method: 'POST'
  });

export const confirmOrder = (orderId: string) =>
  request<Order>(`/orders/${orderId}/confirm`, { method: 'POST' });

export const cancelOrder = (orderId: string) =>
  request<Order>(`/orders/${orderId}/cancel`, { method: 'POST' });

export const refundOrder = (orderId: string) =>
  request<Order>(`/orders/${orderId}/refund`, { method: 'POST' });

export const enableNotice = (orderId: string) =>
  request<Order>(`/orders/${orderId}/notice`, { method: 'POST' });

export const fetchFavorites = () =>
  request<{ routeIds: number[] }>('/favorites').then(data => data.routeIds);

export const toggleFavorite = (routeId: number) =>
  request<{ favorited: boolean; routeIds: number[] }>(`/favorites/toggle/${routeId}`, {
    method: 'POST'
  });

export const fetchTravelers = () => request<TravelerProfile[]>('/travelers');

export const addTraveler = (payload: Omit<TravelerProfile, 'id'>) =>
  request<TravelerProfile>('/travelers', { method: 'POST', data: payload });

export const updateTraveler = (id: string, payload: Omit<TravelerProfile, 'id'>) =>
  request<TravelerProfile>(`/travelers/${id}`, { method: 'PUT', data: payload });

export const removeTraveler = (id: string) =>
  request<{ ok: boolean }>(`/travelers/${id}`, { method: 'DELETE' });

export const fetchContracts = () =>
  request<{ orderIds: string[] }>('/contracts').then(data => data.orderIds);

export const signContract = (orderId: string) =>
  request<{ ok: boolean }>(`/contracts/${orderId}`, { method: 'POST' });

export const fetchInvoices = () => request<InvoiceInfo[]>('/invoices');

export const applyInvoice = (payload: {
  orderId: string;
  titleType: 'personal' | 'company';
  title: string;
  taxNo?: string;
}) => request<{ ok: boolean; status: string }>('/invoices', { method: 'POST', data: payload });

export const fetchCoupons = () =>
  request<{ newUserAvailable: boolean; amount: number }>('/coupons');

export interface UploadPolicy {
  host: string;
  key: string;
  policy: string;
  signature: string;
  accessId: string;
  expire: number;
  maxSize: number;
}

export const getUploadPolicy = (ext: string) =>
  request<UploadPolicy>('/upload/policy', { method: 'POST', data: { ext } });

/**
 * 上传图片/视频到 OSS，返回可直接用于 image/video 的公网地址。
 * 聊天、评价等场景统一走这里，不要在小程序里放 OSS 密钥。
 */
export async function uploadMedia(filePath: string, ext?: string): Promise<string> {
  const suffix = (ext || filePath.split('.').pop() || 'jpg')
    .toLowerCase()
    .replace('jpeg', 'jpg');
  const policy = await getUploadPolicy(suffix);
  const result = await Taro.uploadFile({
    url: policy.host,
    filePath,
    name: 'file',
    formData: {
      key: policy.key,
      policy: policy.policy,
      OSSAccessKeyId: policy.accessId,
      signature: policy.signature,
      success_action_status: '200'
    }
  });
  if (result.statusCode !== 200 && result.statusCode !== 204) {
    throw new Error('上传失败，请重试');
  }
  return `${policy.host}/${policy.key}`;
}
