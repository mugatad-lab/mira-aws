// Jira's typography system
export const jiraTypography = {
  // Font Families
  fontFamily: {
    sans: [
      'Inter',
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      'Oxygen',
      'Ubuntu',
      'Cantarell',
      '"Fira Sans"',
      '"Droid Sans"',
      '"Helvetica Neue"',
      'sans-serif'
    ].join(', '),
    mono: [
      'SF Mono',
      'Monaco',
      '"Cascadia Code"',
      '"Roboto Mono"',
      'Consolas',
      '"Liberation Mono"',
      '"Courier New"',
      'monospace'
    ].join(', '),
  },

  // Font Sizes (in pixels)
  fontSize: {
    xs: '11px',      // 11px
    sm: '12px',      // 12px
    base: '14px',    // 14px
    lg: '16px',      // 16px
    xl: '18px',      // 18px
    '2xl': '20px',   // 20px
    '3xl': '24px',   // 24px
    '4xl': '28px',   // 28px
    '5xl': '32px',   // 32px
  },

  // Font Weights
  fontWeight: {
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },

  // Line Heights
  lineHeight: {
    none: 1,
    tight: 1.2,
    snug: 1.375,
    normal: 1.5,
    relaxed: 1.625,
    loose: 2,
  },

  // Letter Spacing
  letterSpacing: {
    tight: '-0.025em',
    normal: '0em',
    wide: '0.025em',
    wider: '0.05em',
    widest: '0.1em',
  },

  // Typography Scale
  scale: {
    // Headings
    h1: {
      fontSize: '32px',
      lineHeight: '40px',
      fontWeight: 600,
      letterSpacing: '-0.01em',
    },
    h2: {
      fontSize: '24px',
      lineHeight: '32px',
      fontWeight: 600,
      letterSpacing: '-0.01em',
    },
    h3: {
      fontSize: '20px',
      lineHeight: '28px',
      fontWeight: 600,
      letterSpacing: '0em',
    },
    h4: {
      fontSize: '16px',
      lineHeight: '24px',
      fontWeight: 600,
      letterSpacing: '0em',
    },
    h5: {
      fontSize: '14px',
      lineHeight: '20px',
      fontWeight: 600,
      letterSpacing: '0em',
    },
    h6: {
      fontSize: '12px',
      lineHeight: '16px',
      fontWeight: 600,
      letterSpacing: '0em',
    },

    // Body Text
    body: {
      large: {
        fontSize: '16px',
        lineHeight: '24px',
        fontWeight: 400,
        letterSpacing: '0em',
      },
      medium: {
        fontSize: '14px',
        lineHeight: '20px',
        fontWeight: 400,
        letterSpacing: '0em',
      },
      small: {
        fontSize: '12px',
        lineHeight: '16px',
        fontWeight: 400,
        letterSpacing: '0em',
      },
    },

    // UI Text
    ui: {
      large: {
        fontSize: '16px',
        lineHeight: '24px',
        fontWeight: 500,
        letterSpacing: '0em',
      },
      medium: {
        fontSize: '14px',
        lineHeight: '20px',
        fontWeight: 500,
        letterSpacing: '0em',
      },
      small: {
        fontSize: '12px',
        lineHeight: '16px',
        fontWeight: 500,
        letterSpacing: '0em',
      },
    },

    // Code
    code: {
      large: {
        fontSize: '16px',
        lineHeight: '24px',
        fontWeight: 400,
        letterSpacing: '0em',
        fontFamily: 'mono',
      },
      medium: {
        fontSize: '14px',
        lineHeight: '20px',
        fontWeight: 400,
        letterSpacing: '0em',
        fontFamily: 'mono',
      },
      small: {
        fontSize: '12px',
        lineHeight: '16px',
        fontWeight: 400,
        letterSpacing: '0em',
        fontFamily: 'mono',
      },
    },
  },
};

// Typography utility functions
export const getTypographyClass = (variant: keyof typeof jiraTypography.scale) => {
  const style = jiraTypography.scale[variant];
  
  // Handle nested objects (like body.large, ui.medium, etc.)
  if (typeof style === 'object' && 'fontSize' in style) {
    return {
      fontSize: style.fontSize,
      lineHeight: style.lineHeight,
      fontWeight: style.fontWeight,
      letterSpacing: style.letterSpacing,
      fontFamily: 'fontFamily' in style ? style.fontFamily : undefined,
    };
  }
  
  // Handle flat objects (like h1, h2, etc.)
  return style;
}; 