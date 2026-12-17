import React from 'react';
import { View, Text } from '@tarojs/components';
import Taro from '@tarojs/taro';
import RouteCard from '@/components/RouteCard';
import { useAppStore } from '@/store/useAppStore';
import { useRoutes } from '@/store/useCatalogStore';
import type { Route } from '@/types';
import { openRouteDetail } from '@/utils/nav';
import styles from './index.module.scss';

const FavoritesPage: React.FC = () => {
  const favorites = useAppStore(state => state.favorites);
  const catalog = useRoutes();
  const routes = favorites
    .map(id => catalog.find(item => item.id === id))
    .filter((route): route is Route => !!route);

  return (
    <View className={styles.page}>
      {routes.length > 0 ? (
        <>
          <Text className={styles.count}>共收藏 {routes.length} 条路线</Text>
          <View className={styles.list}>
            {routes.map(route => (
              <RouteCard
                key={route.id}
                route={route}
                onClick={() =>
                  openRouteDetail(route.id)
                }
              />
            ))}
          </View>
        </>
      ) : (
        <View className={styles.empty}>
          <Text className={styles.emptyIcon}>♡</Text>
          <Text className={styles.emptyTitle}>还没有收藏的路线</Text>
          <Text className={styles.emptyDesc}>在路线详情页点「收藏」，方便下次找到</Text>
          <View
            className={styles.emptyBtn}
            onClick={() => Taro.switchTab({ url: '/pages/board/index' })}
          >
            去挑路线
          </View>
        </View>
      )}
    </View>
  );
};

export default FavoritesPage;
