import React from 'react';
import { View, Text, Image } from '@tarojs/components';
import classnames from 'classnames';
import type { Route } from '@/types';
import { formatSessionRest } from '@/utils/format';
import styles from './index.module.scss';

interface RouteCardProps {
  route: Route;
  onClick: () => void;
}

const RouteCard: React.FC<RouteCardProps> = ({ route, onClick }) => {
  const showStats = route.boards.includes('hike') && route.stats;
  const nearSessions = route.sessions.slice(0, 2);

  return (
    <View className={styles.card} onClick={onClick}>
      <View className={styles.coverWrap}>
        <Image className={styles.cover} src={route.image} mode="aspectFill" />
        <View className={classnames(styles.level, styles[route.levelType])}>{route.level}</View>
        {route.ageRange && (
          <View className={styles.ageBadge}>{route.ageRange.replace('适合', '')}</View>
        )}
      </View>
      <View className={styles.info}>
        <Text className={styles.name}>{route.name}</Text>
        <View className={styles.metaRow}>
          <Text className={styles.meta}>
            {route.days}
            {route.difficulty ? ` · ${'★'.repeat(Math.min(route.difficulty, 5))}体能` : ''}
          </Text>
        </View>
        {showStats && <View className={styles.statLine}>{route.stats}</View>}
        <View className={styles.tagRow}>
          {route.tags.slice(0, 4).map(tag => (
            <Text
              key={tag}
              className={classnames(
                styles.tag,
                (tag === '落地签' || tag === '可代办签证') && styles.tagBlue
              )}
            >
              {tag}
            </Text>
          ))}
        </View>
        <View className={styles.bottomRow}>
          {route.childPrice ? (
            <View className={styles.priceWrap}>
              <Text className={styles.price}>¥{route.price}</Text>
              <Text className={styles.priceUnit}>/成人</Text>
              <Text className={styles.price}>¥{route.childPrice}</Text>
              <Text className={styles.priceUnit}>/儿童</Text>
            </View>
          ) : (
            <View className={styles.priceWrap}>
              <Text className={styles.price}>¥{route.price}</Text>
              <Text className={styles.priceUnit}> 起/人</Text>
            </View>
          )}
          <View className={styles.sessionCol}>
            {nearSessions.map(session => (
              <Text key={session.date} className={styles.sessionLine}>
                {session.date} {session.week}{' '}
                <Text
                  className={session.left > 10 ? styles.restMany : styles.restFew}
                >
                  {formatSessionRest(session.left)}
                </Text>
              </Text>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
};

export default RouteCard;
