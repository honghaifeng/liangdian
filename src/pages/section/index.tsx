import React, { useEffect, useMemo, useState } from 'react';
import { View, Text } from '@tarojs/components';
import Taro, { useRouter } from '@tarojs/taro';
import classnames from 'classnames';
import { BOARD_MAP } from '@/data/routes';
import RouteCard from '@/components/RouteCard';
import { useRoutes } from '@/store/useCatalogStore';
import type { BoardKey } from '@/types';
import { isNextWeek, isThisWeek, parseSessionDate } from '@/utils/format';
import styles from './index.module.scss';

const CHIP_MAP: Record<BoardKey, string[]> = {
  weekend: ['本周', '下周', '2天', '3天'],
  hike: ['1-2星', '3星+', '露营'],
  kids: ['4-10岁', '6-12岁'],
  cn: ['云南', '新疆', '四川', '西藏'],
  intl: ['免签', '落地签', '电子签', '可代办']
};

const SectionPage: React.FC = () => {
  const router = useRouter();
  const param = router.params.board as BoardKey | undefined;
  const board: BoardKey = param && BOARD_MAP[param] ? param : 'weekend';
  const meta = BOARD_MAP[board];
  const routes = useRoutes();
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    Taro.setNavigationBarTitle({ title: meta.name });
  }, [meta.name]);

  const options = CHIP_MAP[board];

  const list = useMemo(() => {
    let result = routes.filter(item => item.boards.includes(board));

    if (board === 'weekend') {
      const timeChips = selected.filter(item => item === '本周' || item === '下周');
      const dayChips = selected.filter(item => item === '2天' || item === '3天');
      if (timeChips.length > 0) {
        result = result.filter(route =>
          route.sessions.some(session => {
            const date = parseSessionDate(session.date);
            return timeChips.some(chip => (chip === '本周' ? isThisWeek(date) : isNextWeek(date)));
          })
        );
      }
      if (dayChips.length > 0) {
        result = result.filter(route =>
          (dayChips as string[]).includes(route.days)
        );
      }
    }

    if (board === 'hike' && selected.length > 0) {
      const chip = selected[0];
      result = result.filter(route => {
        if (chip === '露营') return route.tags.includes('露营');
        if (chip === '1-2星') return (route.difficulty || 0) <= 2;
        return (route.difficulty || 0) >= 3;
      });
    }

    if (board === 'kids' && selected.length > 0) {
      result = result.filter(route => route.ageRange === selected[0]);
    }

    if (board === 'cn' && selected.length > 0) {
      result = result.filter(route => route.province === selected[0]);
    }

    if (board === 'intl' && selected.length > 0) {
      const chip = selected[0];
      result = result.filter(route => {
        if (!route.visa) return false;
        if (chip === '可代办') return route.visa.includes('可代办');
        return route.visa.includes(chip);
      });
    }

    return result;
  }, [board, selected, routes]);

  const toggleChip = (chip: string) => {
    if (board === 'weekend') {
      setSelected(prev =>
        prev.includes(chip) ? prev.filter(item => item !== chip) : [...prev, chip]
      );
      return;
    }
    setSelected(prev => (prev.includes(chip) ? [] : [chip]));
  };

  const goDetail = (id: number) => {
    Taro.navigateTo({ url: `/pages/detail/index?id=${id}` });
  };

  const recommendations = routes.filter(item => item.boards.includes(board)).slice(0, 2);

  return (
    <View className={styles.page}>
      <View className={styles.hero} style={{ background: meta.bg }}>
        <Text className={styles.heroIcon}>{meta.icon}</Text>
        <View className={styles.heroInfo}>
          <Text className={styles.heroName} style={{ color: meta.color }}>
            {meta.name}
          </Text>
          <Text className={styles.heroNote}>{meta.note}</Text>
        </View>
      </View>

      <View className={styles.chips}>
        <View
          className={classnames(styles.chip, selected.length === 0 && styles.chipOn)}
          onClick={() => setSelected([])}
        >
          全部
        </View>
        {options.map(option => (
          <View
            key={option}
            className={classnames(styles.chip, selected.includes(option) && styles.chipOn)}
            onClick={() => toggleChip(option)}
          >
            {option}
          </View>
        ))}
      </View>

      <View className={styles.head}>
        <Text className={styles.headTitle}>
          {selected.length > 0 ? selected.join(' · ') : '全部路线'}
        </Text>
        <Text className={styles.headSub}>共 {list.length} 条</Text>
      </View>

      {list.length > 0 ? (
        <View className={styles.list}>
          {list.map(route => (
            <RouteCard key={route.id} route={route} onClick={() => goDetail(route.id)} />
          ))}
        </View>
      ) : (
        <View className={styles.empty}>
          <Text className={styles.emptyIcon}>🌱</Text>
          <Text className={styles.emptyTitle}>该筛选暂时没有路线</Text>
          <Text className={styles.emptyDesc}>换个条件看看，或看看同板块的热门路线</Text>
          <View className={styles.emptyBtn} onClick={() => setSelected([])}>
            清除筛选
          </View>
        </View>
      )}

      {list.length === 0 && (
        <View className={styles.recommend}>
          <Text className={styles.recommendTitle}>同板块推荐</Text>
          {recommendations.map(route => (
            <RouteCard key={route.id} route={route} onClick={() => goDetail(route.id)} />
          ))}
        </View>
      )}
    </View>
  );
};

export default SectionPage;
