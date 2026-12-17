export default defineAppConfig({
  __usePrivacyCheck__: true,
  lazyCodeLoading: 'requiredComponents',
  pages: [
    'pages/home/index',
    'pages/board/index',
    'pages/mine/index',
    'pages/section/index',
    'pages/detail/index',
    'pages/order/index',
    'pages/pay-result/index',
    'pages/orders/index',
    'pages/favorites/index',
    'pages/travelers/index',
    'pages/calendar/index',
    'pages/contracts/index',
    'pages/privacy/index',
    'pages/webview/index'
  ],
  window: {
    backgroundTextStyle: 'dark',
    backgroundColor: '#FAFAF7',
    navigationBarBackgroundColor: '#FFFFFF',
    navigationBarTitleText: '亮点旅行',
    navigationBarTextStyle: 'black'
  },
  tabBar: {
    color: '#999999',
    selectedColor: '#1AAD6E',
    backgroundColor: '#FFFFFF',
    borderStyle: 'white',
    list: [
      {
        pagePath: 'pages/home/index',
        text: '首页',
        iconPath: 'assets/tabbar/home.png',
        selectedIconPath: 'assets/tabbar/home-selected.png'
      },
      {
        pagePath: 'pages/board/index',
        text: '全部路线',
        iconPath: 'assets/tabbar/route.png',
        selectedIconPath: 'assets/tabbar/route-selected.png'
      },
      {
        pagePath: 'pages/mine/index',
        text: '我的',
        iconPath: 'assets/tabbar/mine.png',
        selectedIconPath: 'assets/tabbar/mine-selected.png'
      }
    ]
  }
})
