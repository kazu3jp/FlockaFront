import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/**
 * デザインの基本値。モック（design-ref/*.dc.html）の inline style から取った値。
 * 画面ではここに無い色・大きさを直接書かず、足りなければここに足す。
 */
export const colors = {
  /** 地 */
  background: '#F6F8FA',
  /** 淡い面の色（モックの p1 / p3） */
  mist: '#E2E8EE',
  fog: '#D3DBE3',
  /** 地に浮かぶぼかしの円（モックより濃くして、Android でも円として見えるようにする） */
  orb1: '#C3CDD7',
  orb2: '#D6DEE6',
  orb3: '#B4C0CC',
  white: '#FFFFFF',
  /** すりガラスの面（iOS/Web は背景ぼかしと重ねる） */
  glass: 'rgba(255,255,255,0.55)',
  /** Android は背景ぼかしが無いので不透明度を上げて面として見せる */
  glassAndroid: 'rgba(255,255,255,0.72)',
  /** 弱いすりガラス（タグ・小さなボタン） */
  glassSoft: 'rgba(255,255,255,0.6)',
  glassBorder: 'rgba(255,255,255,0.6)',
  /** 暗い面（カメラなど）の上のすりガラス */
  glassOnDark: 'rgba(255,255,255,0.18)',
  glassOnDarkBorder: 'rgba(255,255,255,0.3)',
  text: '#111113',
  /** 本文より少し弱い本文（メモなど） */
  body: '#2A2A30',
  secondaryText: '#4A4A52',
  mutedText: '#6E6E76',
  inactive: 'rgba(17,17,19,0.25)',
  hairline: 'rgba(17,17,19,0.1)',
  scrim: 'rgba(17,17,19,0.35)',
  danger: '#C2410C',
  /** 名刺の左上に重ねる小さなラベルの地（黒 78%） */
  cardTag: 'rgba(17,17,19,0.78)',
  /** カメラの枠の地（カメラが映るまでのグラデーション） */
  cameraFrom: '#4A4A52',
  cameraTo: '#111113',
  /** 進んだステップのドット */
  stepDone: 'rgba(17,17,19,0.45)',
  stepTodo: 'rgba(17,17,19,0.2)',
  /** 名刺のプレースホルダーのグラデーション */
  cardFrom: '#F2F5F8',
  cardTo: '#D5DDE5',
} as const;

export const radii = {
  /** 名刺: 大 / 中 / 小 */
  card: 22,
  cardMd: 12,
  cardSm: 6,
  /** 極小の名刺（「○○の名刺で交換」の見本） */
  cardXs: 3,
  field: 16,
  panel: 28,
  sheet: 36,
  pill: 999,
} as const;

export const spacing = { xxs: 4, xs: 8, sm: 16, md: 24, lg: 32, xl: 40 } as const;

/** 画面の左右の余白 */
export const SCREEN_GUTTER = spacing.md;

export const fonts = {
  regular: 'ZenKakuGothicNew_400Regular',
  medium: 'ZenKakuGothicNew_500Medium',
  bold: 'ZenKakuGothicNew_700Bold',
} as const;

/**
 * 文字の段階は 4 つだけ（＋大見出し）。
 * 欧文も Zen Kaku Gothic New で揃えるので fontWeight は指定しない（fontFamily で太さを選ぶ）。
 */
export const type = {
  /** 特大見出し（名刺の詳細・作成の確認の名前。モック 36/700） */
  hero: { fontFamily: fonts.bold, fontSize: 36, lineHeight: 44, letterSpacing: 0.5, color: colors.text },
  /** 大見出し（ログインなど画面の主題） */
  display: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 36, color: colors.text },
  /** 見出し */
  title: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 30, color: colors.text },
  /** 本文 */
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.text },
  /** 本文の強調（ボタン・行の見出し） */
  bodyBold: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 22, color: colors.text },
  /** 補足 */
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.secondaryText },
  /** 補足の強調（文字ボタン・タグ） */
  captionBold: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18, color: colors.text },
  /** 極小（英字ラベル） */
  label: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, letterSpacing: 3, color: colors.secondaryText },
  /** 名刺の上の小さなラベル（10/700） */
  tag: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 14, color: colors.white },
} as const satisfies Record<string, TextStyle>;

function shadow(y: number, blur: number, opacity: number, elevation: number): ViewStyle {
  if (Platform.OS === 'web') {
    return { boxShadow: `0 ${y}px ${blur}px rgba(0,0,0,${opacity})` } as ViewStyle;
  }
  return {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: y },
    shadowOpacity: opacity,
    shadowRadius: blur / 2,
    elevation,
  };
}

export const shadows = {
  /** 名刺（大） */
  card: shadow(20, 40, 0.08, 8),
  /** 名刺（中・小） */
  cardSmall: shadow(8, 20, 0.08, 4),
  /** タブバーなど浮いた面 */
  floating: shadow(16, 32, 0.06, 3),
  /** QR などの面 */
  panel: shadow(12, 30, 0.1, 4),
  /** 主ボタン（丸い黒） */
  button: shadow(12, 24, 0.25, 6),
} as const;

/** タブバーの寸法（モック Main.dc.html の nav） */
export const TAB_BAR = { height: 64, bottom: 28, side: 24 } as const;
/** タブのある画面で、下に空けるべき高さ */
export const TAB_BAR_SPACE = TAB_BAR.height + TAB_BAR.bottom + spacing.sm;
