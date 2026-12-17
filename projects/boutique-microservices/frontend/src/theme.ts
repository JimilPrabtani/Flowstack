import { createTheme } from '@mui/material/styles';

/**
 * ATELIER LUXURY EDITORIAL THEME
 * Built from UI/UX Pro Max tokens:
 * Warm gallery alabaster (#FAFAF9), deep charcoal ink (#1C1917),
 * warm limestone surfaces (#F2F0EC), and burnished gold accent (#A16207).
 * Display serif (Cormorant) paired with geometric UI sans (Montserrat).
 */

export const palette = {
  ink: '#1C1917',
  muted: '#57534E',
  faint: '#78716C',
  paper: '#FAFAF9',
  card: '#FFFFFF',
  surface: '#F2F0EC',
  surfaceStrong: '#E7E4DC',
  line: '#D6D3D1',
  accent: '#A16207',
  accentHover: '#854D0E',
  accentSoft: 'rgba(161, 98, 7, 0.10)',
  sale: '#B91C1C',
} as const;

export const displayFont = [
  '"Cormorant"',
  'Georgia',
  '"Times New Roman"',
  'serif',
].join(', ');

const bodyFont = [
  '"Montserrat"',
  '-apple-system',
  'BlinkMacSystemFont',
  '"Segoe UI"',
  'sans-serif',
].join(', ');

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: palette.ink, contrastText: '#FFFFFF' },
    secondary: { main: palette.accent, contrastText: '#FFFFFF' },
    background: { default: palette.paper, paper: palette.card },
    text: { primary: palette.ink, secondary: palette.muted },
    divider: palette.line,
    error: { main: palette.sale },
    success: { main: '#15803D' },
  },

  shape: { borderRadius: 2 },

  typography: {
    fontFamily: bodyFont,
    fontSize: 16,
    h1: {
      fontFamily: displayFont,
      fontWeight: 500,
      fontSize: 'clamp(2.85rem, 6vw, 5.1rem)',
      lineHeight: 0.98,
      letterSpacing: '-0.025em',
    },
    h2: {
      fontFamily: displayFont,
      fontWeight: 500,
      fontSize: 'clamp(2rem, 3.8vw, 3.1rem)',
      lineHeight: 1.06,
      letterSpacing: '-0.02em',
    },
    h3: {
      fontFamily: displayFont,
      fontWeight: 600,
      fontSize: '1.5rem',
      lineHeight: 1.2,
      letterSpacing: '-0.01em',
    },
    h4: {
      fontWeight: 600,
      fontSize: '1.05rem',
      lineHeight: 1.35,
      letterSpacing: '0.01em',
    },
    subtitle1: { fontWeight: 600, fontSize: '0.98rem', lineHeight: 1.45 },
    subtitle2: { fontWeight: 600, fontSize: '0.88rem', lineHeight: 1.45, letterSpacing: '0.02em' },
    body1: { fontSize: '0.975rem', lineHeight: 1.68 },
    body2: { fontSize: '0.9rem', lineHeight: 1.6 },
    button: {
      fontWeight: 600,
      fontSize: '0.85rem',
      textTransform: 'none',
      letterSpacing: '0.03em',
    },
    caption: { fontSize: '0.8rem', lineHeight: 1.5, letterSpacing: '0.04em' },
  },

  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: palette.paper,
          color: palette.ink,
          fontFamily: bodyFont,
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
        },
        '::selection': { backgroundColor: palette.ink, color: '#FFFFFF' },
        ':focus-visible': {
          outline: `2px solid ${palette.ink}`,
          outlineOffset: 2,
        },
        a: { color: 'inherit' },
        '.MuiOutlinedInput-notchedOutline legend': { fontSize: '0.875rem' },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true, disableRipple: true },
      styleOverrides: {
        root: {
          borderRadius: 2,
          padding: '0.7rem 1.55rem',
          minHeight: 44,
          cursor: 'pointer',
          transition:
            'background-color 200ms ease, color 200ms ease, border-color 200ms ease, transform 140ms ease',
          '&:active': { transform: 'translateY(1px)' },
        },
        containedPrimary: {
          backgroundColor: palette.ink,
          color: '#FFFFFF',
          '&:hover': { backgroundColor: '#292524' },
        },
        containedSecondary: {
          backgroundColor: palette.accent,
          color: '#FFFFFF',
          '&:hover': { backgroundColor: palette.accentHover },
        },
        outlined: {
          borderColor: palette.ink,
          color: palette.ink,
          '&:hover': { backgroundColor: palette.ink, color: '#FFFFFF' },
        },
        text: {
          '&:hover': { backgroundColor: palette.surface },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 2,
          minWidth: 44,
          minHeight: 44,
          cursor: 'pointer',
          transition: 'background-color 180ms ease, transform 140ms ease, color 180ms ease',
          '&:hover': { backgroundColor: palette.surface },
          '&:active': { transform: 'scale(0.94)' },
        },
        sizeSmall: { minWidth: 44, minHeight: 44 },
      },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          backgroundColor: palette.card,
          borderRadius: 2,
          boxShadow: 'none',
          backgroundImage: 'none',
        },
      },
    },
    MuiPaper: {
      styleOverrides: { root: { backgroundImage: 'none' } },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 2,
            backgroundColor: palette.card,
            '& fieldset': { borderColor: palette.line },
            '&:hover fieldset': { borderColor: palette.faint },
            '&.Mui-focused fieldset': { borderColor: palette.ink, borderWidth: 1 },
          },
          '& .MuiInputLabel-root.Mui-focused': { color: palette.ink },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 2, fontWeight: 500 },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: { backgroundImage: 'none', backgroundColor: palette.paper },
      },
    },
    MuiAccordion: {
      styleOverrides: {
        root: {
          borderBottom: 'none',
          boxShadow: 'none',
          backgroundImage: 'none',
          '&:before': { display: 'none' },
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: {
          fontSize: '0.95rem',
          '&.MuiInputLabel-shrink': { fontSize: '0.85rem' },
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: { textTransform: 'none', fontWeight: 600, minHeight: 48 },
      },
    },
  },
});

export default theme;
