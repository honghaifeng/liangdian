import React, { useMemo } from 'react';
import { View, WebView } from '@tarojs/components';
import Taro, { useRouter } from '@tarojs/taro';
import styles from './index.module.scss';

/** 承载网页版路线详情（https://ld.fronted.love/r/{id}） */
const WebviewPage: React.FC = () => {
  const router = useRouter();
  const routeId = router.params.routeId || '';
  const url = useMemo(() => {
    const raw = router.params.url || '';
    if (!raw) return '';
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }, [router.params.url]);

  // 网页打不开（如业务域名未配置）时退回小程序原生详情，避免用户卡在空白页
  const fallback = () => {
    Taro.showModal({
      title: '网页版暂时打不开',
      content: '可以先用小程序原生页面浏览，内容一致',
      confirmText: '去原生页面',
      cancelText: '留在当前页'
    }).then(res => {
      if (res.confirm && routeId) {
        Taro.redirectTo({ url: `/pages/detail/index?id=${routeId}` });
      }
    });
  };

  if (!url) {
    return (
      <View className={styles.tip}>
        <View className={styles.tipTitle}>页面地址缺失</View>
        <View className={styles.tipText}>请返回重新打开路线</View>
      </View>
    );
  }

  return (
    <View className={styles.page}>
      <WebView src={url} onError={fallback} />
    </View>
  );
};

export default WebviewPage;
