import dayjs from 'dayjs';
import { ROUTES } from '@/data/routes';
import { parseSessionDate } from '@/utils/format';
import type { BoardKey, Route, RouteSession } from '@/types';

/** 旅行日历仅展示未来 90 天内的团期 */
export const CALENDAR_DAYS = 90;

export interface CalendarSession {
  route: Route;
  session: RouteSession;
  sessionIndex: number;
  date: string;
}

/** 按板块聚合所有路线的未来团期，并按日期升序排列 */
export const buildCalendarSessions = (
  board: BoardKey | 'all'
): CalendarSession[] => {
  const today = dayjs().startOf('day');
  const limit = today.add(CALENDAR_DAYS, 'day');
  const list: CalendarSession[] = [];

  ROUTES.forEach(route => {
    if (board !== 'all' && !route.boards.includes(board)) return;
    route.sessions.forEach((session, sessionIndex) => {
      const date = parseSessionDate(session.date).startOf('day');
      if (date.isBefore(today) || date.isAfter(limit)) return;
      list.push({
        route,
        session,
        sessionIndex,
        date: date.format('YYYY-MM-DD')
      });
    });
  });

  return list.sort(
    (a, b) => a.date.localeCompare(b.date) || a.route.id - b.route.id
  );
};

/** 以日期（YYYY-MM-DD）为 key 分组 */
export const groupSessionsByDate = (sessions: CalendarSession[]) => {
  const map: Record<string, CalendarSession[]> = {};
  sessions.forEach(item => {
    if (!map[item.date]) map[item.date] = [];
    map[item.date].push(item);
  });
  return map;
};
