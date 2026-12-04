import { colors } from './theme';

/** 画面全体で使っている背景色 */
export const APP_BACKGROUND_COLOR = colors.background;

/**
 * プルトゥリフレッシュの色（Android: colors / iOS: tintColor）。
 * `<RefreshControl refreshing={...} onRefresh={...} {...REFRESH_CONTROL_COLORS} />` のように展開して使う。
 */
export const REFRESH_CONTROL_COLORS = {
  colors: ['#000000'],
  tintColor: '#000000',
};
