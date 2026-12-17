import React from 'react';
import { useState } from 'react';
import { View, Text, Button, Image, Input } from '@tarojs/components';
import Taro from '@tarojs/taro';
import OrderCard from '@/components/OrderCard';
import { isCouponAvailable, useAppStore } from '@/store/useAppStore';
import { uploadMedia } from '@/services/api';
import { maskPhone } from '@/utils/format';
import { openRouteDetail } from '@/utils/nav';
import styles from './index.module.scss';

const MinePage: React.FC = () => {
  const user = useAppStore(state => state.user);
  const orders = useAppStore(state => state.orders);
  const favorites = useAppStore(state => state.favorites);
  const contacts = useAppStore(state => state.contacts);
  const login = useAppStore(state => state.login);
  const logout = useAppStore(state => state.logout);
  const updateProfile = useAppStore(state => state.updateProfile);
  const now = Date.now();

  const [profileVisible, setProfileVisible] = useState(false);
  const [draftNickname, setDraftNickname] = useState('');
  const [draftAvatar, setDraftAvatar] = useState('');
  const [saving, setSaving] = useState(false);

  const couponCount = isCouponAvailable(orders) ? 1 : 0;
  const travelerCount = contacts.length;
  const recentOrders = orders.slice(0, 3);

  const toast = (title: string) => Taro.showToast({ title, icon: 'none' });

  const handleLogin = async () => {
    if (user.loggedIn) return;
    const res = await Taro.showModal({
      title: '微信登录',
      content: '登录后同步订单与收藏，头像昵称可在登录后设置',
      confirmText: '登录',
      cancelText: '暂不'
    });
    if (!res.confirm) return;
    try {
      await login();
      Taro.showToast({ title: '登录成功', icon: 'success' });
      const current = useAppStore.getState().user;
      if (!current.avatar || current.nickname === '微信用户') {
        setDraftNickname('');
        setDraftAvatar(current.avatar || '');
        setProfileVisible(true);
      }
    } catch (error) {
      Taro.showToast({ title: (error as Error).message, icon: 'none' });
    }
  };

  const openProfile = () => {
    if (!user.loggedIn) {
      handleLogin();
      return;
    }
    setDraftNickname(user.nickname === '微信用户' ? '' : user.nickname);
    setDraftAvatar(user.avatar || '');
    setProfileVisible(true);
  };

  const handleChooseAvatar = async (event: any) => {
    const filePath = event?.detail?.avatarUrl as string;
    if (!filePath) return;
    Taro.showLoading({ title: '上传中' });
    try {
      const url = await uploadMedia(filePath);
      setDraftAvatar(url);
    } catch (error) {
      Taro.showToast({ title: (error as Error).message, icon: 'none' });
    } finally {
      Taro.hideLoading();
    }
  };

  const handleSaveProfile = async () => {
    const nickname = draftNickname.trim();
    if (!nickname) {
      Taro.showToast({ title: '请填写昵称', icon: 'none' });
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ nickname, avatar: draftAvatar || undefined });
      setProfileVisible(false);
      Taro.showToast({ title: '已保存', icon: 'success' });
    } catch (error) {
      Taro.showToast({ title: (error as Error).message, icon: 'none' });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    const res = await Taro.showModal({
      title: '退出登录',
      content: '退出后需重新登录才能查看订单和收藏',
      confirmText: '退出',
      confirmColor: '#F53F3F',
      cancelText: '取消'
    });
    if (!res.confirm) return;
    logout();
    Taro.showToast({ title: '已退出登录', icon: 'none' });
  };

  const gridItems = [
    {
      key: 'orders',
      icon: '🧾',
      label: '全部订单',
      count: orders.length,
      onClick: () => Taro.navigateTo({ url: '/pages/orders/index' })
    },
    {
      key: 'coupon',
      icon: '🎟',
      label: '优惠券',
      count: couponCount,
      onClick: () =>
        toast(couponCount > 0 ? '新人券 -¥30，下单自动可用' : '暂无可用优惠券')
    },
    {
      key: 'favorites',
      icon: '♥',
      label: '收藏',
      count: favorites.length,
      onClick: () => Taro.navigateTo({ url: '/pages/favorites/index' })
    },
    {
      key: 'travelers',
      icon: '👥',
      label: '常用出行人',
      count: travelerCount,
      onClick: () => Taro.navigateTo({ url: '/pages/travelers/index' })
    }
  ];

  const entries = [
    {
      key: 'contract',
      icon: '📄',
      label: '电子合同与发票',
      onClick: () => Taro.navigateTo({ url: '/pages/contracts/index' })
    },
    {
      key: 'privacy',
      icon: '🔒',
      label: '隐私政策',
      onClick: () => Taro.navigateTo({ url: '/pages/privacy/index' })
    },
    {
      key: 'service',
      icon: '💬',
      label: '客服与帮助',
      onClick: () =>
        Taro.showModal({
          title: '联系客服',
          content: '请在微信小程序内点击「客服与帮助」联系在线客服',
          showCancel: false,
          confirmText: '知道了'
        })
    },
    {
      key: 'share',
      icon: '🔗',
      label: '分享给好友',
      onClick: () => toast('点击右上角「···」分享给好友')
    }
  ];

  return (
    <View className={styles.page}>
      <View className={styles.head} onClick={openProfile}>
        <View className={styles.avatar}>
          {user.loggedIn && user.avatar ? (
            <Image className={styles.avatarImg} src={user.avatar} mode="aspectFill" />
          ) : (
            user.loggedIn ? '😊' : '👤'
          )}
        </View>
        <View className={styles.headInfo}>
          <Text className={styles.nickname}>
            {user.loggedIn ? user.nickname : '微信用户'}
          </Text>
          <Text className={styles.headSub}>
            {user.loggedIn
              ? `微信登录${
                  user.phone ? ` · ${maskPhone(user.phone)}` : ' · 点击设置头像昵称'
                }`
              : '点击登录，同步订单与收藏'}
          </Text>
        </View>
        {!user.loggedIn && <View className={styles.loginBtn}>一键登录</View>}
      </View>

      <View className={styles.grid}>
        {gridItems.map(item => (
          <View key={item.key} className={styles.gridItem} onClick={item.onClick}>
            <View className={styles.gridIconWrap}>
              <Text className={styles.gridIcon}>{item.icon}</Text>
              {item.count > 0 && <Text className={styles.gridCount}>{item.count}</Text>}
            </View>
            <Text className={styles.gridLabel}>{item.label}</Text>
          </View>
        ))}
      </View>

      <View className={styles.sectionHead}>
        <Text className={styles.sectionTitle}>我的订单</Text>
        <Text
          className={styles.sectionMore}
          onClick={() => Taro.navigateTo({ url: '/pages/orders/index' })}
        >
          查看全部 ›
        </Text>
      </View>

      <View className={styles.recentList}>
        {recentOrders.length > 0 ? (
          recentOrders.map(order => (
            <OrderCard
              key={order.id}
              order={order}
              now={now}
              compact
              onClick={item =>
                openRouteDetail(item.routeId)
              }
            />
          ))
        ) : (
          <View className={styles.recentEmpty}>
            <Text className={styles.recentEmptyText}>还没有订单，去挑一条路线吧</Text>
            <View
              className={styles.recentEmptyBtn}
              onClick={() => Taro.switchTab({ url: '/pages/board/index' })}
            >
              去逛逛
            </View>
          </View>
        )}
      </View>

      <View className={styles.entries}>
        {entries.map(entry =>
          entry.key === 'service' && process.env.TARO_ENV === 'weapp' ? (
            <Button key={entry.key} className={styles.entryContact} openType="contact">
              <Text className={styles.entryIcon}>{entry.icon}</Text>
              <Text className={styles.entryLabel}>{entry.label}</Text>
              <Text className={styles.entryArrow}>›</Text>
            </Button>
          ) : (
            <View key={entry.key} className={styles.entry} onClick={entry.onClick}>
              <Text className={styles.entryIcon}>{entry.icon}</Text>
              <Text className={styles.entryLabel}>{entry.label}</Text>
              <Text className={styles.entryArrow}>›</Text>
            </View>
          )
        )}
      </View>

      <Text className={styles.footer}>上海亮点国际旅行社 · 让周末值得期待</Text>
      {user.loggedIn && (
        <Text className={styles.logout} onClick={handleLogout}>
          退出登录
        </Text>
      )}

      {profileVisible && (
        <View className={styles.mask} onClick={() => setProfileVisible(false)}>
          <View className={styles.sheet} onClick={event => event.stopPropagation()}>
            <Text className={styles.sheetTitle}>个人资料</Text>
            <Text className={styles.sheetTip}>头像和昵称由微信提供，点选后确认即可</Text>
            <Button
              className={styles.avatarPicker}
              openType="chooseAvatar"
              onChooseAvatar={handleChooseAvatar}
            >
              {draftAvatar ? (
                <Image className={styles.sheetAvatar} src={draftAvatar} mode="aspectFill" />
              ) : (
                <Text className={styles.avatarPlaceholder}>选择头像</Text>
              )}
            </Button>
            <Input
              className={styles.nicknameInput}
              type="nickname"
              value={draftNickname}
              maxlength={20}
              placeholder="请输入昵称"
              onInput={event => setDraftNickname(event.detail.value)}
            />
            <View className={styles.sheetActions}>
              <View className={styles.cancelBtn} onClick={() => setProfileVisible(false)}>
                取消
              </View>
              <View className={styles.saveBtn} onClick={handleSaveProfile}>
                {saving ? '保存中…' : '保存'}
              </View>
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

export default MinePage;
