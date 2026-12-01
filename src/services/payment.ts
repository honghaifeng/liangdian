import Taro from '@tarojs/taro';
import { confirmOrder, payOrder, prepayOrder } from './api';
import { useAppStore } from '@/store/useAppStore';

/**
 * 发起支付：小程序端走真实微信支付，H5 预览保留模拟支付。
 * 返回 false 表示用户主动取消，订单保持待付款。
 */
export async function payOrderFlow(orderId: string, total: number): Promise<boolean> {
  if (process.env.TARO_ENV === 'weapp') {
    const { payParams } = await prepayOrder(orderId);
    try {
      await Taro.requestPayment(payParams as any);
    } catch (error) {
      const errMsg = (error as { errMsg?: string })?.errMsg || '';
      if (errMsg.includes('cancel')) return false;
      throw new Error('支付失败，请重试');
    }
    await confirmOrder(orderId);
    await useAppStore.getState().bootstrap();
    return true;
  }

  const res = await Taro.showModal({
    title: '微信支付',
    content: `模拟支付 ¥${total}，演示环境不会产生真实扣款`,
    confirmText: '确认支付',
    cancelText: '稍后支付'
  });
  if (!res.confirm) return false;
  await payOrder(orderId);
  await useAppStore.getState().bootstrap();
  return true;
}
