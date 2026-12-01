import React, { useState } from 'react';
import { View, Text, Input, Button } from '@tarojs/components';
import Taro from '@tarojs/taro';
import classnames from 'classnames';
import { useAppStore } from '@/store/useAppStore';
import { maskIdCard, maskPhone } from '@/utils/format';
import type { TravelerProfile, TravelerType } from '@/types';
import styles from './index.module.scss';

interface ContactForm {
  name: string;
  phone: string;
  idCard: string;
  type: TravelerType;
}

const EMPTY_FORM: ContactForm = {
  name: '',
  phone: '',
  idCard: '',
  type: 'adult'
};

const TravelersPage: React.FC = () => {
  const contacts = useAppStore(state => state.contacts);
  const addContact = useAppStore(state => state.addContact);
  const updateContact = useAppStore(state => state.updateContact);
  const removeContact = useAppStore(state => state.removeContact);

  const [sheetVisible, setSheetVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ContactForm>(EMPTY_FORM);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setSheetVisible(true);
  };

  const openEdit = (contact: TravelerProfile) => {
    setEditingId(contact.id);
    setForm({
      name: contact.name,
      phone: contact.phone,
      idCard: contact.idCard,
      type: contact.type
    });
    setSheetVisible(true);
  };

  const handleSave = async () => {
    const name = form.name.trim();
    const phone = form.phone.trim();
    const idCard = form.idCard.trim().toUpperCase();

    if (!name) {
      Taro.showToast({ title: '请填写出行人姓名', icon: 'none' });
      return;
    }
    if (!/^1\d{10}$/.test(phone)) {
      Taro.showToast({ title: '请填写 11 位手机号', icon: 'none' });
      return;
    }
    if (!/^\d{17}[\dX]$/.test(idCard)) {
      Taro.showToast({ title: '请填写 18 位身份证号', icon: 'none' });
      return;
    }

    const payload = { name, phone, idCard, type: form.type };
    try {
      if (editingId) {
        await updateContact(editingId, payload);
        Taro.showToast({ title: '已更新', icon: 'success' });
      } else {
        await addContact(payload);
        Taro.showToast({ title: '已添加', icon: 'success' });
      }
      setSheetVisible(false);
    } catch (error) {
      Taro.showToast({ title: (error as Error).message, icon: 'none' });
    }
  };

  const handleRemove = async (contact: TravelerProfile) => {
    const res = await Taro.showModal({
      title: '删除出行人',
      content: `确定删除「${contact.name}」吗？删除后不影响历史订单。`,
      confirmText: '删除',
      confirmColor: '#F53F3F',
      cancelText: '取消'
    });
    if (!res.confirm) return;
    try {
      await removeContact(contact.id);
      Taro.showToast({ title: '已删除', icon: 'none' });
    } catch (error) {
      Taro.showToast({ title: (error as Error).message, icon: 'none' });
    }
  };

  return (
    <View className={styles.page}>
      <View className={styles.banner}>
        <Text className={styles.bannerTitle}>常用出行人</Text>
        <Text className={styles.bannerDesc}>
          共 {contacts.length} 位 · 下单时可一键带入，证件号仅用于购险与实名入园
        </Text>
      </View>

      {contacts.length > 0 ? (
        <View className={styles.list}>
          {contacts.map(contact => (
            <View
              key={contact.id}
              className={styles.card}
              onClick={() => openEdit(contact)}
            >
              <View
                className={classnames(
                  styles.avatar,
                  contact.type === 'child' && styles.avatarChild
                )}
              >
                {contact.type === 'child' ? '🧒' : '👤'}
              </View>
              <View className={styles.cardBody}>
                <View className={styles.nameRow}>
                  <Text className={styles.name}>{contact.name}</Text>
                  <Text
                    className={classnames(
                      styles.typeTag,
                      contact.type === 'child' && styles.typeTagChild
                    )}
                  >
                    {contact.type === 'child' ? '儿童' : '成人'}
                  </Text>
                </View>
                <Text className={styles.meta}>手机 {maskPhone(contact.phone)}</Text>
                <Text className={styles.meta}>证件 {maskIdCard(contact.idCard)}</Text>
              </View>
              <View className={styles.cardActions}>
                <Text className={styles.edit}>编辑</Text>
                <Text
                  className={styles.remove}
                  onClick={event => {
                    event.stopPropagation();
                    handleRemove(contact);
                  }}
                >
                  删除
                </Text>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View className={styles.empty}>
          <Text className={styles.emptyIcon}>👥</Text>
          <Text className={styles.emptyTitle}>还没有常用出行人</Text>
          <Text className={styles.emptyDesc}>添加后，下单填写出行人更快</Text>
        </View>
      )}

      <View className={styles.bottomBar}>
        <Button className={styles.addBtn} onClick={openCreate}>
          ＋ 新增出行人
        </Button>
      </View>

      <View
        className={classnames(styles.mask, sheetVisible && styles.maskShow)}
        onClick={() => setSheetVisible(false)}
      >
        <View
          className={classnames(styles.sheet, sheetVisible && styles.sheetShow)}
          onClick={event => event.stopPropagation()}
        >
          <View className={styles.grab} />
          <View className={styles.sheetHead}>
            <Text className={styles.sheetTitle}>
              {editingId ? '编辑出行人' : '新增出行人'}
            </Text>
            <Text className={styles.sheetClose} onClick={() => setSheetVisible(false)}>
              ✕
            </Text>
          </View>

          <View className={styles.segment}>
            {(['adult', 'child'] as TravelerType[]).map(type => (
              <View
                key={type}
                className={classnames(
                  styles.segmentItem,
                  form.type === type && styles.segmentItemOn
                )}
                onClick={() => setForm(prev => ({ ...prev, type }))}
              >
                {type === 'adult' ? '成人' : '儿童'}
              </View>
            ))}
          </View>

          <View className={styles.field}>
            <Text className={styles.fieldLabel}>姓名</Text>
            <Input
              className={styles.input}
              value={form.name}
              placeholder="请输入真实姓名"
              placeholderClass={styles.placeholder}
              maxlength={20}
              onInput={event => setForm(prev => ({ ...prev, name: event.detail.value }))}
            />
          </View>

          <View className={styles.field}>
            <Text className={styles.fieldLabel}>手机号</Text>
            <Input
              className={styles.input}
              type="number"
              maxlength={11}
              value={form.phone}
              placeholder="请输入 11 位手机号"
              placeholderClass={styles.placeholder}
              onInput={event => setForm(prev => ({ ...prev, phone: event.detail.value }))}
            />
          </View>

          <View className={styles.field}>
            <Text className={styles.fieldLabel}>身份证号</Text>
            <Input
              className={styles.input}
              maxlength={18}
              value={form.idCard}
              placeholder="用于购险与实名入园"
              placeholderClass={styles.placeholder}
              onInput={event => setForm(prev => ({ ...prev, idCard: event.detail.value }))}
            />
          </View>

          <Text className={styles.sheetTip}>证件信息仅保存在本机，不会对外展示</Text>

          <Button className={styles.saveBtn} onClick={handleSave}>
            保存
          </Button>
        </View>
      </View>
    </View>
  );
};

export default TravelersPage;
