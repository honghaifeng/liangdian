import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Image, Swiper, SwiperItem, ScrollView } from '@tarojs/components';
import Taro, { useRouter, usePageScroll, useShareAppMessage } from '@tarojs/taro';
import classnames from 'classnames';
import { CATEGORY_MAP } from '@/data/routes';
import type { BoardKey, FeeBlockItem } from '@/types';
import SessionSheet from '@/components/SessionSheet';
import PosterSheet from '@/components/PosterSheet';
import { useAppStore } from '@/store/useAppStore';
import { useCatalogLoaded, useCategories, useAppConfig, useRoutes } from '@/store/useCatalogStore';
import { isSessionExpired } from '@/utils/format';
import styles from './index.module.scss';

/** 页内锚点分区，与顶部 tabs 一一对应 */
const TAB_SECTIONS = ['sec-hl', 'sec-it', 'sec-fee', 'sec-nt'];
/** tabs 吸顶高度（px），滚动定位时留出这部分空间 */
const TABS_HEIGHT = 44;

/** 亮点文案「01｜标题：正文」拆成编号 / 标题 / 正文 */
const parseDesign = (raw: string) => {
  const text = raw.trim();
  const numMatch = text.match(/^(\d+)\s*[｜|]\s*([\s\S]+)$/);
  const num = numMatch ? numMatch[1] : '';
  const rest = numMatch ? numMatch[2] : text;
  const splitAt = rest.search(/[：:]/);
  if (splitAt < 0) return { num, title: rest.trim(), body: '' };
  return { num, title: rest.slice(0, splitAt).trim(), body: rest.slice(splitAt + 1).trim() };
};

/** 从行程详情里提取里程 / 车程 / 用餐 / 住宿摘要 */
const parseDayMeta = (detail: string) => {
  const km = detail.match(/([\d,]+\s*KM)/);
  const hr = detail.match(/行车约?\s*([\d.]+)\s*H/);
  const meal = detail.includes('含早') ? '含早餐' : detail.includes('不含餐') ? '不含餐' : '';
  const stay = detail.match(/住[:：]?\s*([^。；;]+)/);
  return [
    km ? km[1].replace(/\s/g, '') : '',
    hr ? `${hr[1]}H` : '',
    meal,
    stay ? `住 ${stay[1].trim()}` : ''
  ]
    .filter(Boolean)
    .join(' · ');
};

/** 行程正文去掉首句（首句多为里程餐宿信息，已单独展示） */
const stripFirstSentence = (detail: string) => {
  const end = detail.indexOf('。');
  return end >= 0 ? detail.slice(end + 1).trim() : detail;
};

/** notes 长文按【小节】拆分 */
const parseNotes = (notes: string) => {
  const sections: { title: string; body: string }[] = [];
  let current: { title: string; body: string } | null = null;
  notes.split('\n').forEach(line => {
    const text = line.trim();
    if (!text) return;
    const matched = text.match(/^【(.+?)】(.*)$/);
    if (matched) {
      current = { title: matched[1], body: matched[2].trim() };
      sections.push(current);
      return;
    }
    if (current) current.body = [current.body, text].filter(Boolean).join(' ');
  });
  return sections;
};

