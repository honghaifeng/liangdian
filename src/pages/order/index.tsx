import React, { useEffect, useState } from 'react';
import { View, Text, Image, Input, ScrollView } from '@tarojs/components';
import Taro, { useRouter } from '@tarojs/taro';
import classnames from 'classnames';
import { useRoutes } from '@/store/useCatalogStore';
import { formatSessionRest, maskPhone } from '@/utils/format';
import { isCouponAvailable, useAppStore } from '@/store/useAppStore';
import { payOrderFlow } from '@/services/payment';
import type { Traveler, TravelerProfile, UserInfo } from '@/types';
import styles from './index.module.scss';

const buildTravelers = (adults: number, children: number, user: UserInfo): Traveler[] => {
  const list: Traveler[] = [];
  for (let i = 0; i < adults; i += 1) {
    list.push({
      name: i === 0 && user.loggedIn ? user.nickname : '',
      phone: i === 0 && user.loggedIn ? user.phone : '',
      type: 'adult'
    });
  }
  for (let i = 0; i < children; i += 1) {
    list.push({ name: '', phone: '', type: 'child' });
  }
  return list;
};

const resizeTravelers = (
  prev: Traveler[],
  adults: number,
  children: number,
  user: UserInfo
): Traveler[] => {
  const prevAdults = prev.filter(item => item.type === 'adult');
  const prevChildren = prev.filter(item => item.type === 'child');
  const next: Traveler[] = [];
  for (let i = 0; i < adults; i += 1) {
    next.push(
      prevAdults[i] || {
        name: i === 0 && user.loggedIn && user.nickname !== '微信用户' ? user.nickname : '',
        phone: i === 0 && user.loggedIn ? user.phone : '',
        type: 'adult'
      }
    );
  }
  for (let i = 0; i < children; i += 1) {
    next.push(prevChildren[i] || { name: '', phone: '', type: 'child' });
  }
  return next;
};

