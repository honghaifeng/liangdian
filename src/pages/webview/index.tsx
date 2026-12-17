import React, { useMemo } from 'react';
import { View, WebView } from '@tarojs/components';
import Taro, { useRouter } from '@tarojs/taro';
import styles from './index.module.scss';

/** 承载网页版路线详情（https://ld.fronted.love/r/{id}） */
const WebviewPage: React.FC = () => {
  const router = useRouter();
  const url = useMemo(() => {
    const raw = router.params.url || '';
    if (!raw) return '';
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }, [router.params.url]);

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
      <WebView src={url} onError={() => Taro.showToast({ title: '页面加载失败', icon: 'none' })} />
    </View>
  );
};

export default WebviewPage;
