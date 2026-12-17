import React, { useEffect, useMemo, useState } from 'react';
import { View, Text } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import classnames from 'classnames';
import OrderCard from '@/components/OrderCard';
import { useAppStore } from '@/store/useAppStore';
import { payOrderFlow } from '@/services/payment';
import type { Order, OrderStatus } from '@/types';
import { openRouteDetail } from '@/utils/nav';
import styles from './index.module.scss';

interface TabItem {
  key: string;
  label: string;
  statuses: OrderStatus[];
}

const TABS: TabItem[] = [
  { key: 'all', label: '全部', statuses: [] },
  { key: 'pending', label: '待付款', statuses: ['pending'] },
  { key: 'paid', label: '待出行', statuses: ['paid'] },
  { key: 'completed', label: '已完成', statuses: ['completed'] },
  { key: 'refund', label: '退款售后', statuses: ['refunded'] }
];

const OrdersPage: React.FC = () => {
  const orders = useAppStore(state => state.orders);
  const cancelOrder = useAppStore(state => state.cancelOrder);
  const requestRefund = useAppStore(state => state.requestRefund);
  const [tab, setTab] = useState('all');
  const [now, setNow] = useState(Date.now());

  useDidShow(() => {
    useAppStore.getState().expireOrders();
    setNow(Date.now());
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
      useAppStore.getState().expireOrders();
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const list = useMemo(() => {
    if (tab === 'all') return orders;
    const target = TABS.find(item => item.key === tab);
    if (!target) return orders;
    return orders.filter(order => target.statuses.includes(order.status));
  }, [orders, tab]);

  const tabCount = (item: TabItem) => {
    if (item.key === 'all') return orders.length;
    return orders.filter(order => item.statuses.includes(order.status)).length;
  };

  const handlePay = async (order: Order) => {
    try {
      const paid = await payOrderFlow(order.id, order.total);
      if (!paid) {
        Taro.showToast({ title: '订单保留30分钟，可稍后继续支付', icon: 'none' });
        return;
      }
      setTab('paid');
      setNow(Date.now());
      Taro.showToast({ title: '支付成功', icon: 'success' });
    } catch (error) {
      Taro.showToast({ title: (error as Error).message, icon: 'none' });
    }
  };

  const handleCancel = async (order: Order) => {
    const res = await Taro.showModal({
      title: '取消订单',
      content: '取消后将释放名额，确认取消该订单？',
      confirmText: '确认取消',
      confirmColor: '#F53F3F',
      cancelText: '再想想'
    });
    if (!res.confirm) return;
    try {
      await cancelOrder(order.id);
      Taro.showToast({ title: '订单已取消', icon: 'none' });
    } catch (error) {
      Taro.showToast({ title: (error as Error).message, icon: 'none' });
    }
  };

  const handleRefund = async (order: Order) => {
    const res = await Taro.showModal({
      title: '申请退款',
      content: '按退改规则，退款将原路退回，约 1-7 个工作日到账。确认申请退款？',
      confirmText: '确认退款',
      cancelText: '暂不退款'
    });
    if (!res.confirm) return;
    try {
      await requestRefund(order.id);
      Taro.showToast({ title: '退款申请已受理', icon: 'none' });
    } catch (error) {
      Taro.showToast({ title: (error as Error).message, icon: 'none' });
    }
  };

  return (
    <View className={styles.page}>
      <View className={styles.tabs}>
        {TABS.map(item => (
          <View
            key={item.key}
            className={classnames(styles.tab, tab === item.key && styles.tabOn)}
            onClick={() => setTab(item.key)}
          >
            <Text>{item.label}</Text>
            {tabCount(item) > 0 && <Text className={styles.tabCount}>{tabCount(item)}</Text>}
          </View>
        ))}
      </View>

      <View className={styles.note}>
        <Text>待付款订单保留 30 分钟，超时自动关闭并释放名额</Text>
      </View>

      {list.length > 0 ? (
        <View className={styles.list}>
          {list.map(order => (
            <OrderCard
              key={order.id}
              order={order}
              now={now}
              onPay={handlePay}
              onCancel={handleCancel}
              onRefund={handleRefund}
              onClick={item =>
                openRouteDetail(item.routeId)
              }
            />
          ))}
        </View>
      ) : (
        <View className={styles.empty}>
          <Text className={styles.emptyIcon}>🧾</Text>
          <Text className={styles.emptyTitle}>暂无相关订单</Text>
          <Text className={styles.emptyDesc}>去挑一条路线，把周末过成小长假</Text>
          <View
            className={styles.emptyBtn}
            onClick={() => Taro.switchTab({ url: '/pages/board/index' })}
          >
            去逛逛
          </View>
        </View>
      )}
    </View>
  );
};

export default OrdersPage;