const OrderPage: React.FC = () => {
  const router = useRouter();
  const routeId = Number(router.params.routeId || 0);
  const sessionIndex = Number(router.params.sessionIndex || 0);
  const route = useRoutes().find(item => item.id === routeId);
  const session = route?.sessions[sessionIndex];

  const user = useAppStore(state => state.user);
  const orders = useAppStore(state => state.orders);
  const contacts = useAppStore(state => state.contacts);
  const login = useAppStore(state => state.login);
  const createOrder = useAppStore(state => state.createOrder);

  const isKids = (route?.childPrice || 0) > 0;
  const maxSeats = session && session.left > 0 ? session.left : 0;
  const adultLimit = Math.max(1, Math.min(20, maxSeats));

  // 网页版详情选完团期/人数后跳转过来，带上 sessionIndex / adults / children
  const paramAdults = Number(router.params.adults || 0);
  const paramChildren = Number(router.params.children || 0);
  const initialAdults = paramAdults > 0
    ? Math.max(1, Math.min(adultLimit, paramAdults))
    : Math.max(1, Math.min(2, maxSeats || 1));
  const initialChildren = paramChildren > 0 ? Math.min(paramChildren, 4) : 0;

  const [adults, setAdults] = useState(initialAdults);
  const [children, setChildren] = useState(initialChildren);
  const [travelers, setTravelers] = useState<Traveler[]>(() =>
    buildTravelers(initialAdults, initialChildren, user)
  );
  const [couponChecked, setCouponChecked] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pickerIndex, setPickerIndex] = useState<number | null>(null);

  useEffect(() => {
    setTravelers(prev => resizeTravelers(prev, adults, children, useAppStore.getState().user));
  }, [adults, children]);

  useEffect(() => {
    if (!route) return;
    const state = useAppStore.getState();
    if (!state.user.loggedIn) {
      Taro.showModal({
        title: '微信授权登录',
        content: '亮点旅行申请获取你的微信头像与昵称，用于下单与订单通知',
        confirmText: '授权登录',
        cancelText: '暂不登录'
      }).then(res => {
        if (res.confirm) {
          login();
        }
      });
    }
    // 仅在进入页面时触发一次授权
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!user.loggedIn) return;
    setTravelers(prev => {
      if (prev.length === 0 || prev[0].name) return prev;
      const contact = contacts[0];
      const name =
        contact?.name || (user.nickname === '微信用户' ? '' : user.nickname);
      const phone = contact?.phone || user.phone;
      if (!name) return prev;
      const next = [...prev];
      next[0] = { ...next[0], name, phone };
      return next;
    });
  }, [user.loggedIn, user.nickname, user.phone, contacts]);

  if (!route || !session) {
    return (
      <View className={styles.missing}>
        <Text className={styles.missingIcon}>🗺</Text>
        <Text className={styles.missingText}>团期信息不存在，请重新选择</Text>
        <View
          className={styles.missingBtn}
          onClick={() => Taro.navigateBack({ delta: 1 })}
        >
          返回
        </View>
      </View>
    );
  }

  const couponAvailable = isCouponAvailable(orders);
  const couponAmount =
    couponAvailable && couponChecked && route.price * adults + (route.childPrice || 0) * children > 30
      ? 30
      : 0;
  const adultTotal = route.price * adults;
  const childTotal = (route.childPrice || 0) * children;
  const total = Math.max(0, adultTotal + childTotal - couponAmount);

  const showSeatLimit = () => {
    Taro.showToast({ title: `该团期仅剩 ${maxSeats} 位`, icon: 'none' });
  };

  const changeAdults = (delta: number) => {
    const next = adults + delta;
    if (next < 1) return;
    if (next > adultLimit || next + children > maxSeats) {
      showSeatLimit();
      return;
    }
    setAdults(next);
  };

  const changeChildren = (delta: number) => {
    const next = children + delta;
    if (next < 0) return;
    const maxChildren = Math.min(10, adults * 2, Math.max(0, maxSeats - adults));
    if (next > maxChildren) {
      showSeatLimit();
      return;
    }
    setChildren(next);
  };

  const updateTraveler = (index: number, key: 'name' | 'phone', value: string) => {
    setTravelers(prev =>
      prev.map((traveler, idx) => (idx === index ? { ...traveler, [key]: value } : traveler))
    );
  };

  const pickerTraveler = pickerIndex === null ? null : travelers[pickerIndex] || null;
  const pickerContacts = pickerTraveler
    ? contacts.filter(contact => contact.type === pickerTraveler.type)
    : [];
  const usedTravelerKeys = new Set(
    travelers
      .filter((_, index) => index !== pickerIndex)
      .filter(traveler => traveler.name && traveler.phone)
      .map(traveler => `${traveler.name}-${traveler.phone}`)
  );

  const pickContact = (contact: TravelerProfile) => {
    if (pickerIndex === null) return;
    const target = pickerIndex;
    setTravelers(prev =>
      prev.map((traveler, index) =>
        index === target ? { ...traveler, name: contact.name, phone: contact.phone } : traveler
      )
    );
    setPickerIndex(null);
    console.info('[Traveler] 从常用出行人带入', contact.id);
  };

  const ensureLogin = async () => {
    if (useAppStore.getState().user.loggedIn) return true;
    const res = await Taro.showModal({
      title: '微信授权登录',
      content: '亮点旅行申请获取你的微信头像与昵称，用于下单与订单通知',
      confirmText: '授权登录',
      cancelText: '暂不登录'
    });
    if (!res.confirm) return false;
    try {
      await login();
      return true;
    } catch (error) {
      Taro.showToast({ title: (error as Error).message, icon: 'none' });
      return false;
    }
  };

  const handleSubmit = async () => {
    if (submitting) return;
    if (maxSeats <= 0) {
      Taro.showToast({ title: '该团期已满', icon: 'none' });
      return;
    }
    if (adults + children > maxSeats) {
      showSeatLimit();
      return;
    }
    const invalid = travelers.some(
      traveler => !traveler.name.trim() || !/^1\d{10}$/.test(traveler.phone)
    );
    if (invalid) {
      Taro.showToast({ title: '请填写完整出行人姓名与 11 位手机号', icon: 'none' });
      return;
    }
    if (!(await ensureLogin())) {
      Taro.showToast({ title: '授权登录后才能下单', icon: 'none' });
      return;
    }

    setSubmitting(true);
    try {
      const order = await createOrder({
        routeId: route.id,
        sessionIndex,
        adults,
        children,
        travelers,
        coupon: couponAmount > 0
      });

      const paid = await payOrderFlow(order.id, order.total);
      if (paid) {
        Taro.redirectTo({ url: `/pages/pay-result/index?orderId=${order.id}` });
      } else {
        Taro.showToast({
          title: '订单保留30分钟，可在我的订单继续支付',
          icon: 'none'
        });
      }
    } catch (error) {
      Taro.showToast({ title: (error as Error).message, icon: 'none' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View className={styles.page}>
      <View className={styles.routeCard}>
        <Image className={styles.routeImage} src={route.image} mode="aspectFill" />
        <View className={styles.routeInfo}>
          <Text className={styles.routeName}>{route.name}</Text>
          <Text className={styles.routeSession}>
            {session.date} {session.week} 出发 · {route.days}
          </Text>
          <View className={styles.routeMeta}>
            <Text className={styles.routeLevel}>{route.level}</Text>
            <Text
              className={classnames(
                styles.routeRest,
                session.left > 10 && styles.routeRestMany
              )}
            >
              {formatSessionRest(session.left)}
            </Text>
          </View>
        </View>
      </View>

      <View className={styles.card}>
        <Text className={styles.cardTitle}>出行人数</Text>
        <View className={styles.counterRow}>
          <View className={styles.counterInfo}>
            <Text className={styles.counterLabel}>成人</Text>
            <Text className={styles.counterHint}>¥{route.price}/人</Text>
          </View>
          <View className={styles.stepper}>
            <View
              className={classnames(styles.stepBtn, adults <= 1 && styles.stepDisabled)}
              onClick={() => changeAdults(-1)}
            >
              −
            </View>
            <Text className={styles.stepNum}>{adults}</Text>
            <View
              className={classnames(styles.stepBtn, adults >= adultLimit && styles.stepDisabled)}
              onClick={() => changeAdults(1)}
            >
              ＋
            </View>
          </View>
        </View>

        {isKids && route.childPrice && (
          <View className={styles.counterRow}>
            <View className={styles.counterInfo}>
              <Text className={styles.counterLabel}>儿童</Text>
              <Text className={styles.counterHint}>
                ¥{route.childPrice}/人 · {route.ageRange}
              </Text>
            </View>
            <View className={styles.stepper}>
              <View
                className={classnames(styles.stepBtn, children <= 0 && styles.stepDisabled)}
                onClick={() => changeChildren(-1)}
              >
                −
              </View>
              <Text className={styles.stepNum}>{children}</Text>
              <View className={styles.stepBtn} onClick={() => changeChildren(1)}>
                ＋
              </View>
            </View>
          </View>
        )}

        <Text className={styles.counterTip}>
          余位 {formatSessionRest(session.left)} · 出行人数量需与人数一致
        </Text>
      </View>

      <View className={styles.card}>
        <View className={styles.cardHeader}>
          <Text className={styles.cardTitle}>出行人信息</Text>
          <Text className={styles.cardExtra}>{travelers.length} 位</Text>
        </View>
        {travelers.map((traveler, index) => (
          <View key={`${traveler.type}-${index}`} className={styles.traveler}>
            <View className={styles.travelerHead}>
              <Text className={styles.travelerIndex}>{index + 1}</Text>
              <Text className={styles.travelerType}>
                {traveler.type === 'adult' ? '成人' : '儿童'}
              </Text>
              <Text className={styles.pickLink} onClick={() => setPickerIndex(index)}>
                从常用出行人带入 ›
              </Text>
            </View>
            <View className={styles.inputRow}>
              <Text className={styles.inputLabel}>姓名</Text>
              <Input
                className={styles.input}
                value={traveler.name}
                placeholder="请输入真实姓名"
                placeholderClass={styles.placeholder}
                onInput={event => updateTraveler(index, 'name', event.detail.value)}
              />
            </View>
            <View className={styles.inputRow}>
              <Text className={styles.inputLabel}>手机</Text>
              <Input
                className={styles.input}
                type="number"
                maxlength={11}
                value={traveler.phone}
                placeholder="请输入11位手机号"
                placeholderClass={styles.placeholder}
                onInput={event => updateTraveler(index, 'phone', event.detail.value)}
              />
            </View>
          </View>
        ))}
      </View>

      <View className={styles.card}>
        <View className={styles.cardHeader}>
          <Text className={styles.cardTitle}>优惠券</Text>
          {couponAvailable ? (
            <Text className={styles.couponBadge}>新人券 -¥30</Text>
          ) : (
            <Text className={styles.cardExtra}>暂无可用</Text>
          )}
        </View>
        {couponAvailable ? (
          <View className={styles.couponRow} onClick={() => setCouponChecked(value => !value)}>
            <View className={classnames(styles.checkbox, couponChecked && styles.checkboxOn)}>
              {couponChecked ? '✓' : ''}
            </View>
            <Text className={styles.couponText}>新人首单立减 30 元</Text>
            <Text className={styles.couponValue}>-¥30</Text>
          </View>
        ) : (
          <Text className={styles.couponEmpty}>优惠券已使用，可在「我的」查看更多</Text>
        )}
      </View>

      <View className={styles.card}>
        <Text className={styles.cardTitle}>费用明细</Text>
        <View className={styles.feeRow}>
          <Text className={styles.feeLabel}>成人 ×{adults}</Text>
          <Text className={styles.feeValue}>¥{adultTotal}</Text>
        </View>
        {children > 0 && (
          <View className={styles.feeRow}>
            <Text className={styles.feeLabel}>儿童 ×{children}</Text>
            <Text className={styles.feeValue}>¥{childTotal}</Text>
          </View>
        )}
        {couponAmount > 0 && (
          <View className={styles.feeRow}>
            <Text className={styles.feeLabel}>新人优惠券</Text>
            <Text className={styles.feeDiscount}>-¥{couponAmount}</Text>
          </View>
        )}
        <View className={styles.totalRow}>
          <Text className={styles.totalLabel}>合计</Text>
          <Text className={styles.totalPrice}>¥{total}</Text>
        </View>
      </View>

      <View
        className={classnames(styles.pickerMask, pickerIndex !== null && styles.pickerMaskShow)}
        onClick={() => setPickerIndex(null)}
      >
        <View
          className={classnames(
            styles.pickerSheet,
            pickerIndex !== null && styles.pickerSheetShow
          )}
          onClick={event => event.stopPropagation()}
        >
          <View className={styles.grab} />
          <View className={styles.pickerHead}>
            <Text className={styles.pickerTitle}>选择出行人</Text>
            <Text className={styles.pickerClose} onClick={() => setPickerIndex(null)}>
              ✕
            </Text>
          </View>
          <Text className={styles.pickerSub}>
            {pickerIndex !== null ? `第 ${pickerIndex + 1} 位 · ` : ''}
            {pickerTraveler?.type === 'child' ? '儿童' : '成人'}常用出行人
          </Text>
          <ScrollView scrollY className={styles.pickerList}>
            {pickerContacts.length > 0 ? (
              pickerContacts.map(contact => {
                const used = usedTravelerKeys.has(`${contact.name}-${contact.phone}`);
                return (
                  <View
                    key={contact.id}
                    className={classnames(
                      styles.pickerItem,
                      used && styles.pickerItemUsed
                    )}
                    onClick={() => {
                      if (!used) pickContact(contact);
                    }}
                  >
                    <View className={styles.pickerAvatar}>
                      {contact.type === 'child' ? '🧒' : '👤'}
                    </View>
                    <View className={styles.pickerInfo}>
                      <Text className={styles.pickerName}>{contact.name}</Text>
                      <Text className={styles.pickerMeta}>{maskPhone(contact.phone)}</Text>
                    </View>
                    <Text className={styles.pickerState}>{used ? '已在名单' : '带入'}</Text>
                  </View>
                );
              })
            ) : (
              <View className={styles.pickerEmpty}>
                <Text className={styles.pickerEmptyText}>
                  还没有{pickerTraveler?.type === 'child' ? '儿童' : '成人'}常用出行人
                </Text>
                <View
                  className={styles.pickerAdd}
                  onClick={() => {
                    setPickerIndex(null);
                    Taro.navigateTo({ url: '/pages/travelers/index' });
                  }}
                >
                  去添加
                </View>
              </View>
            )}
          </ScrollView>
        </View>
      </View>

      <View className={styles.bottomBar}>
        <View className={styles.bottomPrice}>
          <Text className={styles.bottomLabel}>合计</Text>
          <Text className={styles.bottomValue}>¥{total}</Text>
        </View>
        <View
          className={classnames(styles.submitBtn, submitting && styles.submitDisabled)}
          onClick={handleSubmit}
        >
          {submitting ? '提交中…' : '提交订单'}
        </View>
      </View>
    </View>
  );
};

export default OrderPage;
