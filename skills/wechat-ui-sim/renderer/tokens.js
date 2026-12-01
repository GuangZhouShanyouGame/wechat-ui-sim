// Design tokens per platform × WeChat version.
// Every value here was measured from a real-device golden screenshot; the
// `source` field says which one. When WeChat changes, add a new entry and keep
// the old one so older mockups still render the way they looked.

export const TOKENS = {
  'ios-8.0.80': {
    source: 'iPhone 11 · iOS 26.7.3 · WeChat 8.0.80 · captured 2026-12-01',
    font: '-apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif',
    color: {
      green: '#07c160',
      red: '#fa5151',
      blue: '#1485ee', // 公众号 folder icon
      serviceBlue: '#10aeff', // 服务号 folder icon
      bg: '#ededed', // nav bar + search strip
      surface: '#ffffff',
      pinned: '#efefef',
      divider: '#e5e5e5',
      tabbarBg: '#f7f7f7',
      tabbarLine: '#dedede',
      text: '#191919', // rgba(0,0,0,.9)
      navText: '#181818',
      textSecondary: '#b2b2b2', // rgba(0,0,0,.3)
      textTime: '#cccccc', // rgba(0,0,0,.2)
      placeholder: '#b2b2b2',
      link: '#576b95',
    },
    // all sizes in pt (CSS px at deviceScaleFactor = device scale)
    statusBar: { height: 48 },
    nav: { height: 44, titleSize: 17, titleWeight: 500 },
    search: { stripHeight: 52, fieldHeight: 36, inset: 8, radius: 6, textSize: 17 },
    chatRow: {
      height: 72,
      avatar: 48,
      avatarRadius: 6,
      padX: 16,
      textX: 76,
      titleSize: 17,
      previewSize: 14,
      timeSize: 12,
      titleTop: 12,
      previewTop: 38,
    },
    badge: { height: 18, minWidth: 18, fontSize: 12, dot: 10 },
    tabbar: { height: 56, homeIndicator: 34, iconSize: 28, labelSize: 10 },
  },
};

export const DEVICES = {
  iphone11: { width: 414, height: 896, scale: 2, statusBar: 48, homeIndicator: 34, notch: true },
  'iphone15pro': { width: 393, height: 852, scale: 3, statusBar: 54, homeIndicator: 34, notch: true },
  'iphone-se': { width: 375, height: 667, scale: 2, statusBar: 20, homeIndicator: 0, notch: false },
};

export const DEFAULT_VERSION = 'ios-8.0.80';
export const DEFAULT_DEVICE = 'iphone11';
