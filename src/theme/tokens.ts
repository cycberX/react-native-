/**
 * Socialdine Hospitality System — Design Tokens
 * Source of truth: docs/DESIGN.md
 */

export const colors = {
  primary: '#003629',
  onPrimary: '#FFFFFF',
  primaryContainer: '#1B4D3E',
  onPrimaryContainer: '#8ABDA9',

  secondary: '#8C4F1A',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#FFAF71',
  onSecondaryContainer: '#79400A',

  tertiary: '#4C221C',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#673831',
  onTertiaryContainer: '#E4A399',

  background: '#FFF8F5',
  onBackground: '#1F1B17',

  surface: '#FFF8F5',
  surfaceDim: '#E2D8D2',
  surfaceBright: '#FFF8F5',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#FCF2EB',
  surfaceContainer: '#F6ECE6',
  surfaceContainerHigh: '#F0E6E0',
  surfaceContainerHighest: '#EAE1DA',
  onSurface: '#1F1B17',

  surfaceVariant: '#DCE5DF',
  onSurfaceVariant: '#404945',

  outline: '#707974',
  outlineVariant: '#C0C9C3',

  inverseSurface: '#342F2B',
  inverseOnSurface: '#F9EFE8',
  inversePrimary: '#9ED1BD',

  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#93000A',

  warning: '#9B4500',
  onWarning: '#FFFFFF',
  warningContainer: '#FFDBCA',
  onWarningContainer: '#331200',

  success: '#006D30',
  onSuccess: '#FFFFFF',
  successContainer: '#95F8A7',
  onSuccessContainer: '#00210A',

  info: '#2151DA',
  onInfo: '#FFFFFF',
  infoContainer: '#DCE1FF',
  onInfoContainer: '#001551',
} as const;

export const fonts = {
  display: 'Alata_400Regular',
  headline: 'Alata_400Regular',
  body: 'InstrumentSans_400Regular',
  bodyMedium: 'InstrumentSans_500Medium',
  bodySemiBold: 'InstrumentSans_600SemiBold',
  bodyBold: 'InstrumentSans_700Bold',
  mono: 'SplineSansMono_400Regular',
  monoMedium: 'SplineSansMono_500Medium',
} as const;

export const typography = {
  displayLg: {
    fontFamily: fonts.display,
    fontSize: 44,
    lineHeight: 50,
    letterSpacing: -0.5,
  },
  displayLgMobile: {
    fontFamily: fonts.display,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.25,
  },
  headlineLg: {
    fontFamily: fonts.headline,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.25,
  },
  headlineLgMobile: {
    fontFamily: fonts.headline,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.15,
  },
  headlineMd: {
    fontFamily: fonts.headline,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: 0,
  },
  headlineSm: {
    fontFamily: fonts.headline,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: 0,
  },
  titleLg: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: 0,
  },
  titleMd: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: 0,
  },
  titleSm: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  bodyLg: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0,
  },
  bodyMd: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
    letterSpacing: 0,
  },
  bodySm: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    letterSpacing: 0.1,
  },
  labelLg: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.1,
  },
  labelMd: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
  },
  labelSm: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.25,
  },
  monoMd: {
    fontFamily: fonts.monoMedium,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0,
  },
  monoSm: {
    fontFamily: fonts.mono,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0,
  },
} as const;

export const spacing = {
  gutterXs: 4,
  gutterSm: 8,
  gutterMd: 12,
  gutterLg: 16,
  cardPad: 24,
  section: 32,
  pageMargin: 24,
} as const;

export const radii = {
  sm: 4,
  default: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const shadows = {
  card: {
    shadowColor: '#1F1B17',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  overlay: {
    shadowColor: '#1F1B17',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 8,
  },
  toast: {
    shadowColor: '#1F1B17',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 6,
  },
} as const;
