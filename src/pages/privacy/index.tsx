import React from 'react';
import { View, Text } from '@tarojs/components';
import { useAppConfig } from '@/store/useCatalogStore';
import styles from './index.module.scss';

const SECTIONS: { title: string; paras: string[] }[] = [
  {
    title: '一、引言',
    paras: [
      '上海亮点国际旅行社（以下简称“我们”）运营“亮点旅行”小程序。我们重视你的个人信息保护，本政策说明我们如何收集、使用、存储和保护你的信息。使用本小程序即表示你已阅读并同意本政策。'
    ]
  },
  {
    title: '二、我们收集的信息',
    paras: [
      '1. 微信登录标识（OpenID）：用于识别账号、同步订单与收藏。',
      '2. 昵称与头像：仅在你主动通过微信头像昵称组件确认后收集，用于个人中心展示。',
      '3. 手机号：你在下单时主动填写，用于订单联系与出团通知。',
      '4. 订单与出行信息：包括路线、团期、出行人姓名、出行人数、合同与发票信息，用于完成预订和服务。',
      '5. 设备与日志信息：为保障服务安全和排查故障，服务器会记录必要的访问日志。'
    ]
  },
  {
    title: '三、系统权限使用',
    paras: [
      '相册（保存图片）：仅在你点击“保存海报”时使用，不会读取你的相册内容。',
      '头像选择：仅在你主动点击“选择头像”时调用微信头像选择器。',
      '以上权限均需你主动操作才会触发，拒绝授权不影响浏览路线等基础功能。'
    ]
  },
  {
    title: '四、信息使用目的',
    paras: [
      '我们仅将上述信息用于：账号登录、路线浏览与收藏、下单与订单管理、合同签署与发票申请、出团通知与客服支持，以及保障服务安全。不会用于与本服务无关的用途。'
    ]
  },
  {
    title: '五、存储与保护',
    paras: [
      '你的信息存储于中华人民共和国境内的阿里云服务器与对象存储中，传输过程使用 HTTPS 加密。我们通过访问权限控制、密钥隔离等措施保护数据安全，仅在实现本政策目的所需的期限内保留，超出期限后删除或匿名化处理。'
    ]
  },
  {
    title: '六、共享与第三方',
    paras: [
      '为提供服务，我们会使用微信（登录能力）和阿里云（服务器与对象存储）作为第三方服务。除法律法规要求或你另行授权外，我们不会向其他第三方提供、出售或公开你的个人信息。'
    ]
  },
  {
    title: '七、你的权利',
    paras: [
      '你可以在“我的”页面查看和修改昵称、头像；可以通过客服入口查询、更正、删除个人信息或申请注销账号。注销后，我们将删除或匿名化你的个人信息，法律法规另有规定的除外。'
    ]
  },
  {
    title: '八、未成年人保护',
    paras: [
      '未满 14 周岁的未成年人应在监护人同意和指导下使用本小程序。如我们发现在未事先获得监护人同意的情况下收集了未成年人信息，将尽快删除。'
    ]
  },
  {
    title: '九、政策更新与联系我们',
    paras: [
      '本政策更新后会在小程序内公示，重大变更会以显著方式提示。',
      '运营主体：上海亮点国际旅行社',
      '更新日期：2026 年 12 月 1 日'
    ]
  }
];

const PrivacyPage: React.FC = () => {
  const config = useAppConfig();
  const hotline = `客服热线：${config.servicePhone}（服务时间 ${config.servicePhoneTime}）`;

  return (
    <View className={styles.page}>
      <View className={styles.header}>
        <Text className={styles.title}>隐私政策</Text>
        <Text className={styles.subtitle}>我们如何收集、使用和保护你的个人信息</Text>
      </View>
      <View className={styles.card}>
        {SECTIONS.map(section => (
          <View className={styles.section} key={section.title}>
            <Text className={styles.sectionTitle}>{section.title}</Text>
            {(section.title.includes('联系我们')
              ? [...section.paras.slice(0, 2), hotline, ...section.paras.slice(2)]
              : section.paras
            ).map(para => (
              <Text className={styles.para} key={para}>
                {para}
              </Text>
            ))}
          </View>
        ))}
      </View>
      <Text className={styles.footer}>上海亮点国际旅行社 · 让周末值得期待</Text>
    </View>
  );
};

export default PrivacyPage;
