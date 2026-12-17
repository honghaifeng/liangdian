import React from 'react';
import { View, Text, Image, Swiper, SwiperItem } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { toBannerImage } from '@/data/routes';
import RouteCard from '@/components/RouteCard';
import { useAppConfig, useCategories, useRoutes } from '@/store/useCatalogStore';
import type { BoardKey, Route } from '@/types';
import styles from './index.module.scss';

const HomePage: React.FC = () => {
  const routes = useRoutes();
  const categories = useCategories();
  const config = useAppConfig();
  // 轮播优先用服务端配置的路线 id，未配置时取前 3 条在售路线
  const pinned = config.bannerRouteIds
    .map(id => routes.find(item => item.id === id))
    .filter((item): item is Route => !!item);
  const banners = (pinned.length ? pinned : routes.slice(0, 3)).slice(0, 5);
  const homeRoutes = routes.slice(0, 4);

  const goSection = (board: BoardKey) => {
    Taro.navigateTo({ url: `/pages/section/index?board=${board}` });
  };

  const goDetail = (id: number) => {
    Taro.navigateTo({ url: `/pages/detail/index?id=${id}` });
  };

  const goBoardTab = () => {
    Taro.switchTab({ url: '/pages/board/index' });
  };

  return (
    <View className={styles.page}>
      <Swiper
        className={styles.banner}
        autoplay
        circular
        interval={4000}
        indicatorDots
        indicatorColor="rgba(255,255,255,0.45)"
        indicatorActiveColor="#ffffff"
      >
        {banners.map(route => (
          <SwiperItem key={route.id} onClick={() => goDetail(route.id)}>
            <View className={styles.bannerItem}>
              <Image
                className={styles.bannerImage}
                src={toBannerImage(route.image)}
                mode="aspectFill"
              />
              <View className={styles.bannerMask} />
              <View className={styles.bannerText}>
                <Text className={styles.bannerTitle}>{route.name}</Text>
                <Text className={styles.bannerSub}>
                  {route.slogan} · ¥{route.price} 起
                </Text>
              </View>
            </View>
          </SwiperItem>
        ))}
      </Swiper>

      <View className={styles.trust}>
        {config.trustBadges.map(item => (
          <View key={item} className={styles.trustItem}>
            <Text className={styles.trustTick}>✔</Text>
            <Text className={styles.trustLabel}>{item}</Text>
          </View>
        ))}
      </View>

      <View className={styles.king}>
        {categories.map(cat => (
          <View
            key={cat.key}
            className={styles.kingItem}
            onClick={() => goSection(cat.key)}
          >
            <View className={styles.kingCircle} style={{ background: cat.bg }}>
              <Text className={styles.kingIcon}>{cat.icon}</Text>
            </View>
            <Text className={styles.kingLabel}>{cat.name}</Text>
          </View>
        ))}
      </View>

      <View className={styles.market}>
        <View
          className={styles.marketItem}
          style={{ color: '#1AAD6E', background: '#EAF7F0' }}
          onClick={() => goSection('weekend')}
        >
          ⚡本周出发
        </View>
        <View
          className={styles.marketItem}
          style={{ color: '#FF6B35', background: '#FFF0E9' }}
          onClick={() => Taro.showToast({ title: '临期特惠筹备中', icon: 'none' })}
        >
          🔥临期特惠
        </View>
        <View
          className={styles.marketItem}
          style={{ color: '#8B5CF6', background: '#F1EAFF' }}
          onClick={goBoardTab}
        >
          ✨全新路线
        </View>
      </View>

      <View className={styles.fallback}>
        <View
          className={styles.fallbackCard}
          style={{ background: 'linear-gradient(135deg,#1AAD6E,#0F8A55)' }}
          onClick={goBoardTab}
        >
          <Text className={styles.fallbackTitle}>🧭 按目的地找</Text>
          <Text className={styles.fallbackDesc}>浙江 / 云南 / 新疆 / 广西…</Text>
        </View>
        <View
          className={styles.fallbackCard}
          style={{ background: 'linear-gradient(135deg,#FF8A50,#FF6B35)' }}
          onClick={() => Taro.navigateTo({ url: '/pages/calendar/index' })}
        >
          <Text className={styles.fallbackTitle}>📅 旅行日历</Text>
          <Text className={styles.fallbackDesc}>看看哪天有团出发</Text>
        </View>
      </View>

      <View className={styles.sectionTitle}>
        <Text className={styles.sectionName}>近期上新</Text>
        <Text className={styles.sectionMore} onClick={goBoardTab}>
          查看更多 ›
        </Text>
      </View>

      <View className={styles.list}>
        {homeRoutes.map(route => (
          <RouteCard key={route.id} route={route} onClick={() => goDetail(route.id)} />
        ))}
      </View>
    </View>
  );
};

export default HomePage;
