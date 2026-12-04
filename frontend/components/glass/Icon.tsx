import { colors } from '@/constants/theme';
import type { ReactElement } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

/**
 * モック（design-ref）の線のアイコン。24x24 の viewBox、線の太さは 1.6〜1.8。
 * Ionicons より細く軽いので、主要な操作はこちらを使う。
 */
const icons = {
  album: <><Rect x="4" y="8" width="16" height="12" rx="3" /><Path d="M7 5h10" /></>,
  exchange: <><Path d="M4 8h14l-3-3" /><Path d="M20 16H6l3 3" /></>,
  person: <><Circle cx="12" cy="8.5" r="3.5" /><Path d="M5 20a7 7 0 0 1 14 0" /></>,
  back: <Path d="M15 5l-7 7 7 7" />,
  forward: <Path d="M9 6l6 6-6 6" />,
  down: <Path d="M7 10l5 5 5-5" />,
  close: <Path d="M6 6l12 12M18 6L6 18" />,
  check: <Path d="M5 12.5l4.5 4.5L19 7.5" />,
  plus: <Path d="M12 5v14M5 12h14" />,
  edit: <Path d="M4 20h4L19 9l-4-4L4 16v4z" />,
  scan: <><Path d="M4 8V5a1 1 0 0 1 1-1h3" /><Path d="M16 4h3a1 1 0 0 1 1 1v3" /><Path d="M20 16v3a1 1 0 0 1-1 1h-3" /><Path d="M8 20H5a1 1 0 0 1-1-1v-3" /><Path d="M7 12h10" /></>,
  qr: <><Rect x="4" y="4" width="6.5" height="6.5" rx="1.2" /><Rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2" /><Rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2" /><Path d="M14 14h2.5v2.5H14zM18 18h2" /></>,
  nearby: <><Path d="M4.9 4.9a10 10 0 0 0 0 14.2" /><Path d="M19.1 4.9a10 10 0 0 1 0 14.2" /><Path d="M7.8 7.8a6 6 0 0 0 0 8.4" /><Path d="M16.2 7.8a6 6 0 0 1 0 8.4" /><Circle cx="12" cy="12" r="1.6" /></>,
  share: <><Path d="M12 15V4" /><Path d="M8 8l4-4 4 4" /><Path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" /></>,
  link: <><Path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><Path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>,
  camera: <><Path d="M4 8h3l2-3h6l2 3h3v11H4z" /><Circle cx="12" cy="13" r="3.5" /></>,
  image: <><Rect x="4" y="5" width="16" height="14" rx="3" /><Path d="M4 16l4.5-4.5 4 4 2.5-2.5L20 18" /></>,
  light: <><Path d="M8 3h8l-2 6h-4z" /><Path d="M10 9v11h4V9" /></>,
  search: <><Circle cx="11" cy="11" r="6.5" /><Path d="M20 20l-4.2-4.2" /></>,
  calendar: <><Rect x="4" y="5" width="16" height="15" rx="3" /><Path d="M4 10h16M9 3v4M15 3v4" /></>,
  pin: <><Path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" /><Circle cx="12" cy="9.5" r="2.5" /></>,
  mail: <><Rect x="3" y="5.5" width="18" height="13" rx="2.5" /><Path d="M4 7l8 6 8-6" /></>,
  memo: <Path d="M4 5h16v11H9l-5 4z" />,
  eye: <><Path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><Circle cx="12" cy="12" r="3" /></>,
  eyeOff: <><Path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><Circle cx="12" cy="12" r="3" /><Path d="M4 4l16 16" /></>,
  trash: <><Path d="M5 7h14" /><Path d="M9 7V5h6v2" /><Path d="M7 7l1 13h8l1-13" /></>,
  logout: <><Path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" /><Path d="M15 8l4 4-4 4" /><Path d="M19 12H9" /></>,
  refresh: <><Path d="M19 8a8 8 0 1 0 1 6" /><Path d="M20 4v4h-4" /></>,
} satisfies Record<string, ReactElement>;

const filled = {
  more: <><Circle cx="6" cy="12" r="1.6" /><Circle cx="12" cy="12" r="1.6" /><Circle cx="18" cy="12" r="1.6" /></>,
} satisfies Record<string, ReactElement>;

export type IconName = keyof typeof icons | keyof typeof filled;

export type IconProps = {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
};

export function Icon({ name, size = 22, color = colors.text, strokeWidth = 1.7 }: IconProps) {
  if (name in filled) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden>
        {filled[name as keyof typeof filled]}
      </Svg>
    );
  }
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden>
      {icons[name as keyof typeof icons]}
    </Svg>
  );
}
