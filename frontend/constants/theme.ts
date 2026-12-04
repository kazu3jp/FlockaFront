export const colors = {
  background: '#F6F8FA',
  mist: '#E2E8EE',
  fog: '#D3DBE3',
  white: '#FFFFFF',
  glass: 'rgba(255,255,255,0.55)',
  glassBorder: 'rgba(255,255,255,0.6)',
  text: '#111113',
  secondaryText: '#4A4A52',
  mutedText: '#6E6E76',
  inactive: '#D3DBE3',
} as const;

export const radii = { field: 16, card: 22, panel: 28, sheet: 36, pill: 999 } as const;
export const spacing = { xs: 8, sm: 16, md: 24, lg: 32 } as const;
export const fonts = {
  regular: 'ZenKakuGothicNew_400Regular',
  medium: 'ZenKakuGothicNew_500Medium',
  bold: 'ZenKakuGothicNew_700Bold',
} as const;

export const shadows = {
  floating: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
} as const;
