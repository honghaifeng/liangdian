import { useEffect } from 'react';
import { useDidShow, useDidHide } from '@tarojs/taro';
// 全局样式
import './app.scss';
import { useAppStore } from './store/useAppStore';
import { useCatalogStore } from './store/useCatalogStore';

function App(props) {
  // 可以使用所有的 React Hooks
  useEffect(() => {});

  // 对应 onShow
  useDidShow(() => {
    const state = useAppStore.getState();
    state.expireOrders();
    if (!state.bootstrapped) {
      state.bootstrap();
    } else {
      state.refreshOrders();
    }
    useCatalogStore.getState().load();
  });

  // 对应 onHide
  useDidHide(() => {});

  return props.children;
}

export default App;
