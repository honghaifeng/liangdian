import type { BoardKey, Route } from '@/types';

export interface BoardMeta {
  key: BoardKey;
  name: string;
  icon: string;
  color: string;
  bg: string;
  note: string;
}

export const BOARD_MAP: Record<BoardKey, BoardMeta> = {
  weekend: {
    key: 'weekend',
    name: '超级周末',
    icon: '🌙',
    color: '#FF6B35',
    bg: '#FFF0E9',
    note: '2-3天 · 不用请假 · 周五晚上出发，周一照常上班'
  },
  hike: {
    key: 'hike',
    name: '山野徒步',
    icon: '🥾',
    color: '#1AAD6E',
    bg: '#EAF7F0',
    note: '体能分级 · 里程爬升透明 · 小团出发'
  },
  kids: {
    key: 'kids',
    name: '亲子',
    icon: '🎈',
    color: '#3B7CFF',
    bg: '#EAF2FF',
    note: '亲子领队全程陪同 · 医护随行 · 自然教育课程'
  },
  cn: {
    key: 'cn',
    name: '国内旅行',
    icon: '🏔',
    color: '#8B5CF6',
    bg: '#F1EAFF',
    note: '云南 / 新疆 / 四川 / 西藏，深度长线慢慢走'
  },
  intl: {
    key: 'intl',
    name: '国际旅行',
    icon: '🌏',
    color: '#FF6B8A',
    bg: '#FFEFF3',
    note: '签证协助办理 · 中文领队 · 小团出行'
  }
};

export const BOARD_LIST: BoardMeta[] = [
  BOARD_MAP.weekend,
  BOARD_MAP.hike,
  BOARD_MAP.kids,
  BOARD_MAP.cn,
  BOARD_MAP.intl
];

const OSS_IMAGE_BASE = 'https://liangdian-assets-2026.oss-cn-hangzhou.aliyuncs.com/routes';

const routeImage = (id: number) => `${OSS_IMAGE_BASE}/${id}.jpg`;

