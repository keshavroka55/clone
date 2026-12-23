// Same palette as the web app so both clients feel like one product.
export const colors = {
  bg: "#0F1412",
  surface: "#19211E",
  surfaceAlt: "#242F2A",
  border: "#2C3A34",
  text: "#F3F6F4",
  textMuted: "#A3B1AA",
  accent: "#1F8A5B",
  accentPressed: "#17704A",
  success: "#10B981",
  warning: "#F59E0B",
  danger: "#EF4444",
  purple: "#8B5CF6",
  overlay: "rgba(0,0,0,0.6)",
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 10, md: 14, lg: 18, pill: 999 } as const;
export const font = { xs: 12, sm: 14, md: 16, lg: 18, xl: 22, xxl: 28 } as const;

/** Minimum comfortable touch target (Android guideline is 48dp) */
export const TOUCH = 48;
