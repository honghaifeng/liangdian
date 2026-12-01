import dayjs from 'dayjs';
import type { OrderStatus } from '@/types';

const pad = (value: number) => String(value).padStart(2, '0');

/** 团期余位文案：>10 充足，0 已满，其余显示具体余位 */
export const formatSessionRest = (left: number): string => {
  if (left <= 0) return '已满';
  if (left > 10) return '充足';
  return `仅剩${left}位`;
};

/** 解析 MM.DD 团期，自动处理跨年 */
export const parseSessionDate = (date: string) => {
  const [month, day] = date.split('.').map(Number);
  const now = dayjs();
  const thisYear = `${now.year()}-${pad(month)}-${pad(day)}`;
  let target = dayjs(thisYear).startOf('day');
  if (target.isBefore(now.startOf('day'))) {
    target = dayjs(`${now.year() + 1}-${pad(month)}-${pad(day)}`).startOf('day');
  }
  return target;
};

/** 团期是否已过期：今年该日期已过且距今不超过半年；超过半年视为下一年度排期 */
export const isSessionExpired = (date: string): boolean => {
  const [month, day] = date.split('.').map(Number);
  if (!month || !day) return false;
  const now = dayjs();
  const target = dayjs(`${now.year()}-${pad(month)}-${pad(day)}`).startOf('day');
  return target.isBefore(now.startOf('day')) && now.diff(target, 'day') <= 183;
};

export const isThisWeek = (date: dayjs.Dayjs) => {
  const start = dayjs().startOf('week');
  return !date.isBefore(start) && date.isBefore(start.add(7, 'day'));
};

export const isNextWeek = (date: dayjs.Dayjs) => {
  const start = dayjs().startOf('week').add(7, 'day');
  return !date.isBefore(start) && date.isBefore(start.add(7, 'day'));
};

/** 剩余支付时间 mm:ss */
export const formatCountdown = (ms: number): string => {
  if (ms <= 0) return '00:00';
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${pad(minutes)}:${pad(seconds)}`;
};

export const maskPhone = (phone: string): string => {
  if (!phone) return '';
  if (phone.length < 7) return phone;
  return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
};

/** 身份证脱敏：仅保留前 4 位与后 4 位 */
export const maskIdCard = (idCard: string): string => {
  if (!idCard) return '';
  if (idCard.length < 8) return idCard;
  return `${idCard.slice(0, 4)}${'*'.repeat(idCard.length - 8)}${idCard.slice(-4)}`;
};

export const ORDER_STATUS_TEXT: Record<OrderStatus, string> = {
  pending: '待付款',
  paid: '待出行',
  completed: '已完成',
  cancelled: '已关闭',
  refunded: '已退款'
};
