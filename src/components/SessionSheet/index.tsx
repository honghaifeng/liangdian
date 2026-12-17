import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Button } from '@tarojs/components';
import classnames from 'classnames';
import type { RouteSession } from '@/types';
import { formatSessionRest, isSessionExpired } from '@/utils/format';
import styles from './index.module.scss';

interface SessionSheetProps {
  visible: boolean;
  sessions: RouteSession[];
  price: number;
  /** 打开时预选的团期下标（详情页点日期卡进入时用） */
  initialIndex?: number;
  onClose: () => void;
  onConfirm: (index: number) => void;
}

const SessionSheet: React.FC<SessionSheetProps> = ({
  visible,
  sessions,
  price,
  initialIndex = -1,
  onClose,
  onConfirm
}) => {
  const [selected, setSelected] = useState(-1);

  useEffect(() => {
    if (visible) setSelected(initialIndex);
  }, [visible, initialIndex]);

  const handleNext = () => {
    if (selected < 0) return;
    onConfirm(selected);
  };

  return (
    <View
      className={classnames(styles.mask, visible && styles.maskShow)}
      onClick={onClose}
    >
      <View
        className={classnames(styles.sheet, visible && styles.sheetShow)}
        onClick={event => event.stopPropagation()}
      >
        <View className={styles.grab} />
        <View className={styles.header}>
          <Text className={styles.title}>选择团期</Text>
          <Text className={styles.close} onClick={onClose}>
            ✕
          </Text>
        </View>
        <ScrollView scrollY className={styles.list}>
          {sessions.map((session, index) => {
            const expired = isSessionExpired(session.date);
            const disabled = session.left <= 0 || expired;
            return (
              <View
                key={session.date}
                className={classnames(
                  styles.item,
                  selected === index && styles.itemOn,
                  disabled && styles.itemDisabled
                )}
                onClick={() => {
                  if (disabled) return;
                  setSelected(index);
                }}
              >
                <View className={styles.dateCol}>
                  <Text className={styles.date}>{session.date}</Text>
                  <Text className={styles.week}>{session.week}</Text>
                </View>
                <View className={styles.mid}>
                  {session.note ? <Text className={styles.flag}>🌙 {session.note}</Text> : null}
                </View>
                <View className={styles.right}>
                  {expired ? (
                    <Text className={styles.rest}>已过期</Text>
                  ) : (
                    <>
                      <Text
                        className={classnames(
                          styles.rest,
                          session.left > 10 ? styles.restMany : styles.restFew
                        )}
                      >
                        {formatSessionRest(session.left)}
                      </Text>
                      <Text className={styles.price}>¥{price}</Text>
                    </>
                  )}
                </View>
              </View>
            );
          })}
        </ScrollView>
        <View className={styles.foot}>
          <Button
            className={classnames(styles.next, selected < 0 && styles.nextDisabled)}
            disabled={selected < 0}
            onClick={handleNext}
          >
            下一步
          </Button>
        </View>
      </View>
    </View>
  );
};

export default SessionSheet;
