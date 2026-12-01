import React, { useState } from 'react';
import { View, Text, Input } from '@tarojs/components';
import Taro from '@tarojs/taro';
import classnames from 'classnames';
import { useAppStore } from '@/store/useAppStore';
import { ORDER_STATUS_TEXT } from '@/utils/format';
import type { InvoiceInfo, Order } from '@/types';
import styles from './index.module.scss';

interface InvoiceForm {
  titleType: 'personal' | 'company';
  title: string;
  taxNo: string;
}

const EMPTY_FORM: InvoiceForm = { titleType: 'personal', title: '', taxNo: '' };

const ContractsPage: React.FC = () => {
  const orders = useAppStore(state => state.orders);
  const invoices = useAppStore(state => state.invoices);
  const contractSigned = useAppStore(state => state.contractSigned);
  const signContract = useAppStore(state => state.signContract);
  const applyInvoice = useAppStore(state => state.applyInvoice);

  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [form, setForm] = useState<InvoiceForm>(EMPTY_FORM);

  const eligibleOrders = orders.filter(
    order => order.status === 'paid' || order.status === 'completed'
  );
  const unsignedCount = eligibleOrders.filter(
    order => !contractSigned.includes(order.id)
  ).length;
  const invoiceableCount = eligibleOrders.filter(
    order => !invoices.some(invoice => invoice.orderId === order.id)
  ).length;

  const openContract = (order: Order) => {
    const signed = contractSigned.includes(order.id);
    Taro.showModal({
      title: signed ? '电子合同（已签署）' : '电子合同签署',
      content: `订单号：${order.id}\n路线：${order.routeName}\n团期：${order.sessionDate} ${order.sessionWeek}\n人数：${order.adults + order.children} 人\n金额：¥${order.total}\n签约方：上海亮点国际旅行社\n\n${signed ? '合同已签署，可在出团前下载。' : '签署即代表已阅读并同意《旅行服务合同》全部条款。'}`,
      confirmText: signed ? '知道了' : '确认签署',
      cancelText: '取消',
      showCancel: !signed
    }).then(async res => {
      if (!signed && res.confirm) {
        try {
          await signContract(order.id);
          Taro.showToast({ title: '合同签署成功', icon: 'success' });
        } catch (error) {
          Taro.showToast({ title: (error as Error).message, icon: 'none' });
        }
      }
    });
  };

  const openInvoiceForm = (order: Order) => {
    const invoice = invoices.find(item => item.orderId === order.id);
    if (invoice) {
      const statusText: Record<InvoiceInfo['status'], string> = {
        processing: '开票中',
        done: '已开票'
      };
      Taro.showModal({
        title: '发票信息',
        content: `发票类型：${invoice.titleType === 'personal' ? '个人' : '企业'}\n抬头：${invoice.title}${invoice.taxNo ? `\n税号：${invoice.taxNo}` : ''}\n金额：¥${invoice.amount}\n状态：${statusText[invoice.status]}\n\n电子发票将发送至你的微信卡包。`,
        showCancel: false,
        confirmText: '知道了'
      });
      return;
    }
    setForm({ ...EMPTY_FORM, title: '' });
    setInvoiceOrder(order);
  };

  const submitInvoice = async () => {
    if (!invoiceOrder) return;
    const title = form.title.trim();
    const taxNo = form.taxNo.trim();
    if (!title) {
      Taro.showToast({ title: '请填写发票抬头', icon: 'none' });
      return;
    }
    if (form.titleType === 'company' && !/^[A-Z0-9]{15,20}$/i.test(taxNo)) {
      Taro.showToast({ title: '请填写 15-20 位企业税号', icon: 'none' });
      return;
    }
    try {
      await applyInvoice({
        orderId: invoiceOrder.id,
        titleType: form.titleType,
        title,
        taxNo: form.titleType === 'company' ? taxNo.toUpperCase() : undefined
      });
      setInvoiceOrder(null);
      Taro.showToast({ title: '开票申请已提交', icon: 'success' });
    } catch (error) {
      Taro.showToast({ title: (error as Error).message, icon: 'none' });
    }
  };

  return (
    <View className={styles.page}>
      <View className={styles.banner}>
        <Text className={styles.bannerTitle}>电子合同与发票</Text>
        <Text className={styles.bannerDesc}>
          待签署 {unsignedCount} 份 · 可开票 {invoiceableCount} 单
        </Text>
      </View>

      {eligibleOrders.length > 0 ? (
        <View className={styles.list}>
          {eligibleOrders.map(order => {
            const signed = contractSigned.includes(order.id);
            const invoice = invoices.find(item => item.orderId === order.id);
            return (
              <View key={order.id} className={styles.card}>
                <View className={styles.cardHead}>
                  <Text className={styles.routeName}>{order.routeName}</Text>
                  <Text
                    className={classnames(
                      styles.statusTag,
                      order.status === 'completed' && styles.statusTagDone
                    )}
                  >
                    {ORDER_STATUS_TEXT[order.status]}
                  </Text>
                </View>
                <Text className={styles.meta}>
                  {order.sessionDate} {order.sessionWeek} · {order.adults + order.children} 人 ·
                  ¥{order.total}
                </Text>
                <Text className={styles.orderNo}>订单号 {order.id}</Text>

                <View className={styles.row}>
                  <View className={styles.rowInfo}>
                    <Text className={styles.rowLabel}>电子合同</Text>
                    <Text
                      className={classnames(
                        styles.rowState,
                        signed && styles.rowStateDone
                      )}
                    >
                      {signed ? '已签署' : '待签署'}
                    </Text>
                  </View>
                  <View className={styles.rowBtn} onClick={() => openContract(order)}>
                    {signed ? '查看' : '去签署'}
                  </View>
                </View>

                <View className={styles.row}>
                  <View className={styles.rowInfo}>
                    <Text className={styles.rowLabel}>发票</Text>
                    <Text
                      className={classnames(
                        styles.rowState,
                        invoice && styles.rowStateDone
                      )}
                    >
                      {invoice
                        ? invoice.status === 'done'
                          ? '已开票'
                          : '开票中'
                        : '未申请'}
                    </Text>
                  </View>
                  <View
                    className={classnames(
                      styles.rowBtn,
                      !invoice && styles.rowBtnPrimary
                    )}
                    onClick={() => openInvoiceForm(order)}
                  >
                    {invoice ? '查看' : '申请开票'}
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <View className={styles.empty}>
          <Text className={styles.emptyIcon}>📄</Text>
          <Text className={styles.emptyTitle}>暂无可签署的订单</Text>
          <Text className={styles.emptyDesc}>支付成功后，可在这里签署电子合同与申请发票</Text>
        </View>
      )}

      <View
        className={classnames(styles.mask, !!invoiceOrder && styles.maskShow)}
        onClick={() => setInvoiceOrder(null)}
      >
        <View
          className={classnames(styles.sheet, !!invoiceOrder && styles.sheetShow)}
          onClick={event => event.stopPropagation()}
        >
          <View className={styles.grab} />
          <View className={styles.sheetHead}>
            <Text className={styles.sheetTitle}>申请电子发票</Text>
            <Text className={styles.sheetClose} onClick={() => setInvoiceOrder(null)}>
              ✕
            </Text>
          </View>

          {invoiceOrder && (
            <Text className={styles.sheetOrder}>
              {invoiceOrder.routeName} · ¥{invoiceOrder.total}
            </Text>
          )}

          <View className={styles.segment}>
            {(['personal', 'company'] as const).map(type => (
              <View
                key={type}
                className={classnames(
                  styles.segmentItem,
                  form.titleType === type && styles.segmentItemOn
                )}
                onClick={() => setForm(prev => ({ ...prev, titleType: type }))}
              >
                {type === 'personal' ? '个人抬头' : '企业抬头'}
              </View>
            ))}
          </View>

          <View className={styles.field}>
            <Text className={styles.fieldLabel}>发票抬头</Text>
            <Input
              className={styles.input}
              value={form.title}
              maxlength={40}
              placeholder={
                form.titleType === 'personal' ? '请输入姓名' : '请输入企业全称'
              }
              placeholderClass={styles.placeholder}
              onInput={event => setForm(prev => ({ ...prev, title: event.detail.value }))}
            />
          </View>

          {form.titleType === 'company' && (
            <View className={styles.field}>
              <Text className={styles.fieldLabel}>企业税号</Text>
              <Input
                className={styles.input}
                value={form.taxNo}
                maxlength={20}
                placeholder="请输入 15-20 位纳税人识别号"
                placeholderClass={styles.placeholder}
                onInput={event =>
                  setForm(prev => ({ ...prev, taxNo: event.detail.value }))
                }
              />
            </View>
          )}

          <Text className={styles.sheetTip}>
            电子发票将在行程结束后开具，并发送至微信卡包
          </Text>

          <View className={styles.submitBtn} onClick={submitInvoice}>
            提交申请
          </View>
        </View>
      </View>
    </View>
  );
};

export default ContractsPage;
