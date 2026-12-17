// Central place for brand theming. Colors below are Software Finder's real
// brand colors, extracted directly from their live site CSS. Everything in
// the UI reads from here so a rebrand is a one-file change.
export const theme = {
  brand: {
    primary: "#072929", // deep teal — sidebar bg, headings, primary text
    primaryDark: "#10292D",
    accent: "#B1FA63", // lime — active states, key CTAs, positive indicators
    accentSecondary: "#FE7733", // orange — warnings, secondary actions
    supportingDark: "#2F2B3D",
  },
  neutral: {
    bgLight: "#F7F9F5",
    bgLighter: "#F4F2F0",
    border: "#E6E6E6",
    borderStrong: "#E0E0E0",
    borderDashed: "#C1C1C1",
  },
  status: {
    success: "#5f9132",
    warning: "#FE7733",
    danger: "#dc2626",
    neutral: "#6b7280",
  },
  logo: {
    // Saved locally (public/sf-logo.svg) from Software Finder's real CDN
    // asset — its native fills are lime (#B1FA63) + white, so it already
    // reads well on the dark sidebar without any color-stripping filter.
    src: "/sf-logo.svg",
    alt: "Software Finder",
  },
};
