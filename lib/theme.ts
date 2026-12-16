// Central place for brand theming. Colors below are a neutral placeholder
// palette — swap these hex values (and add a real logo under /public) for
// Software Finder's actual brand colors/logo once available. Everything in
// the UI reads from here so a rebrand is a one-file change.
export const theme = {
  brand: {
    primary: "#2563eb", // placeholder — replace with Software Finder primary
    primaryDark: "#1d4ed8",
    accent: "#0ea5e9",
  },
  status: {
    success: "#16a34a",
    warning: "#d97706",
    danger: "#dc2626",
    neutral: "#6b7280",
  },
  logo: {
    // Replace with the real logo path once brand assets are available,
    // e.g. "/software-finder-logo.svg"
    src: null as string | null,
    alt: "Software Finder",
  },
};
