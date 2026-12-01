import React from 'react';
import { View, Text } from '@tarojs/components';
import Taro, { useRouter } from '@tarojs/taro';
import classnames from 'classnames';
import { useAppStore } from '@/store/useAppStore';
import styles from './index.module.scss';

const PayResultPage: React.FC = () => {
  const router = useRouter();
  const orderId = router.params.orderId || '';
  const order = useAppStore(state => state.orders.find(item => item.id === orderId));
  const enableNotice = useAppStore(state => state.enableNotice);

  if (!order) {
    return (
      <View className={styles.missing}>
        <Text className={styles.missingIcon}>🧾</Text>
        <Text className={styles.missingText}>订单不存在</Text>
        <View
          className={styles.missingBtn}
          onClick={() => Taro.redirectTo({ url: '/pages/orders/index' })}
        >
          查看我的订单
        </View>
      </View>
    );
  }

  const isPaid = order.status === 'paid' || order.status === 'completed';

  const handleNotice = () => {
    if (order.noticeEnabled) {
      Taro.showToast({ title: '已开启出团通知', icon: 'none' });
      return;
    }
    Taro.showModal({
      title: '订阅消息',
      content: '允许亮点旅行发送开团提醒、尾款提醒与出团通知？',
      confirmText: '允许',
      cancelText: '暂不'
    }).then(async res => {
      if (!res.confirm) return;
      try {
        await enableNotice(order.id);
        Taro.showToast({ title: '出团通知已开启', icon: 'none' });
      } catch (error) {
        Taro.showToast({ title: (error as Error).message, icon: 'none' });
      }
    });
  };

  return (
    <View className={styles.page}>
      <View className={classnames(styles.iconWrap, !isPaid && styles.iconWrapPending)}>
        <Text className={styles.icon}>{isPaid ? '✓' : '!'}</Text>
      </View>
      <Text className={styles.title}>{isPaid ? '支付成功' : '订单待支付'}</Text>
      <Text className={styles.amount}>¥{order.total}</Text>
      <Text className={styles.orderNo}>订单号 {order.id}</Text>

      <View className={styles.card}>
        <View className={styles.row}>
          <Text className={styles.rowLabel}>路线</Text>
          <Text className={styles.rowValue}>{order.routeName}</Text>
        </View>
        <View className={styles.row}>
          <Text className={styles.rowLabel}>团期</Text>
          <Text className={styles.rowValue}>
            {order.sessionDate} {order.sessionWeek} 出发
          </Text>
        </View>
        <View className={styles.row}>
          <Text className={styles.rowLabel}>出行</Text>
          <Text className={styles.rowValue}>
            {order.adults} 成人{order.children > 0 ? ` · ${order.children} 儿童` : ''}
          </Text>
        </View>
        <View className={styles.row}>
          <Text className={styles.rowLabel}>名额</Text>
          <Text className={styles.rowValue}>
            {isPaid ? '已锁定，等待出发' : '未锁定，请尽快支付'}
          </Text>
        </View>
      </View>

      <View
        className={classnames(styles.noticeBtn, order.noticeEnabled && styles.noticeBtnOn)}
        onClick={handleNotice}
      >
        {order.noticeEnabled ? '✅ 已开启出团通知' : '🔔 开启出团通知'}
      </View>

      <View
        className={styles.primaryBtn}
        onClick={() => Taro.redirectTo({ url: '/pages/orders/index' })}
      >
        查看订单
      </View>
      <View
        className={styles.ghostBtn}
        onClick={() => Taro.switchTab({ url: '/pages/home/index' })}
      >
        返回首页
      </View>

      {process.env.TARO_ENV !== 'weapp' && (
        <Text className={styles.tip}>当前预览环境为模拟支付，不会产生真实扣款</Text>
      )}
    </View>
  );
};

export default PayResultPage;
