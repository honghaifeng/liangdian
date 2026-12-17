import Taro from '@tarojs/taro';
import { useCatalogStore } from '@/store/useCatalogStore';

/**
 * 统一详情入口：根据服务端配置 detailMode 决定打开原生详情页还是网页详情页。
 * - native：小程序原生详情（可支付、收藏、选团期）
 * - web：/r/{id} 网页详情（版式统一，报名时跳回小程序下单页完成真实支付）
 */
export const openRouteDetail = (routeId: number) => {
  const mode = useCatalogStore.getState().config.detailMode;
  if (mode === 'web') {
    const url = `https://ld.fronted.love/r/${routeId}`;
    Taro.navigateTo({
      url: `/pages/webview/index?routeId=${routeId}&url=${encodeURIComponent(url)}`
    });
    return;
  }
  Taro.navigateTo({ url: `/pages/detail/index?id=${routeId}` });
};