const DetailPage: React.FC = () => {
  const router = useRouter();
  // 小程序码扫码进入时路线 id 在 scene 参数里
  const sceneId = router.params.scene ? decodeURIComponent(router.params.scene) : '';
  const routes = useRoutes();
  const categories = useCategories();
  const config = useAppConfig();
  const catalogLoaded = useCatalogLoaded();
  const route = routes.find(item => item.id === Number(router.params.id || sceneId || 0));
  // 分类名/图标/配色优先用服务端数据，未命中时回落到本地字典
  const boardMeta = route
    ? categories.find(item => item.key === route.category) ||
      CATEGORY_MAP[route.category as BoardKey]
    : undefined;
  const favorites = useAppStore(state => state.favorites);
  const toggleFavorite = useAppStore(state => state.toggleFavorite);
  const [tab, setTab] = useState(0);
  const [heroIndex, setHeroIndex] = useState(0);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [sheetIndex, setSheetIndex] = useState(-1);
  const [posterVisible, setPosterVisible] = useState(false);
  const offsetsRef = useRef<Record<string, number>>({});

  useShareAppMessage(() => ({
    title: route ? `${route.name} · ¥${route.price} 起` : '亮点旅行',
    path: route ? `/pages/detail/index?id=${route.id}` : '/pages/home/index',
    imageUrl: route?.image
  }));

  const routeName = route?.name;
  useEffect(() => {
    if (routeName) Taro.setNavigationBarTitle({ title: routeName });
  }, [routeName]);

  /** 记录各分区在整页里的绝对位置，供滚动高亮使用 */
  const measureSections = useCallback(() => {
    const query = Taro.createSelectorQuery();
    TAB_SECTIONS.forEach(id => query.select(`#${id}`).boundingClientRect());
    query.selectViewport().scrollOffset();
    query.exec(result => {
      const scrollInfo = result[TAB_SECTIONS.length] as { scrollTop?: number } | undefined;
      const scrollTop = Number(scrollInfo?.scrollTop || 0);
      const next: Record<string, number> = {};
      TAB_SECTIONS.forEach((id, index) => {
        const rect = result[index] as { top?: number } | undefined;
        if (rect && typeof rect.top === 'number') next[id] = rect.top + scrollTop;
      });
      offsetsRef.current = next;
    });
  }, []);

  const routeId = route?.id;
  useEffect(() => {
    if (!routeId) return;
    offsetsRef.current = {};
    const first = setTimeout(measureSections, 300);
    const second = setTimeout(measureSections, 1200);
    return () => {
      clearTimeout(first);
      clearTimeout(second);
    };
  }, [routeId, measureSections]);

  usePageScroll(({ scrollTop }) => {
    const offsets = offsetsRef.current;
    if (!Object.keys(offsets).length) {
      measureSections();
      return;
    }
    let active = 0;
    TAB_SECTIONS.forEach((id, index) => {
      const top = offsets[id];
      if (typeof top === 'number' && scrollTop + 140 >= top) active = index;
    });
    setTab(active);
  });

  if (!route) {
    return (
      <View className={styles.missing}>
        <Text className={styles.missingIcon}>🧭</Text>
        <Text className={styles.missingText}>
          {catalogLoaded ? '路线不存在或已下架' : '路线加载中…'}
        </Text>
        <View
          className={styles.missingBtn}
          onClick={() => Taro.switchTab({ url: '/pages/board/index' })}
        >
          看看其他路线
        </View>
      </View>
    );
  }

  const isFav = favorites.includes(route.id);
  const soldOut = route.sessions.length > 0 && route.sessions.every(session => session.left <= 0);
  const tabLabels = config.detailTabs.length === TAB_SECTIONS.length
    ? config.detailTabs
    : ['亮点', '行程', '费用', '须知'];

  const handleTabTap = (index: number) => {
    setTab(index);
    Taro.pageScrollTo({
      selector: `#${TAB_SECTIONS[index]}`,
      offsetTop: -TABS_HEIGHT,
      duration: 240
    });
  };

  const handleFavorite = async () => {
    if (!useAppStore.getState().user.loggedIn) {
      const res = await Taro.showModal({
        title: '微信授权登录',
        content: '登录后可收藏路线，并在多端同步',
        confirmText: '授权登录',
        cancelText: '暂不'
      });
      if (!res.confirm) return;
      try {
        await useAppStore.getState().login();
      } catch (error) {
        Taro.showToast({ title: (error as Error).message, icon: 'none' });
        return;
      }
    }
    try {
      const added = await toggleFavorite(route.id);
      Taro.showToast({ title: added ? '已加入收藏' : '已取消收藏', icon: 'none' });
    } catch (error) {
      Taro.showToast({ title: (error as Error).message, icon: 'none' });
    }
  };

  const handleSheetConfirm = (index: number) => {
    setSheetVisible(false);
    Taro.navigateTo({ url: `/pages/order/index?routeId=${route.id}&sessionIndex=${index}` });
  };

  const openBooking = (index = -1) => {
    if (soldOut) {
      Taro.showToast({ title: '该路线团期已满', icon: 'none' });
      return;
    }
    setSheetIndex(index);
    setSheetVisible(true);
  };

  const heroImages = route.gallery && route.gallery.length ? route.gallery : [route.image];
  const previewImages = (current: string, urls: string[]) => {
    Taro.previewImage({ current, urls });
  };

  const [nameMain, nameTail] = route.name.split('｜');
  const headSub = [nameTail, route.subtitle].filter(Boolean).join(' · ');
  const storyParas = route.story
    .split('\n')
    .map(item => item.trim())
    .filter(Boolean);
  const stops = route.routeStops || [];
  const weeks = route.sessions.reduce<string[]>((acc, item) => {
    if (item.week && !acc.includes(item.week)) acc.push(item.week);
    return acc;
  }, []);
  const sched = weeks.length ? `每${weeks.join('、')}` : '定期';
  const guarItems = [route.groupSize, `${sched}发团`, '24 小时客服'].filter(Boolean);
  const sessionCards = route.sessions.slice(0, 8);
  const months = route.sessions.reduce<string[]>((acc, item) => {
    const month = item.date.slice(0, 2);
    if (month && !acc.includes(month) && acc.length < 3) acc.push(month);
    return acc;
  }, []);
  const nextSession =
    route.sessions.find(item => item.left > 0 && !isSessionExpired(item.date)) || route.sessions[0];
  const designs = route.highlights.map((highlight, index) => ({
    ...parseDesign(highlight),
    images: route.designImages?.[index] || []
  }));
  const showDesign = designs.some(item => item.num || item.body || item.images.length > 0);
  const dayRows = route.itinerary.map((item, index) => {
    const day = item.day || `D${index + 1}`;
    const meta = parseDayMeta(item.desc);
    return {
      key: `${day}-${index}`,
      day,
      shortTitle: item.title.split('—')[0].slice(0, 14),
      shortMeta: meta
        .split(' · ')
        .filter(part => part.endsWith('KM') || part.endsWith('H'))
        .join(' · ')
    };
  });
  const feeIncludes: FeeBlockItem[] = route.feeBlocks?.includes?.length
    ? route.feeBlocks.includes
    : route.includes.map(item => ({ k: '', v: item }));
  const feeExcludes: FeeBlockItem[] = route.feeBlocks?.excludes?.length
    ? route.feeBlocks.excludes
    : route.excludes.map(item => ({ k: '', v: item }));
  const refund = route.refund || [];
  const notesSections = parseNotes(route.notes || '');

  return (
    <View className={styles.page}>
      <View className={styles.hero}>
        <Swiper
          className={styles.heroSwiper}
          circular={heroImages.length > 1}
          onChange={event => setHeroIndex(event.detail.current)}
        >
          {heroImages.map((url, index) => (
            <SwiperItem key={`hero-${index}`}>
              <Image
                className={styles.heroImg}
                src={url}
                mode="aspectFill"
                onClick={() => previewImages(url, heroImages)}
              />
            </SwiperItem>
          ))}
        </Swiper>
        {heroImages.length > 1 && (
          <View className={styles.heroDots}>
            {heroImages.map((_, index) => (
              <View
                key={`dot-${index}`}
                className={classnames(styles.heroDot, heroIndex === index && styles.heroDotOn)}
              />
            ))}
          </View>
        )}
        <View
          className={styles.heroCount}
          onClick={() => previewImages(heroImages[heroIndex], heroImages)}
        >
          查看全部 {heroImages.length} 张
        </View>
      </View>

      <View className={styles.head}>
        <Text className={styles.name}>{nameMain}</Text>
        {!!headSub && <Text className={styles.nameSub}>{headSub}</Text>}
        {!!route.slogan && <Text className={styles.slogan}>{route.slogan}</Text>}
        {route.tags.length > 0 && (
          <View className={styles.tags}>
            {route.tags.slice(0, 5).map(tag => (
              <Text key={tag} className={styles.tag}>
                {tag}
              </Text>
            ))}
          </View>
        )}
        <View className={styles.levelRow}>
          {boardMeta && (
            <Text
              className={styles.boardTag}
              style={{ color: boardMeta.color, background: boardMeta.bg }}
            >
              {boardMeta.icon} {boardMeta.name}
            </Text>
          )}
          <Text className={styles.levelText}>
            {route.level} 级别{route.groupSize ? ` · ${route.groupSize} 一台车` : ''}
          </Text>
        </View>
      </View>

      <View className={styles.meta}>
        {!!route.departCity && (
          <>
            <View className={styles.metaRow}>
              <Text className={styles.metaKey}>集合地</Text>
              <Text className={styles.metaVal}>{route.departCity}</Text>
            </View>
            <View className={styles.metaRow}>
              <Text className={styles.metaKey}>解散地</Text>
              <Text className={styles.metaVal}>{route.departCity}</Text>
            </View>
          </>
        )}
        {stops.length > 0 && (
          <View className={styles.metaRow}>
            <Text className={styles.metaKey}>行程点</Text>
            <Text className={styles.metaVal}>{stops.join(' - ')}</Text>
          </View>
        )}
        {(route.ageRange || route.ageLimit || route.groupSize) && (
          <View className={styles.metaRow}>
            <Text className={styles.metaKey}>适合</Text>
            <Text className={styles.metaVal}>
              {[route.ageRange && `${route.ageRange}客群`, route.ageLimit, route.groupSize && `每期 ${route.groupSize}`]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
        )}
      </View>

      <View className={styles.guar}>
        <Text className={styles.guarTitle}>成团保障</Text>
        <View className={styles.guarItems}>
          {guarItems.map(item => (
            <Text key={item} className={styles.guarItem}>
              {item}
            </Text>
          ))}
        </View>
      </View>

      <View className={styles.period}>
        <View className={styles.periodHead}>
          <Text className={styles.periodTitle}>团期选择</Text>
          <Text className={styles.periodHint}>{sched}发班</Text>
        </View>
        {months.length > 0 && (
          <View className={styles.months}>
            {months.map((month, index) => (
              <Text
                key={month}
                className={classnames(styles.monthChip, index === 0 && styles.monthChipOn)}
              >
                {Number(month)}月
              </Text>
            ))}
          </View>
        )}
        {sessionCards.length > 0 ? (
          <ScrollView scrollX className={styles.dates} showScrollbar={false}>
            {sessionCards.map((session, index) => {
              const expired = isSessionExpired(session.date);
              const full = session.left <= 0;
              return (
                <View
                  key={`${session.date}-${index}`}
                  className={classnames(
                    styles.dateCard,
                    (expired || full) && styles.dateCardOff
                  )}
                  onClick={() => openBooking(index)}
                >
                  <Text className={styles.dateWeek}>{session.week}</Text>
                  <Text className={styles.dateNum}>{session.date}</Text>
                  <Text className={styles.datePrice}>¥{route.price}</Text>
                  <Text className={styles.dateLeft}>
                    {expired ? '已过期' : full ? '已满' : session.left > 10 ? '报名中' : `余 ${session.left}`}
                  </Text>
                </View>
              );
            })}
          </ScrollView>
        ) : (
          <Text className={styles.emptyTip}>团期陆续上线，可先咨询客服</Text>
        )}
        <View className={styles.teamRow}>
          <Text className={styles.teamLabel}>
            1 队
            {nextSession ? ` 余 ${nextSession.left > 0 ? nextSession.left : 0} 名` : ''}
          </Text>
          <Text className={styles.teamSize}>{route.groupSize}</Text>
        </View>
        <Text className={styles.periodNote}>
          {nextSession ? `最近一期 ${nextSession.date} · ` : ''}
          {sched}发团
        </Text>
        <View className={styles.buyRow}>
          <View className={styles.buyPrice}>
            <Text className={styles.buyNum}>¥{route.price}</Text>
            <Text className={styles.buyUnit}>起 / 人</Text>
            {route.childPrice ? (
              <Text className={styles.buyChild}>儿童 ¥{route.childPrice}</Text>
            ) : null}
          </View>
          <View className={styles.buyBtn} onClick={() => openBooking()}>
            立即报名
          </View>
        </View>
      </View>

      <View className={styles.tabs}>
        {tabLabels.map((label, index) => (
          <View
            key={label}
            className={classnames(styles.tab, tab === index && styles.tabOn)}
            onClick={() => handleTabTap(index)}
          >
            <Text>{label}</Text>
          </View>
        ))}
      </View>

      <View id="sec-hl" className={styles.section}>
        {!!route.openingImage && (
          <Image
            className={styles.coverImg}
            src={route.openingImage}
            mode="aspectFill"
            onClick={() => previewImages(route.openingImage as string, heroImages)}
          />
        )}

        {storyParas.length > 0 && (
          <View className={styles.paras}>
            {storyParas.map((para, index) => (
              <Text
                key={`story-${index}`}
                className={classnames(styles.para, index === 0 && styles.paraLead)}
              >
                {para}
              </Text>
            ))}
          </View>
        )}

        {(route.moments || []).length > 0 && (
          <View>
            <View className={styles.h2Wrap}>
              <Text className={styles.h2}>这一路的三个瞬间</Text>
            </View>
            {(route.moments || []).map((moment, index) => (
              <View key={`moment-${index}`} className={styles.moment}>
                <Text className={styles.momentT}>{moment.t}</Text>
                <Text className={styles.momentX}>{moment.x}</Text>
              </View>
            ))}
          </View>
        )}

        {(route.whyUs || []).length > 0 && (
          <View>
            <View className={styles.h2Wrap}>
              <Text className={styles.h2}>为什么和我们一起去</Text>
            </View>
            <View className={styles.paras}>
              {(route.whyUs || []).map((text, index) => (
                <Text key={`why-${index}`} className={styles.para}>
                  {text}
                </Text>
              ))}
            </View>
          </View>
        )}

        {route.sellPoints.length > 0 && (
          <View>
            <View className={styles.h2Wrap}>
              <Text className={styles.h2}>30 秒了解亮点</Text>
            </View>
            <Image
              className={styles.coverImg}
              src={route.gallery?.[3] || route.image}
              mode="aspectFill"
              onClick={() => previewImages(route.gallery?.[3] || route.image, heroImages)}
            />
            <View className={styles.bullets}>
              {route.sellPoints.map((text, index) => (
                <View key={`sp-${index}`} className={styles.bullet}>
                  <Text className={styles.bulletDot}>•</Text>
                  <Text className={styles.bulletText}>{text}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {showDesign && (
          <View>
            <View className={styles.h2Wrap}>
              <Text className={styles.h2}>路线设计</Text>
            </View>
            {designs.map((item, index) => (
              <View key={`design-${index}`} className={styles.design}>
                {!!item.num && <Text className={styles.designNum}>{item.num}</Text>}
                <Text className={styles.designTitle}>{item.title}</Text>
                {!!item.body && <Text className={styles.designBody}>{item.body}</Text>}
                {item.images.length > 0 && (
                  <View className={styles.designImgs}>
                    {item.images.map((url, imgIndex) => (
                      <Image
                        key={`design-img-${index}-${imgIndex}`}
                        className={classnames(
                          styles.designImg,
                          item.images.length === 1 && styles.designImgWide
                        )}
                        src={url}
                        mode="aspectFill"
                        onClick={() => previewImages(url, item.images)}
                      />
                    ))}
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        {dayRows.length > 0 && (
          <View>
            <View className={styles.h2Wrap}>
              <Text className={styles.h2}>行程概览</Text>
              <Text className={styles.h2Note}>里程与车程一览，每天的时间都写在行程里</Text>
            </View>
            <View className={styles.tbl}>
              {dayRows.map(row => (
                <View key={`row-${row.key}`} className={styles.tblRow}>
                  <Text className={styles.tblDay}>{row.day}</Text>
                  <Text className={styles.tblTitle}>{row.shortTitle}</Text>
                  <Text className={styles.tblMeta}>{row.shortMeta}</Text>
                </View>
              ))}
            </View>
            <Text className={styles.tblNote}>里程与车程取自原始行程单，实际以当日路况为准。</Text>
          </View>
        )}
      </View>

      <View id="sec-it" className={styles.section}>
        <View className={styles.h2Wrap}>
          <Text className={styles.h2}>行程 Day By Day</Text>
          {(route.duration || route.departCity) && (
            <Text className={styles.h2Note}>
              {[route.duration, route.departCity && `${route.departCity}往返`]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          )}
        </View>
        {route.itinerary.length > 0 ? (
          route.itinerary.map((item, index) => {
            const day = item.day || `D${index + 1}`;
            const meta = parseDayMeta(item.desc);
            const image = route.dayImages?.[day];
            return (
              <View key={`day-${day}-${index}`} className={styles.day}>
                <View className={styles.dayTop}>
                  <Text className={styles.dayBadge}>{day}</Text>
                  <Text className={styles.dayTitle}>{item.title}</Text>
                </View>
                {!!meta && <Text className={styles.dayMeta}>{meta}</Text>}
                {!!image && (
                  <Image
                    className={styles.dayImg}
                    src={image}
                    mode="aspectFill"
                    onClick={() => previewImages(image, heroImages)}
                  />
                )}
                <Text className={styles.dayText}>{stripFirstSentence(item.desc)}</Text>
              </View>
            );
          })
        ) : (
          <Text className={styles.emptyTip}>详细行程整理中，可先咨询客服获取行程单</Text>
        )}
      </View>

      <View id="sec-fee" className={styles.section}>
        <View className={styles.h2Wrap}>
          <Text className={styles.h2}>费用说明</Text>
        </View>
        <Text className={styles.h3}>费用包含</Text>
        {feeIncludes.length > 0 ? (
          feeIncludes.map((item, index) => (
            <View key={`inc-${index}`} className={styles.feeItem}>
              {!!item.k && <Text className={styles.feeK}>{item.k}</Text>}
              <Text className={styles.feeV}>{item.v}</Text>
            </View>
          ))
        ) : (
          <Text className={styles.emptyTip}>费用说明整理中，可先咨询客服</Text>
        )}
        {feeExcludes.length > 0 && (
          <>
            <Text className={styles.h3}>费用不含</Text>
            {feeExcludes.map((item, index) => (
              <View key={`exc-${index}`} className={styles.feeItem}>
                {!!item.k && <Text className={styles.feeK}>{item.k}</Text>}
                <Text className={styles.feeV}>{item.v}</Text>
              </View>
            ))}
          </>
        )}
      </View>

      <View id="sec-nt" className={styles.section}>
        <View className={styles.h2Wrap}>
          <Text className={styles.h2}>须知与约定</Text>
        </View>
        {refund.length > 0 && (
          <>
            <Text className={styles.h3}>退改规则</Text>
            <View className={styles.tbl}>
              {refund.map(([condition, result], index) => (
                <View key={`refund-${index}`} className={styles.tblRow}>
                  <Text className={styles.refundKey}>{condition}</Text>
                  <Text className={styles.refundVal}>{result}</Text>
                </View>
              ))}
            </View>
            <Text className={styles.tblNote}>如上述比例低于实际损失，按实际发生费用扣除后退还。</Text>
          </>
        )}
        {notesSections.map((section, index) => (
          <View key={`note-${index}`}>
            <Text className={styles.h3}>{section.title}</Text>
            {!!section.body && <Text className={styles.noteBody}>{section.body}</Text>}
          </View>
        ))}
        {!notesSections.length && route.notices.length > 0 && (
          <>
            <Text className={styles.h3}>报名须知</Text>
            {route.notices.map((notice, index) => (
              <View key={`nt-${index}`} className={styles.bullet}>
                <Text className={styles.bulletDot}>{index + 1}</Text>
                <Text className={styles.bulletText}>{notice}</Text>
              </View>
            ))}
          </>
        )}
        <View className={styles.service}>
          <Text className={styles.serviceTitle}>还有想确认的？直接问客服</Text>
          <Text className={styles.serviceText}>
            {config.servicePhone} · {config.servicePhoneTime}，行程细节、团期余位、儿童价都可以问。
          </Text>
        </View>
      </View>

      <View className={styles.bottomBar}>
        <View className={styles.iconBtn} onClick={() => setPosterVisible(true)}>
          <Text className={styles.iconGlyph}>↗</Text>
          <Text className={styles.iconText}>分享</Text>
        </View>
        <View className={styles.iconBtn} onClick={handleFavorite}>
          <Text className={classnames(styles.iconGlyph, isFav && styles.iconGlyphOn)}>
            {isFav ? '♥' : '♡'}
          </Text>
          <Text className={styles.iconText}>{isFav ? '已收藏' : '收藏'}</Text>
        </View>
        <View className={styles.barPrice}>
          <Text className={styles.barPriceNum}>¥{route.price}</Text>
          <Text className={styles.barPriceUnit}>起/人</Text>
        </View>
        <View
          className={classnames(styles.cta, soldOut && styles.ctaDisabled)}
          onClick={() => openBooking()}
        >
          {soldOut ? '团期已满' : '立即报名'}
        </View>
      </View>

      <SessionSheet
        visible={sheetVisible}
        sessions={route.sessions}
        price={route.price}
        initialIndex={sheetIndex}
        onClose={() => setSheetVisible(false)}
        onConfirm={handleSheetConfirm}
      />

      <PosterSheet
        visible={posterVisible}
        route={route}
        onClose={() => setPosterVisible(false)}
      />
    </View>
  );
};

export default DetailPage;