export const ROUTES: Route[] = [
  {
    id: 99,
    name: '支付测试 · 1元体验团',
    slogan: '仅用于微信支付联调，付款后可原路退款',
    image: routeImage(1),
    level: '体验',
    levelType: 'std',
    days: '1天',
    dayCount: 1,
    price: 1,
    childPrice: 1,
    boards: ['weekend'],
    tags: ['支付测试', '1元'],
    sellPoints: ['💳 1 元支付测试', '🔁 支持原路退款'],
    difficulty: null,
    stats: null,
    ageRange: null,
    ageLimit: '不限',
    groupSize: '不限',
    province: null,
    visa: null,
    sessions: [
      { date: '12.05', week: '周六', left: 99, note: '支付测试' },
      { date: '12.06', week: '周日', left: 99, note: '支付测试' }
    ],
    highlights: ['用于验证微信支付下单、回调与退款链路', '支付成功后可在订单中申请退款'],
    story: '这是支付联调专用产品，无需实际出行。',
    itinerary: [{ title: 'D1 支付测试', desc: '下单并完成 1 元支付即可，无需实际出行。' }],
    includes: ['支付测试服务'],
    excludes: ['无'],
    notices: ['仅用于支付联调，请勿重复支付', '付款后可在订单中申请原路退款']
  },
  {
    id: 1,
    name: '徽杭古道 · 春日徒步穿越',
    slogan: '华东十大徒步线之首 · 两天轻装穿越',
    image: routeImage(1),
    level: '标准',
    levelType: 'std',
    days: '2天',
    dayCount: 2,
    price: 699,
    boards: ['weekend', 'hike'],
    tags: ['晚上出发', '不用请假', '徒步'],
    sellPoints: ['🌙 晚上出发', '📅 不用请假', '🥾 轻装徒步', '🔥 星空篝火'],
    difficulty: 2,
    stats: '26km / 爬升1200m / 最高海拔1050m',
    ageRange: null,
    ageLimit: '18-45岁',
    groupSize: '12-20人',
    province: null,
    visa: null,
    sessions: [
      { date: '11.27', week: '周五', left: 6, note: '晚上出发' },
      { date: '12.04', week: '周五', left: 12, note: '晚上出发' },
      { date: '12.11', week: '周五', left: 99, note: '晚上出发' }
    ],
    highlights: [
      '华东十大徒步线路之首，青石板古道保存完好',
      '两天轻装穿越，周五晚出发不请假',
      '山顶农家土鸡汤 + 星空篝火',
      '摄影领队随行，承包你的朋友圈'
    ],
    story:
      '这条线我走了 11 次。第一次是 2019 年深秋，下雪堂村的银杏落了一地，我坐在石阶上吃了一碗 15 块钱的土鸡面，那一刻我决定把它做成产品。我们把出发改到周五晚上——你不用请假，周一照常坐在工位上，只是腿有点酸，心里很满。',
    itinerary: [
      {
        title: 'D1（周五）晚上出发',
        desc: '19:30 武林广场集合出发，车程约 3.5h；23:00 抵达绩溪江南村，入住农家客栈'
      },
      {
        title: 'D2（周六）古道穿越 13km',
        desc: '07:30 早餐后出发，经江南第一关、黄茅培；12:00 下雪堂村农家午餐（土鸡汤）；17:00 抵达蓝天凹营地，看日落、篝火晚会'
      },
      {
        title: 'D3（周日）返程 5km',
        desc: '08:00 下山至浙基田，大巴接驳；12:00 午餐后返杭，约 17:00 抵达武林广场'
      }
    ],
    includes: ['往返大巴 + 专业领队', '2 晚住宿（农家 / 营地）', 'D2 午晚餐 + D3 早午餐', '户外保险（30 万保额）'],
    excludes: ['个人消费 / 单房差', 'D1 晚餐、路餐干粮', '登山鞋等个人装备'],
    notices: [
      '限 18-45 岁报名，每期 12-20 人小团',
      '体能要求 ★★：日常有运动习惯即可',
      '需自备登山鞋、双肩包、保温杯',
      '出发前 7 天可无损改期一次',
      '不成团全额退款并赔付高铁票损失'
    ]
  },
  {
    id: 2,
    name: '莫干山 · 竹林温泉周末',
    slogan: '竹林深处的设计民宿 · 一池私汤把周末泡软',
    image: routeImage(2),
    level: '轻奢',
    levelType: 'lux',
    days: '2天',
    dayCount: 2,
    price: 1299,
    boards: ['weekend'],
    tags: ['温泉', '美宿', '疗愈'],
    sellPoints: ['♨️ 竹林私汤', '🏡 设计美宿', '🥾 轻徒步', '🍃 山野疗愈'],
    difficulty: 1,
    stats: '8km / 缓坡竹林 / 适合新手',
    ageRange: null,
    ageLimit: '18-55岁',
    groupSize: '8-16人',
    province: null,
    visa: null,
    sessions: [
      { date: '12.04', week: '周五', left: 99, note: '晚上出发' },
      { date: '12.11', week: '周五', left: 99, note: '晚上出发' }
    ],
    highlights: [
      '入住竹林深处的设计民宿，一房一汤',
      '傍晚泡露天温泉，看竹影摇晃',
      '次日轻徒步 8km，穿越莫干山竹海',
      '山间手作晚餐，主厨用当地食材'
    ],
    story:
      '莫干山最好的时刻是傍晚：游客散了，竹林安静下来，温泉开始冒热气。我们包下整栋小院，只做 8-16 人的小团，让你在周一之前，把自己重新泡软。',
    itinerary: [
      {
        title: 'D1（周五）入住与私汤',
        desc: '19:00 杭州集合出发；20:30 入住竹林民宿，泡私汤、吃夜宵'
      },
      {
        title: 'D2（周六）竹海轻徒步',
        desc: '08:30 早餐；09:30 竹海轻徒步 8km；12:30 山间午餐；15:00 返程'
      }
    ],
    includes: ['往返交通 + 领队', '1 晚设计民宿（含私汤）', 'D1 夜宵 + D2 早午餐', '温泉票与户外保险'],
    excludes: ['个人消费', '酒水饮料', '单房差'],
    notices: [
      '限 18-55 岁，8-16 人小团',
      '行程以放松为主，无高强度徒步',
      '民宿房型随机分配，可补差升级',
      '出发前 7 天可无损改期一次'
    ]
  },
  {
    id: 3,
    name: '武功山 · 云上草甸',
    slogan: '云上草甸露营 · 在海拔 1918m 等一场日出',
    image: routeImage(3),
    level: '标准',
    levelType: 'std',
    days: '3天',
    dayCount: 3,
    price: 1299,
    boards: ['hike'],
    tags: ['徒步', '露营', '日出'],
    sellPoints: ['⛺ 山顶露营', '🌄 云海日出', '🥾 进阶徒步', '🔥 营地晚餐'],
    difficulty: 4,
    stats: '26km / 爬升1600m / 海拔1918m',
    ageRange: null,
    ageLimit: '18-45岁',
    groupSize: '10-18人',
    province: null,
    visa: null,
    sessions: [
      { date: '12.03', week: '周四', left: 8, note: '晚上出发' },
      { date: '12.17', week: '周四', left: 99, note: '晚上出发' }
    ],
    highlights: [
      '两天穿越十万亩高山草甸',
      '金顶露营，日出与云海一次看够',
      '营地热食晚餐 + 星空夜谈',
      '专业领队带队，全程轻装'
    ],
    story:
      '武功山的美是有门槛的：1600m 的爬升、两天的路程。但当你站在金顶，看见云海从脚下漫上来，会觉得每一步都值得。',
    itinerary: [
      {
        title: 'D1 上山 · 发云界营地',
        desc: '07:00 萍乡集合；09:00 龙山村起点，徒步 12km 至发云界；17:30 营地晚餐、看日落'
      },
      {
        title: 'D2 金顶 · 云海日出',
        desc: '05:30 看日出；08:00 出发前往金顶（1918m）；13:00 开始下山'
      },
      {
        title: 'D3 返程',
        desc: '08:00 早餐后下山 14km；14:00 山脚午餐；16:00 返回萍乡，解散返程'
      }
    ],
    includes: ['当地接驳 + 专业领队', '1 晚营地（双人帐篷）', 'D1 晚餐 + D2 早餐', '户外保险（50 万保额）'],
    excludes: ['往返大交通', '路餐干粮', '睡袋租赁（可代租）'],
    notices: [
      '限 18-45 岁，需一定体能基础',
      '单日徒步 12-14km，爬升较大',
      '山顶昼夜温差大，需备保暖衣物',
      '不成团全额退款并赔付高铁票损失'
    ]
  },
  {
    id: 4,
    name: '雨崩 · 梅里朝圣',
    slogan: '走进梅里雪山脚下 · 五天徒步朝圣',
    image: routeImage(4),
    level: '轻奢',
    levelType: 'lux',
    days: '5天',
    dayCount: 5,
    price: 3980,
    boards: ['hike', 'cn'],
    tags: ['徒步', '雪山', '小团'],
    sellPoints: ['🏔 梅里雪山', '🥾 雨崩徒步', '🛕 藏地人文', '👥 8人小团'],
    difficulty: 3,
    stats: '55km / 累计爬升2400m',
    ageRange: null,
    ageLimit: '18-50岁',
    groupSize: '6-10人',
    province: '云南',
    visa: null,
    sessions: [
      { date: '12.09', week: '周三', left: 4 },
      { date: '12.23', week: '周三', left: 99 }
    ],
    highlights: [
      '徒步进入不通公路的雨崩村',
      '近距离仰望梅里雪山日照金山',
      '冰湖与神瀑两条经典支线',
      '藏族向导带队，深入本地生活'
    ],
    story:
      '雨崩是很多人心里的一个结。没有公路，只能走进去。当雪山在清晨亮起来的那一刻，你会明白为什么有人一次又一次回来。',
    itinerary: [
      { title: 'D1 丽江 → 飞来寺', desc: '丽江集合，乘车前往飞来寺，入住观景客栈，适应海拔' },
      { title: 'D2 西当 → 雨崩村', desc: '西当温泉出发，徒步 12km 进入雨崩村，入住藏家客栈' },
      { title: 'D3 冰湖线', desc: '往返 14km，穿原始森林至冰湖，仰望梅里雪山' },
      { title: 'D4 神瀑线', desc: '往返 12km 至神瀑，体验藏地转山文化' },
      { title: 'D5 出村返程', desc: '徒步出村，乘车返回丽江，行程结束' }
    ],
    includes: ['丽江往返交通', '4 晚住宿', '全程领队与藏族向导', '户外保险（50 万保额）'],
    excludes: ['往返丽江大交通', '个人消费', '骑马费用'],
    notices: [
      '限 18-50 岁，需有徒步经验',
      '海拔 2500-3800m，注意高反',
      '雨崩村住宿条件有限，请做好心理准备',
      '出发前 10 天可无损改期一次'
    ]
  },
  {
    id: 5,
    name: '安吉 · 竹林自然课堂',
    slogan: '把课堂搬进竹林 · 两天自然教育亲子营',
    image: routeImage(5),
    level: '亲子',
    levelType: 'kid',
    days: '2天',
    dayCount: 2,
    price: 899,
    childPrice: 599,
    boards: ['kids'],
    tags: ['自然教育', '手作', '亲子领队', '医护随行'],
    sellPoints: ['🎋 竹林课堂', '✂️ 手作体验', '👩‍🏫 亲子领队', '🩺 医护随行'],
    difficulty: null,
    stats: null,
    ageRange: '4-10岁',
    ageLimit: '4-10岁儿童及家长',
    groupSize: '8-12组家庭',
    province: null,
    visa: null,
    sessions: [
      { date: '11.28', week: '周六', left: 10 },
      { date: '12.05', week: '周六', left: 99 }
    ],
    highlights: [
      '竹林自然课堂，认识山野里的动植物',
      '亲子手作：竹筒饭与竹编小物',
      '亲子领队 + 医护随行，家长安心',
      '入住山间营地，晚上看星星'
    ],
    story:
      '我们想让孩子知道，世界不只有屏幕。竹叶怎么响、溪水从哪里来、火怎么生起来——这些答案，要走进竹林才能找到。',
    itinerary: [
      {
        title: 'D1 竹林自然课',
        desc: '10:00 安吉集合；10:30 竹林自然课堂；12:00 农家午餐；14:00 竹筒饭手作；18:00 营地晚餐'
      },
      {
        title: 'D2 徒步寻宝与结营',
        desc: '08:30 早餐；09:30 竹林徒步寻宝；11:00 竹编手作；12:30 午餐后返程'
      }
    ],
    includes: ['往返交通 + 亲子领队', '1 晚营地住宿', '3 正餐 1 早餐', '儿童保险 + 医护随行'],
    excludes: ['个人消费', '手作材料加购', '单房差'],
    notices: [
      '适合 4-10 岁儿童，需至少 1 名成人陪同',
      '1 名成人最多携带 2 名儿童',
      '行程以亲子体验为主，强度低',
      '出发前 7 天可无损改期一次'
    ]
  },
  {
    id: 6,
    name: '西双版纳 · 雨林亲子营',
    slogan: '雨林、野象与傣寨 · 五天亲子自然营',
    image: routeImage(6),
    level: '亲子',
    levelType: 'kid',
    days: '5天',
    dayCount: 5,
    price: 5980,
    childPrice: 4980,
    boards: ['kids'],
    tags: ['雨林探索', '傣寨体验', '野象谷'],
    sellPoints: ['🌴 雨林探索', '🐘 野象谷', '🏘 傣寨体验', '🩺 医护随行'],
    difficulty: null,
    stats: null,
    ageRange: '6-12岁',
    ageLimit: '6-12岁儿童及家长',
    groupSize: '8-12组家庭',
    province: '云南',
    visa: null,
    sessions: [
      { date: '01.20', week: '周三', left: 99 },
      { date: '01.27', week: '周三', left: 99 }
    ],
    highlights: [
      '深入热带雨林，认识雨林分层与共生',
      '野象谷观察亚洲象，学习保护知识',
      '住进傣寨，学做傣味与织锦',
      '亲子领队 + 医护随行全程陪同'
    ],
    story:
      '西双版纳的冬天是绿色的。带孩子走进雨林，听长臂猿叫，看大象慢吞吞地走过——这是课本里没有的一课。',
    itinerary: [
      { title: 'D1 景洪开营', desc: '景洪集合，开营仪式，雨林知识小课堂' },
      { title: 'D2 雨林徒步', desc: '深入热带雨林徒步，认识雨林动植物，夜观昆虫' },
      { title: 'D3 野象谷', desc: '前往野象谷，观察亚洲象，学习保护知识' },
      { title: 'D4 傣寨体验', desc: '走进傣寨，学做傣味、体验织锦，参加篝火晚会' },
      { title: 'D5 结营返程', desc: '结营分享，送机返程' }
    ],
    includes: ['当地交通 + 亲子领队', '4 晚住宿', '全程餐食', '儿童保险 + 医护随行'],
    excludes: ['往返西双版纳大交通', '个人消费', '自选项目'],
    notices: [
      '适合 6-12 岁儿童，需至少 1 名成人陪同',
      '雨林蚊虫较多，请备防蚊用品',
      '1 名成人最多携带 2 名儿童',
      '出发前 10 天可无损改期一次'
    ]
  },
  {
    id: 7,
    name: '云南 · 大理丽江香格里拉',
    slogan: '大理丽江香格里拉 · 七天慢游云南',
    image: routeImage(7),
    level: '轻奢',
    levelType: 'lux',
    days: '7天',
    dayCount: 7,
    price: 4980,
    boards: ['cn'],
    tags: ['雪山', '古城', '美宿'],
    sellPoints: ['🏔 雪山', '🏯 古城', '🏡 美宿', '🚐 小团慢游'],
    difficulty: null,
    stats: null,
    ageRange: null,
    ageLimit: '6-65岁',
    groupSize: '8-16人',
    province: '云南',
    visa: null,
    sessions: [
      { date: '12.05', week: '周六', left: 9 },
      { date: '12.19', week: '周六', left: 99 }
    ],
    highlights: [
      '洱海骑行，苍山脚下看日落',
      '丽江古城住两晚，慢下来',
      '香格里拉普达措，雪山与草甸',
      '全程精选美宿，不赶路'
    ],
    story:
      '云南适合慢一点。我们不安排打卡清单，只把最好的住宿和最美的时刻留给你：洱海的风、古城的夜、雪山下的清晨。',
    itinerary: [
      { title: 'D1 大理集合', desc: '大理集合，入住洱海边民宿，自由活动' },
      { title: 'D2 洱海骑行', desc: '环洱海骑行，喜洲古镇午餐，傍晚看日落' },
      { title: 'D3 大理 → 丽江', desc: '前往丽江，入住古城客栈，夜游古城' },
      { title: 'D4 玉龙雪山', desc: '玉龙雪山一日，蓝月谷、甘海子' },
      { title: 'D5 丽江 → 香格里拉', desc: '前往香格里拉，途经虎跳峡，入住独克宗古城' },
      { title: 'D6 普达措', desc: '普达措国家公园，属都湖与碧塔海徒步' },
      { title: 'D7 返程', desc: '早餐后送机，行程结束' }
    ],
    includes: ['全程交通 + 领队', '6 晚精选住宿', '全程早餐 + 5 正餐', '景区门票与保险'],
    excludes: ['往返大交通', '个人消费', '单房差'],
    notices: [
      '适合 6-65 岁，8-16 人小团',
      '香格里拉海拔 3300m，注意适应',
      '行程含少量步行，强度低',
      '出发前 10 天可无损改期一次'
    ]
  },
  {
    id: 8,
    name: '新疆 · 阿勒泰雪国',
    slogan: '雪国阿勒泰 · 七天滑雪与木屋',
    image: routeImage(8),
    level: '高端',
    levelType: 'high',
    days: '7天',
    dayCount: 7,
    price: 10980,
    boards: ['cn'],
    tags: ['小团', '滑雪'],
    sellPoints: ['🎿 粉雪滑雪', '🏔 雪山木屋', '🌌 星空', '👥 小团'],
    difficulty: null,
    stats: null,
    ageRange: null,
    ageLimit: '12-55岁',
    groupSize: '6-10人',
    province: '新疆',
    visa: null,
    sessions: [
      { date: '12.12', week: '周六', left: 6 },
      { date: '01.02', week: '周六', left: 99 }
    ],
    highlights: [
      '在阿勒泰的粉雪里滑到尽兴',
      '住进禾木木屋，看炊烟与星空',
      '雪原骑马 / 雪地摩托自选',
      '小团出行，行程灵活'
    ],
    story:
      '阿勒泰的雪是干的、轻的，踩上去会陷进去半条腿。晚上回到木屋，炉火烧得很旺，窗外是整片星空。',
    itinerary: [
      { title: 'D1 乌鲁木齐 → 阿勒泰', desc: '乌鲁木齐集合，飞往阿勒泰，入住市区酒店' },
      { title: 'D2-D3 禾木滑雪', desc: '前往禾木，两天滑雪，住禾木木屋' },
      { title: 'D4 喀纳斯雪原', desc: '喀纳斯雪原一日，看雪蘑菇与冰湖' },
      { title: 'D5 自由活动', desc: '自由活动，可选雪地摩托、骑马' },
      { title: 'D6 返回阿勒泰', desc: '返回阿勒泰市区，晚餐自由安排' },
      { title: 'D7 返程', desc: '送机返程，行程结束' }
    ],
    includes: ['当地交通 + 领队', '6 晚住宿（含禾木木屋）', '全程早餐 + 4 正餐', '滑雪场门票（2 天）'],
    excludes: ['往返大交通', '雪具租赁', '个人消费'],
    notices: [
      '限 12-55 岁，6-10 人小团',
      '冬季气温低至 -20℃，需备防寒装备',
      '滑雪为自选项目，注意安全',
      '出发前 15 天可无损改期一次'
    ]
  },
  {
    id: 9,
    name: '日本 · 熊野古道徒步',
    slogan: '熊野古道中边路 · 六天徒步与温泉',
    image: routeImage(9),
    level: '轻奢',
    levelType: 'lux',
    days: '6天',
    dayCount: 6,
    price: 12980,
    boards: ['intl', 'hike'],
    tags: ['可代办签证', '徒步', '温泉'],
    sellPoints: ['⛩ 世界遗产', '🥾 40km 徒步', '♨️ 温泉', '🛂 可代办签证'],
    difficulty: 3,
    stats: '40km / 中边路精华段',
    ageRange: null,
    ageLimit: '12-60岁',
    groupSize: '6-12人',
    province: null,
    visa: '可代办签证',
    sessions: [
      { date: '12.11', week: '周五', left: 5 },
      { date: '01.08', week: '周五', left: 99 }
    ],
    highlights: [
      '走完熊野古道中边路精华段 40km',
      '参拜熊野三山，感受千年信仰',
      '每晚入住温泉旅馆，泡汤解乏',
      '可协助办理日本签证'
    ],
    story:
      '熊野古道走了上千年，石板被磨得发亮。走在杉树林里，偶尔看见一座鸟居，你会突然安静下来。',
    itinerary: [
      { title: 'D1 大阪 → 纪伊田边', desc: '大阪集合，乘车前往纪伊田边，入住温泉旅馆' },
      { title: 'D2 徒步 12km', desc: '从中边路起点出发，徒步 12km，入住山中温泉' },
      { title: 'D3 徒步 14km', desc: '继续徒步 14km，抵达熊野本宫大社' },
      { title: 'D4 熊野速玉大社', desc: '参拜熊野速玉大社，体验汤峰温泉' },
      { title: 'D5 徒步 14km', desc: '徒步至熊野那智大社，看那智瀑布' },
      { title: 'D6 返程', desc: '返回大阪，行程结束' }
    ],
    includes: ['当地交通 + 中文领队', '5 晚温泉旅馆', '全程早餐 + 4 晚餐', '徒步保险'],
    excludes: ['往返机票', '签证费用', '个人消费'],
    notices: [
      '限 12-60 岁，6-12 人小团',
      '单日徒步 12-14km，需基础体能',
      '可代办日本签证，需提前 30 天提交材料',
      '出发前 15 天可无损改期一次'
    ]
  },
  {
    id: 10,
    name: '埃及 · 神迹法老国',
    slogan: '金字塔与尼罗河 · 十天法老国',
    image: routeImage(10),
    level: '标准',
    levelType: 'std',
    days: '10天',
    dayCount: 10,
    price: 14980,
    boards: ['intl'],
    tags: ['落地签', '世界遗产'],
    sellPoints: ['🏛 世界遗产', '🐪 沙漠', '🛂 落地签', '👥 中文领队'],
    difficulty: null,
    stats: null,
    ageRange: null,
    ageLimit: '8-65岁',
    groupSize: '10-20人',
    province: null,
    visa: '落地签',
    sessions: [
      { date: '12.18', week: '周五', left: 99 },
      { date: '01.15', week: '周五', left: 99 }
    ],
    highlights: [
      '吉萨金字塔与狮身人面像',
      '尼罗河游轮，住着看两岸',
      '卢克索神庙与帝王谷',
      '中文领队全程讲解'
    ],
    story:
      '埃及的震撼是直接的：金字塔就在城市边上，尼罗河从沙漠里穿过。十天时间，足够你把法老的故事听一遍。',
    itinerary: [
      { title: 'D1 开罗集合', desc: '开罗集合，入住酒店，行前说明会' },
      { title: 'D2 金字塔与博物馆', desc: '吉萨金字塔、狮身人面像、埃及博物馆' },
      { title: 'D3 飞阿斯旺', desc: '飞往阿斯旺，参观菲莱神庙' },
      { title: 'D4 尼罗河游轮', desc: '登船，尼罗河游轮启航' },
      { title: 'D5 科翁坡', desc: '参观科翁坡双神庙，继续航行' },
      { title: 'D6 卢克索', desc: '抵达卢克索，参观卡纳克神庙' },
      { title: 'D7 帝王谷', desc: '帝王谷、女王神庙、门农巨像' },
      { title: 'D8 红海', desc: '前往红海度假区，自由活动' },
      { title: 'D9 返回开罗', desc: '返回开罗，自由购物' },
      { title: 'D10 返程', desc: '送机返程，行程结束' }
    ],
    includes: ['当地交通 + 中文领队', '9 晚住宿（含游轮）', '全程早餐 + 8 正餐', '景点门票与保险'],
    excludes: ['往返机票', '落地签费用', '个人消费与小费'],
    notices: [
      '适合 8-65 岁，10-20 人团',
      '埃及落地签，需持有效护照',
      '当地宗教习俗较多，请尊重',
      '出发前 15 天可无损改期一次'
    ]
  }
];

export const getRoute = (id: number): Route | undefined => ROUTES.find(item => item.id === id);

export const getRoutesByBoard = (board: BoardKey): Route[] =>
  ROUTES.filter(item => item.boards.includes(board));

export const HOME_ROUTES = ROUTES.slice(0, 4);

export const toBannerImage = (image: string) => image;
