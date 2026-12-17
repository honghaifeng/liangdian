import Taro from '@tarojs/taro';
import { useCatalogStore } from '@/store/useCatalogStore';

/**
 * 统一详情入口：优先按单条路线的 detailMode，其次按服务端全站配置 app_config.detailMode。
 * - native：小程序原生详情（可支付、收藏、选团期）
 * - web：/r/{id} 网页详情（版式统一，报名时回到小程序下单页完成真实支付）
 */
export const openRouteDetail = (routeId: number) => {
  const { config, routes } = useCatalogStore.getState();
  const routeMode = routes.find(item => item.id === routeId)?.detailMode;
  const mode = routeMode || config.detailMode;
  if (mode === 'web') {
    const url = `https://ld.fronted.love/r/${routeId}`;
    Taro.navigateTo({
      url: `/pages/webview/index?routeId=${routeId}&url=${encodeURIComponent(url)}`
    });
    return;
  }
  Taro.navigateTo({ url: `/pages/detail/index?id=${routeId}` });
};
