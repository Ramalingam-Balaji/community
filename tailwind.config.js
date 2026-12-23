/** @type {import('tailwindcss').Config} */
// Same colour tokens as the EatProtein website (proteinclub/tailwind.config.js).
const c = (v) => `rgb(var(--${v}) / <alpha-value>)`;
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ['"Manrope"', "ui-sans-serif", "system-ui", "Segoe UI", "sans-serif"] },
      colors: {
        theme: {
          primary: c("theme-primary"),
          "primary-hover": c("theme-primary-hover"),
          "primary-dark": c("theme-primary-dark"),
          "primary-deep": c("theme-primary-deep"),
          "primary-bright": c("theme-primary-bright"),
          accent: c("theme-accent"),
          "accent-hover": c("theme-accent-hover"),
          "accent-gold": c("theme-accent-gold"),
          "accent-soft": c("theme-accent-soft"),
          "accent-border": c("theme-accent-border"),
          sparkle: c("theme-sparkle"),
          "sparkle-soft": c("theme-sparkle-soft"),
          "sparkle-border": c("theme-sparkle-border"),
          surface: c("theme-surface"),
          "surface-alt": c("theme-surface-alt"),
          border: c("theme-border"),
          "border-strong": c("theme-border-strong"),
          ink: c("theme-text"),
          "ink-muted": c("theme-text-muted"),
          page: c("theme-page"),
        },
      },
      boxShadow: { card: "0 1px 2px rgba(16,40,38,.04), 0 4px 16px rgba(16,40,38,.05)" },
    },
  },
  plugins: [],
};
