import React, { useState } from 'react';
import { View, Text, Image } from '@tarojs/components';
import Taro, { useRouter, useShareAppMessage } from '@tarojs/taro';
import classnames from 'classnames';
import { BOARD_MAP } from '@/data/routes';
import SessionSheet from '@/components/SessionSheet';
import PosterSheet from '@/components/PosterSheet';
import { useAppStore } from '@/store/useAppStore';
import { useCatalogLoaded, useRoutes } from '@/store/useCatalogStore';
import styles from './index.module.scss';

const TABS = ['亮点', '行程', '费用', '须知'];

const DetailPage: React.FC = () => {
  const router = useRouter();
  // 小程序码扫码进入时路线 id 在 scene 参数里
  const sceneId = router.params.scene ? decodeURIComponent(router.params.scene) : '';
  const routes = useRoutes();
  const catalogLoaded = useCatalogLoaded();
  const route = routes.find(item => item.id === Number(router.params.id || sceneId || 0));
  const favorites = useAppStore(state => state.favorites);
  const toggleFavorite = useAppStore(state => state.toggleFavorite);
  const [tab, setTab] = useState(0);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [posterVisible, setPosterVisible] = useState(false);

  useShareAppMessage(() => ({
    title: route ? `${route.name} · ¥${route.price} 起` : '亮点旅行',
    path: route ? `/pages/detail/index?id=${route.id}` : '/pages/home/index',
    imageUrl: route?.image
  }));

  if (!route) {
    return (
      <View className={styles.missing}>
        <Text className={styles.missingIcon}>🧭</Text>
        <Text className={styles.missingText}>
          {catalogLoaded ? '路线不存在或已下架' : '路线加载中…'}
        </Text>
        <View
          className={styles.missingBtn}
          onClick={() => Taro.switchTab({ url: '/pages/board/index' })}
        >
          看看其他路线
        </View>
      </View>
    );
  }

  const isFav = favorites.includes(route.id);
  const soldOut = route.sessions.every(session => session.left <= 0);

  const keyInfos = route.boards.includes('kids')
    ? [
        { label: '适合年龄', value: route.ageRange || '4-12岁' },
        { label: '亲子领队', value: '全程陪同' },
        { label: '医护随行', value: '全程配备' }
      ]
    : route.boards.includes('hike')
      ? [
          { label: '体能要求', value: `${'★'.repeat(route.difficulty || 1)} ${route.difficulty || 1}星` },
          { label: '年龄限制', value: route.ageLimit },
          { label: '每期小团', value: route.groupSize }
        ]
      : [
          { label: '行程天数', value: route.days },
          { label: '每期小团', value: route.groupSize },
          { label: '年龄限制', value: route.ageLimit }
        ];

  const handleFavorite = async () => {
    if (!useAppStore.getState().user.loggedIn) {
      const res = await Taro.showModal({
        title: '微信授权登录',
        content: '登录后可收藏路线，并在多端同步',
        confirmText: '授权登录',
        cancelText: '暂不'
      });
      if (!res.confirm) return;
      try {
        await useAppStore.getState().login();
      } catch (error) {
        Taro.showToast({ title: (error as Error).message, icon: 'none' });
        return;
      }
    }
    try {
      const added = await toggleFavorite(route.id);
      Taro.showToast({ title: added ? '已加入收藏' : '已取消收藏', icon: 'none' });
    } catch (error) {
      Taro.showToast({ title: (error as Error).message, icon: 'none' });
    }
  };

  const handleSheetConfirm = (index: number) => {
    setSheetVisible(false);
    Taro.navigateTo({ url: `/pages/order/index?routeId=${route.id}&sessionIndex=${index}` });
  };

  return (
    <View className={styles.page}>
      <View className={styles.heroWrap}>
        <Image className={styles.hero} src={route.image} mode="aspectFill" />
        <View className={styles.heroFade} />
        <View className={classnames(styles.heroLevel, styles[route.levelType])}>
          {route.level}
        </View>
      </View>

      <View className={styles.infoCard}>
        <View className={styles.tagRow}>
          <Text className={styles.levelTag}>{route.level}</Text>
          <Text className={styles.softTag}>{route.days}</Text>
          {route.boards.map(board => (
            <Text key={board} className={styles.boardTag}>
              {BOARD_MAP[board].icon} {BOARD_MAP[board].name}
            </Text>
          ))}
        </View>
        <Text className={styles.name}>{route.name}</Text>
        <Text className={styles.slogan}>{route.slogan}</Text>
        <View className={styles.sellPoints}>
          {route.sellPoints.map(point => (
            <Text key={point} className={styles.sellPoint}>
              {point}
            </Text>
          ))}
        </View>
        <View className={styles.priceRow}>
          <View className={styles.priceWrap}>
            <Text className={styles.price}>¥{route.price}</Text>
            <Text className={styles.priceUnit}>起/人</Text>
            {route.childPrice && (
              <Text className={styles.priceChild}>儿童 ¥{route.childPrice}</Text>
            )}
          </View>
          <Text className={styles.groupSize}>{route.groupSize} 小团</Text>
        </View>
      </View>

      <View className={styles.keybar}>
        {keyInfos.map(item => (
          <View key={item.label} className={styles.keyItem}>
            <Text className={styles.keyLabel}>{item.label}</Text>
            <Text className={styles.keyValue}>{item.value}</Text>
          </View>
        ))}
      </View>

      <View className={styles.safeCard}>
        <Text className={styles.safeTitle}>🛡 报名无忧</Text>
        <View className={styles.safeRow}>
          <Text className={styles.safeDot}>✔</Text>
          <Text>不成团全额退款，并赔付高铁票损失</Text>
        </View>
        <View className={styles.safeRow}>
          <Text className={styles.safeDot}>✔</Text>
          <Text>出发前 7 天可无损改期一次</Text>
        </View>
        <View className={styles.safeRow}>
          <Text className={styles.safeDot}>✔</Text>
          <Text>全款支付，微信支付安全保障</Text>
        </View>
      </View>

      <View className={styles.tabs}>
        {TABS.map((item, index) => (
          <View
            key={item}
            className={classnames(styles.tabItem, tab === index && styles.tabItemOn)}
            onClick={() => setTab(index)}
          >
            <Text>{item}</Text>
          </View>
        ))}
      </View>

      <View className={styles.tabBody}>
        {tab === 0 && (
          <View>
            {route.highlights.map(highlight => (
              <View key={highlight} className={styles.highlight}>
                <Text className={styles.highlightDot}>●</Text>
                <Text className={styles.highlightText}>{highlight}</Text>
              </View>
            ))}
            <View className={styles.say}>
              <Text className={styles.sayLabel}>领队说</Text>
              <Text className={styles.sayText}>{route.story}</Text>
            </View>
          </View>
        )}

        {tab === 1 && (
          <View className={styles.timeline}>
            {route.itinerary.map(item => (
              <View key={item.title} className={styles.timelineItem}>
                <View className={styles.timelineDot} />
                <Text className={styles.timelineTitle}>{item.title}</Text>
                <Text className={styles.timelineDesc}>{item.desc}</Text>
              </View>
            ))}
          </View>
        )}

        {tab === 2 && (
          <View>
            <Text className={styles.feeTitle}>费用包含</Text>
            {route.includes.map(item => (
              <View key={item} className={styles.feeRow}>
                <Text className={styles.feePlus}>＋</Text>
                <Text className={styles.feeText}>{item}</Text>
              </View>
            ))}
            <Text className={styles.feeTitle}>费用不含</Text>
            {route.excludes.map(item => (
              <View key={item} className={styles.feeRow}>
                <Text className={styles.feeMinus}>－</Text>
                <Text className={styles.feeText}>{item}</Text>
              </View>
            ))}
          </View>
        )}

        {tab === 3 && (
          <View>
            {route.notices.map((notice, index) => (
              <View key={notice} className={styles.noticeRow}>
                <Text className={styles.noticeIndex}>{index + 1}</Text>
                <Text className={styles.noticeText}>{notice}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <View className={styles.bottomBar}>
        <View className={styles.fav} onClick={() => setPosterVisible(true)}>
          <Text className={styles.favIcon}>↗</Text>
          <Text className={styles.favText}>分享</Text>
        </View>
        <View className={styles.fav} onClick={handleFavorite}>
          <Text className={classnames(styles.favIcon, isFav && styles.favIconOn)}>
            {isFav ? '♥' : '♡'}
          </Text>
          <Text className={styles.favText}>{isFav ? '已收藏' : '收藏'}</Text>
        </View>
        <View
          className={classnames(styles.cta, soldOut && styles.ctaDisabled)}
          onClick={() => {
            if (soldOut) {
              Taro.showToast({ title: '该路线团期已满', icon: 'none' });
              return;
            }
            setSheetVisible(true);
          }}
        >
          {soldOut ? '已售罄' : '选择团期'}
        </View>
      </View>

      <SessionSheet
        visible={sheetVisible}
        sessions={route.sessions}
        price={route.price}
        onClose={() => setSheetVisible(false)}
        onConfirm={handleSheetConfirm}
      />

      <PosterSheet
        visible={posterVisible}
        route={route}
        onClose={() => setPosterVisible(false)}
      />
    </View>
  );
};

export default DetailPage;
