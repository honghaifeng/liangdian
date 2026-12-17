import React from 'react';
import { View, Text, Image, Swiper, SwiperItem } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { toBannerImage } from '@/data/routes';
import RouteCard from '@/components/RouteCard';
import { openRouteDetail } from '@/utils/nav';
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
    openRouteDetail(id);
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
        {config.marketChips.map(chip => (
          <View
            key={chip.label}
            className={styles.marketItem}
            style={{ color: chip.color, background: chip.bg }}
            onClick={() => {
              if (chip.action === 'weekend') goSection('weekend');
              else if (chip.action === 'board') goBoardTab();
              else if (chip.action === 'calendar')
                Taro.navigateTo({ url: '/pages/calendar/index' });
              else Taro.showToast({ title: '敬请期待', icon: 'none' });
            }}
          >
            {chip.label}
          </View>
        ))}
      </View>

      <View className={styles.fallback}>
        {config.homeCards.map(card => (
          <View
            key={card.title}
            className={styles.fallbackCard}
            style={{ background: `linear-gradient(135deg,${card.color1},${card.color2})` }}
            onClick={() =>
              card.action === 'calendar'
                ? Taro.navigateTo({ url: '/pages/calendar/index' })
                : goBoardTab()
            }
          >
            <Text className={styles.fallbackTitle}>{card.title}</Text>
            <Text className={styles.fallbackDesc}>{card.desc}</Text>
          </View>
        ))}
      </View>

      <View className={styles.sectionTitle}>
        <Text className={styles.sectionName}>{config.homeSectionTitle}</Text>
        <Text className={styles.sectionMore} onClick={goBoardTab}>
          {config.homeMoreText}
        </Text>
      </View>

      <View className={styles.list}>
        {homeRoutes.map(route => (
          <RouteCard key={route.id} route={route} onClick={() => goDetail(route.id)} />
        ))}
      </View>

      <View className={styles.listMore}>
        <Text className={styles.listMoreText} onClick={goBoardTab}>
          {config.homeBottomTitle}
        </Text>
      </View>
    </View>
  );
};

export default HomePage;
