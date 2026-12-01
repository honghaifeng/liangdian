import React, { useState } from 'react';
import { View, Text, Image, Canvas } from '@tarojs/components';
import Taro from '@tarojs/taro';
import classnames from 'classnames';
import type { Route } from '@/types';
import { wxacodeUrl } from '@/services/api';
import styles from './index.module.scss';

interface PosterSheetProps {
  visible: boolean;
  route: Route;
  onClose: () => void;
}

const CANVAS_W = 600;
const CANVAS_H = 900;
const CANVAS_ID = 'routePosterCanvas';

const wrapText = (text: string, perLine: number, maxLines: number) => {
  const lines: string[] = [];
  for (let i = 0; i < text.length && lines.length < maxLines; i += perLine) {
    lines.push(text.slice(i, i + perLine));
  }
  return lines;
};

const PosterSheet: React.FC<PosterSheetProps> = ({ visible, route, onClose }) => {
  const [saving, setSaving] = useState(false);
  const [posterPath, setPosterPath] = useState('');
  const [qrFailed, setQrFailed] = useState(false);

  const generatePoster = async (): Promise<string> => {
    const ctx = Taro.createCanvasContext(CANVAS_ID);

    ctx.setFillStyle('#0E7A4C');
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.setFillStyle('rgba(255,255,255,0.08)');
    ctx.beginPath();
    ctx.arc(540, 60, 170, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(20, 620, 200, 0, Math.PI * 2);
    ctx.fill();

    ctx.setFillStyle('rgba(255,255,255,0.94)');
    ctx.setFontSize(22);
    ctx.fillText('亮点旅行 · LIANGDIAN TRAVEL', 48, 74);

    ctx.setFillStyle('rgba(255,255,255,0.16)');
    ctx.fillRect(48, 104, 176, 40);
    ctx.setFillStyle('#FFFFFF');
    ctx.setFontSize(20);
    ctx.fillText(`${route.level} · ${route.days}`, 64, 131);

    const nameLines = wrapText(route.name, 11, 3);
    ctx.setFillStyle('#FFFFFF');
    ctx.setFontSize(44);
    nameLines.forEach((line, index) => {
      ctx.fillText(line, 48, 224 + index * 58);
    });

    const sloganY = 224 + nameLines.length * 58 + 8;
    ctx.setFillStyle('rgba(255,255,255,0.86)');
    ctx.setFontSize(22);
    wrapText(route.slogan, 18, 2).forEach((line, index) => {
      ctx.fillText(line, 48, sloganY + index * 34);
    });

    ctx.setFillStyle('#FFE0B2');
    ctx.setFontSize(46);
    ctx.fillText(`¥${route.price}`, 48, 508);
    ctx.setFillStyle('rgba(255,255,255,0.86)');
    ctx.setFontSize(20);
    ctx.fillText('起/人', 48 + String(route.price).length * 30 + 30, 508);

    ctx.setFillStyle('rgba(255,255,255,0.72)');
    ctx.setFontSize(20);
    ctx.fillText(`${route.groupSize} 小团 · 100% 原创路线 · 不成团赔付`, 48, 552);

    ctx.setFillStyle('#FFFFFF');
    ctx.fillRect(0, 620, CANVAS_W, 280);

    // 真实小程序码：后端调微信 wxacode 接口生成；失败时不画码，只留文字引导
    let qrReady = false;
    try {
      const qrRes = await Taro.downloadFile({ url: wxacodeUrl(route.id) });
      if (qrRes.statusCode === 200) {
        ctx.drawImage(qrRes.tempFilePath, 402, 654, 176, 176);
        qrReady = true;
      }
    } catch (error) {
      console.info('[Poster] 小程序码获取失败，海报降级为文字引导', error);
    }

    ctx.setFillStyle('#222222');
    ctx.setFontSize(24);
    ctx.fillText(qrReady ? '长按识别小程序码' : '微信搜索「亮点旅行」', 48, 700);

    ctx.setFillStyle('#999999');
    ctx.setFontSize(19);
    ctx.fillText('查看路线详情 · 在线报名', 48, 738);

    ctx.setFillStyle('#1AAD6E');
    ctx.setFontSize(20);
    ctx.fillText('上海亮点国际旅行社', 48, 800);

    ctx.setFillStyle('#C9CDD4');
    ctx.setFontSize(17);
    ctx.fillText('让周末值得期待', 48, 832);

    ctx.draw();
    await new Promise(resolve => setTimeout(resolve, 500));

    const res = await Taro.canvasToTempFilePath({
      canvasId: CANVAS_ID,
      x: 0,
      y: 0,
      width: CANVAS_W,
      height: CANVAS_H,
      destWidth: CANVAS_W,
      destHeight: CANVAS_H
    });
    return res.tempFilePath;
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const path = posterPath || (await generatePoster());
      setPosterPath(path);
      if (process.env.TARO_ENV === 'h5') {
        const link = document.createElement('a');
        link.href = path;
        link.download = `亮点旅行-${route.name}.png`;
        link.click();
        Taro.showToast({ title: '海报已开始下载', icon: 'none' });
      } else {
        await Taro.saveImageToPhotosAlbum({ filePath: path });
        Taro.showToast({ title: '已保存到相册', icon: 'success' });
      }
      console.info('[Poster] 海报已生成', route.id);
    } catch (error) {
      console.error('[Poster] 生成或保存失败', error);
      Taro.showModal({
        title: '保存提示',
        content: '当前环境无法直接保存海报，可长按海报或截图分享。',
        showCancel: false,
        confirmText: '知道了'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleShareFriend = () => {
    Taro.showModal({
      title: '分享给好友',
      content: '点击右上角「···」→「转发」，即可把这条路线分享给好友或群聊。',
      showCancel: false,
      confirmText: '知道了'
    });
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
          <Text className={styles.title}>分享路线</Text>
          <Text className={styles.close} onClick={onClose}>
            ✕
          </Text>
        </View>

        <View className={styles.poster}>
          <Image className={styles.posterImage} src={route.image} mode="aspectFill" />
          <View className={styles.posterShade} />
          <View className={styles.posterTop}>
            <Text className={styles.brand}>亮点旅行</Text>
            <Text className={styles.brandEn}>LIANGDIAN TRAVEL</Text>
          </View>
          <View className={styles.posterBody}>
            <Text className={styles.posterLevel}>
              {route.level} · {route.days}
            </Text>
            <Text className={styles.posterName}>{route.name}</Text>
            <Text className={styles.posterSlogan}>{route.slogan}</Text>
            <View className={styles.posterPriceRow}>
              <Text className={styles.posterPrice}>¥{route.price}</Text>
              <Text className={styles.posterPriceUnit}>起/人</Text>
            </View>
          </View>
          <View className={styles.posterFoot}>
            <View className={styles.footText}>
              <Text className={styles.footTitle}>
                {qrFailed ? '微信搜索「亮点旅行」' : '长按识别小程序码'}
              </Text>
              <Text className={styles.footDesc}>查看路线详情 · 在线报名</Text>
              <Text className={styles.footBrand}>上海亮点国际旅行社</Text>
            </View>
            {qrFailed ? (
              <View className={styles.qrFallback}>
                <Text className={styles.qrFallbackText}>小程序码</Text>
                <Text className={styles.qrFallbackText}>生成失败</Text>
              </View>
            ) : (
              <Image
                className={styles.qrImage}
                src={wxacodeUrl(route.id)}
                mode="aspectFit"
                onError={() => setQrFailed(true)}
              />
            )}
          </View>
        </View>

        <Text className={styles.tip}>
          {posterPath ? '海报已生成，可再次保存或长按图片分享' : '保存后可分享到朋友圈或发给好友'}
        </Text>

        <View className={styles.actions}>
          <View className={styles.saveBtn} onClick={handleSave}>
            {saving ? '生成中…' : '保存海报'}
          </View>
          <View className={styles.shareBtn} onClick={handleShareFriend}>
            分享给好友
          </View>
        </View>

        <Canvas
          canvasId={CANVAS_ID}
          id={CANVAS_ID}
          className={styles.canvas}
          style={{ width: `${CANVAS_W}px`, height: `${CANVAS_H}px` }}
        />
      </View>
    </View>
  );
};

export default PosterSheet;
