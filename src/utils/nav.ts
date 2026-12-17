import Taro from '@tarojs/taro';
import { useCatalogStore } from '@/store/useCatalogStore';

/**
 * 统一详情入口：按路线自身的 detailMode 决定打开方式（运营在管理后台单条勾选）。
 * - 原生详情（默认）：可支付、收藏、选团期
 * - web：/r/{id} 网页详情，报名时回到小程序下单页完成真实支付
 */
export const openRouteDetail = (routeId: number) => {
  const route = useCatalogStore.getState().routes.find(item => item.id === routeId);
  if (route?.detailMode === 'web') {
    const url = `https://ld.fronted.love/r/${routeId}`;
    Taro.navigateTo({
      url: `/pages/webview/index?routeId=${routeId}&url=${encodeURIComponent(url)}`
    });
    return;
  }
  Taro.navigateTo({ url: `/pages/detail/index?id=${routeId}` });
};
