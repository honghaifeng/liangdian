import React, { useState } from 'react';
import { View, Text } from '@tarojs/components';
import Taro from '@tarojs/taro';
import classnames from 'classnames';
import { CATEGORY_MAP } from '@/data/routes';
import RouteCard from '@/components/RouteCard';
import { useCategories, useRoutes } from '@/store/useCatalogStore';
import type { BoardKey } from '@/types';
import styles from './index.module.scss';

type BoardFilter = 'all' | BoardKey;

const BoardPage: React.FC = () => {
  const [board, setBoard] = useState<BoardFilter>('all');
  const routes = useRoutes();
  const categories = useCategories();

  const list = board === 'all' ? routes : routes.filter(item => item.category === board);
  const current = board === 'all' ? null : categories.find(item => item.key === board);
  const note =
    board === 'all'
      ? `${categories.length} 大板块 · ${routes.length} 条原创路线`
      : current?.note || CATEGORY_MAP[board].note;

  const goDetail = (id: number) => {
    Taro.navigateTo({ url: `/pages/detail/index?id=${id}` });
  };

  return (
    <View className={styles.page}>
      <View className={styles.note}>
        <Text className={styles.noteText}>{note}</Text>
      </View>

      <View className={styles.chips}>
        <View
          className={classnames(styles.chip, board === 'all' && styles.chipOn)}
          onClick={() => setBoard('all')}
        >
          全部
        </View>
        {categories.map(item => (
          <View
            key={item.key}
            className={classnames(styles.chip, board === item.key && styles.chipOn)}
            onClick={() => setBoard(item.key)}
          >
            {item.icon} {item.name}
          </View>
        ))}
      </View>

      <View className={styles.head}>
        <Text className={styles.headTitle}>
          {board === 'all' ? '全部路线' : current?.name || CATEGORY_MAP[board].name}
        </Text>
        <Text className={styles.headSub}>共 {list.length} 条 · 按最近团期排序</Text>
      </View>

      <View className={styles.list}>
        {list.map(route => (
          <RouteCard key={route.id} route={route} onClick={() => goDetail(route.id)} />
        ))}
      </View>
    </View>
  );
};

export default BoardPage;
