import React from 'react';
import { View, Text } from '@tarojs/components';
import classnames from 'classnames';
import type { Order } from '@/types';
import { ORDER_STATUS_TEXT, formatCountdown } from '@/utils/format';
import styles from './index.module.scss';

interface OrderCardProps {
  order: Order;
  now: number;
  compact?: boolean;
  onPay?: (order: Order) => void;
  onCancel?: (order: Order) => void;
  onRefund?: (order: Order) => void;
  onClick?: (order: Order) => void;
}

const STATUS_CLASS: Record<Order['status'], string> = {
  pending: 'statusPending',
  paid: 'statusPaid',
  completed: 'statusDone',
  cancelled: 'statusClosed',
  refunded: 'statusRefund'
};

const OrderCard: React.FC<OrderCardProps> = ({
  order,
  now,
  compact = false,
  onPay,
  onCancel,
  onRefund,
  onClick
}) => {
  const paxText = `${order.adults}成人${order.children > 0 ? ` ${order.children}儿童` : ''}`;
  const statusClass = styles[STATUS_CLASS[order.status]];

  return (
    <View
      className={classnames(styles.card, compact && styles.cardCompact)}
      onClick={() => onClick && onClick(order)}
    >
      <View className={styles.header}>
        <Text className={styles.name}>{order.routeName}</Text>
        <Text className={classnames(styles.status, statusClass)}>
          {ORDER_STATUS_TEXT[order.status]}
        </Text>
      </View>
      <Text className={styles.meta}>
        {order.sessionDate} {order.sessionWeek} 出发 · {paxText}
      </Text>
      {!compact && <Text className={styles.orderNo}>订单号 {order.id}</Text>}

      <View className={styles.footer}>
        <View className={styles.priceWrap}>
          <Text className={styles.priceLabel}>{order.status === 'pending' ? '待付' : '实付'}</Text>
          <Text className={styles.price}>¥{order.total}</Text>
        </View>
        {order.status === 'pending' && !compact && (
          <Text className={styles.countdown}>
            剩余
            <Text className={styles.countdownNum}>
              {formatCountdown(order.expireAt - now)}
            </Text>
          </Text>
        )}
        {order.status === 'pending' && compact && (
          <Text className={styles.countdown}>待支付</Text>
        )}
      </View>

      {!compact && order.status === 'pending' && (
        <View className={styles.actions}>
          <View
            className={styles.ghostBtn}
            onClick={event => {
              event.stopPropagation();
              if (onCancel) onCancel(order);
            }}
          >
            取消订单
          </View>
          <View
            className={styles.primaryBtn}
            onClick={event => {
              event.stopPropagation();
              if (onPay) onPay(order);
            }}
          >
            去支付
          </View>
        </View>
      )}

      {!compact && order.status === 'paid' && (
        <View className={styles.actions}>
          <Text className={styles.hint}>
            {order.noticeEnabled ? '已开启出团通知' : '未开启出团通知'}
          </Text>
          <View
            className={styles.ghostBtn}
            onClick={event => {
              event.stopPropagation();
              if (onRefund) onRefund(order);
            }}
          >
            申请退款
          </View>
        </View>
      )}

      {!compact && order.status === 'refunded' && (
        <Text className={styles.hint}>退款已原路退回，到账约 1-7 个工作日</Text>
      )}

      {!compact && order.status === 'completed' && (
        <Text className={styles.hint}>行程已完成，期待下次一起出发</Text>
      )}
    </View>
  );
};

export default OrderCard;
