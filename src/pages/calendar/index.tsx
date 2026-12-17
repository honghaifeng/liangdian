import React, { useState } from 'react';
import { View, Text, Image } from '@tarojs/components';
import Taro from '@tarojs/taro';
import classnames from 'classnames';
import dayjs from 'dayjs';
import { formatSessionRest } from '@/utils/format';
import { useCategories, useRoutes } from '@/store/useCatalogStore';
import {
  CALENDAR_DAYS,
  buildCalendarSessions,
  groupSessionsByDate
} from '@/utils/calendar';
import type { BoardKey } from '@/types';
import styles from './index.module.scss';

const WEEK_LABELS = ['日', '一', '二', '三', '四', '五', '六'];
const WEEK_TEXT = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

type BoardFilter = BoardKey | 'all';

const CalendarPage: React.FC = () => {
  const routes = useRoutes();
  const categories = useCategories();
  const today = dayjs().startOf('day');
  const limit = today.add(CALENDAR_DAYS, 'day');
  const minMonth = today.startOf('month');
  const maxMonth = limit.startOf('month');

  const initialSessions = buildCalendarSessions('all', routes);
  const [board, setBoard] = useState<BoardFilter>('all');
  const [month, setMonth] = useState(() => dayjs().startOf('month'));
  const [selected, setSelected] = useState(
    initialSessions[0]?.date || today.format('YYYY-MM-DD')
  );

  const sessions = buildCalendarSessions(board, routes);
  const byDate = groupSessionsByDate(sessions);
  const selectedItems = byDate[selected] || [];
  const routeCount = new Set(sessions.map(item => item.route.id)).size;

  const offset = month.startOf('month').day();
  const daysInMonth = month.daysInMonth();
  const monthLabel = month.format('YYYY年M月');

  const changeBoard = (key: BoardFilter) => {
    setBoard(key);
    const next = buildCalendarSessions(key, routes);
    const inMonth = next.find(item => dayjs(item.date).isSame(month, 'month'));
    setSelected(inMonth ? inMonth.date : next[0]?.date || '');
  };

  const shiftMonth = (delta: number) => {
    const next = month.add(delta, 'month');
    if (next.isBefore(minMonth, 'month') || next.isAfter(maxMonth, 'month')) return;
    setMonth(next);
    const inMonth = sessions.find(item => dayjs(item.date).isSame(next, 'month'));
    setSelected(inMonth ? inMonth.date : '');
  };

  const goDetail = (routeId: number) => {
    Taro.navigateTo({ url: `/pages/detail/index?id=${routeId}` });
  };

  const selectedDay = selected ? dayjs(selected) : null;

  return (
    <View className={styles.page}>
      <View className={styles.banner}>
        <Text className={styles.bannerTitle}>旅行日历</Text>
        <Text className={styles.bannerDesc}>
          未来 {CALENDAR_DAYS} 天 · {sessions.length} 个团期 · {routeCount} 条路线
        </Text>
      </View>

      <View className={styles.chips}>
        <View
          className={classnames(styles.chip, board === 'all' && styles.chipOn)}
          onClick={() => changeBoard('all')}
        >
          全部
        </View>
        {categories.map(item => (
          <View
            key={item.key}
            className={classnames(styles.chip, board === item.key && styles.chipOn)}
            onClick={() => changeBoard(item.key)}
          >
            {item.name}
          </View>
        ))}
      </View>

      <View className={styles.calendar}>
        <View className={styles.monthBar}>
          <Text
            className={classnames(
              styles.monthArrow,
              month.isSame(minMonth, 'month') && styles.monthArrowOff
            )}
            onClick={() => shiftMonth(-1)}
          >
            ‹
          </Text>
          <Text className={styles.monthLabel}>{monthLabel}</Text>
          <Text
            className={classnames(
              styles.monthArrow,
              month.isSame(maxMonth, 'month') && styles.monthArrowOff
            )}
            onClick={() => shiftMonth(1)}
          >
            ›
          </Text>
        </View>

        <View className={styles.weekRow}>
          {WEEK_LABELS.map(label => (
            <Text key={label} className={styles.weekLabel}>
              {label}
            </Text>
          ))}
        </View>

        <View className={styles.grid}>
          {Array.from({ length: offset }).map((_, index) => (
            <View key={`blank-${index}`} className={styles.dayCell} />
          ))}
          {Array.from({ length: daysInMonth }).map((_, index) => {
            const day = index + 1;
            const current = month.date(day);
            const dateStr = current.format('YYYY-MM-DD');
            const has = !!byDate[dateStr];
            const inRange =
              !current.isBefore(today, 'day') && !current.isAfter(limit, 'day');
            const isSelected = dateStr === selected;
            return (
              <View
                key={dateStr}
                className={classnames(styles.dayCell, !inRange && styles.dayCellOff)}
                onClick={() => {
                  if (inRange) setSelected(dateStr);
                }}
              >
                <View
                  className={classnames(
                    styles.dayNumWrap,
                    isSelected && styles.dayNumWrapOn,
                    !isSelected && has && styles.dayNumWrapHas
                  )}
                >
                  <Text
                    className={classnames(styles.dayNum, isSelected && styles.dayNumOn)}
                  >
                    {day}
                  </Text>
                  {has && (
                    <View className={classnames(styles.dot, isSelected && styles.dotOn)} />
                  )}
                </View>
              </View>
            );
          })}
        </View>

        <View className={styles.legend}>
          <View className={styles.legendDot} />
          <Text className={styles.legendText}>有团出发</Text>
        </View>
      </View>

      <View className={styles.dayPanel}>
        <View className={styles.dayHead}>
          <Text className={styles.dayTitle}>
            {selectedDay
              ? `${selectedDay.format('M月D日')} ${WEEK_TEXT[selectedDay.day()]}`
              : '选择日期'}
          </Text>
          <Text className={styles.dayCount}>{selectedItems.length} 个团期</Text>
        </View>

        {selectedItems.length > 0 ? (
          <View className={styles.list}>
            {selectedItems.map(item => (
              <View
                key={`${item.route.id}-${item.session.date}`}
                className={styles.item}
                onClick={() => goDetail(item.route.id)}
              >
                <Image
                  className={styles.itemImage}
                  src={item.route.image}
                  mode="aspectFill"
                />
                <View className={styles.itemBody}>
                  <Text className={styles.itemName}>{item.route.name}</Text>
                  <Text className={styles.itemMeta}>
                    {item.route.level} · {item.route.days}
                    {item.session.note ? ` · ${item.session.note}` : ''}
                  </Text>
                  <View className={styles.itemFoot}>
                    <Text className={styles.itemPrice}>¥{item.route.price}</Text>
                    <Text
                      className={classnames(
                        styles.itemRest,
                        item.session.left <= 0 && styles.itemRestFull
                      )}
                    >
                      {formatSessionRest(item.session.left)}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View className={styles.empty}>
            <Text className={styles.emptyIcon}>📅</Text>
            <Text className={styles.emptyText}>这一天还没有团期，换个日期看看</Text>
          </View>
        )}
      </View>
    </View>
  );
};

export default CalendarPage;
