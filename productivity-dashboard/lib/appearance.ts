/** Color themes and background patterns for the Appearance settings. */

export const PRESETS = [
  { key: "linen", name: "Linen", bg: "#f7f5f1", accent: "#5f8a6c" },
  { key: "blush", name: "Blush", bg: "#fbf0f2", accent: "#c0556d" },
  { key: "lavender", name: "Lavender", bg: "#f4f1fb", accent: "#7a5fc0" },
  { key: "sky", name: "Sky", bg: "#eef4fa", accent: "#3f78ad" },
  { key: "peach", name: "Peach", bg: "#fdf2e9", accent: "#c4703a" },
  { key: "mint", name: "Mint", bg: "#edf7f2", accent: "#2f8a68" },
  { key: "butter", name: "Butter", bg: "#fcf8e6", accent: "#a8801c" },
  { key: "stone", name: "Stone", bg: "#f1f1f0", accent: "#4b5563" },
] as const;

export const PATTERNS = [
  { key: "none", name: "None" },
  { key: "dots", name: "Dots" },
  { key: "hearts", name: "Hearts" },
  { key: "stars", name: "Stars" },
] as const;

/** Heading + body font pairings. `cardTitles` puts the heading font on card titles too. */
export const FONTS = [
  { key: "classic", name: "Classic", heading: "--ff-playfair", body: "--ff-inter", weight: 400, cardTitles: false },
  { key: "clean", name: "Clean", heading: "--ff-poppins", body: "--ff-inter", weight: 500, cardTitles: true },
  { key: "rounded", name: "Soft", heading: "--ff-nunito", body: "--ff-nunito", weight: 800, cardTitles: true },
  { key: "bubbly", name: "Bubbly", heading: "--ff-fredoka", body: "--ff-nunito", weight: 600, cardTitles: true },
  { key: "groovy", name: "Groovy", heading: "--ff-shrikhand", body: "--ff-quicksand", weight: 400, cardTitles: true },
  { key: "retro", name: "Retro", heading: "--ff-righteous", body: "--ff-dmsans", weight: 400, cardTitles: true },
] as const;

const HEX = /^#[0-9a-f]{6}$/i;
const IMAGE = /^\/api\/image\/(background|banner)\?v=\d+$/;

export type DarkMode = "off" | "on" | "auto" | "evening";
export type Appearance = { bg: string; accent: string; pattern: string; font: string; bgImage: string; fade: number; dark?: DarkMode };

export function resolveAppearance(s: Record<string, string | undefined>): Appearance {
  const preset = PRESETS.find((p) => p.key === s.theme) ?? PRESETS[0];
  return {
    bg: HEX.test(s.bg_color ?? "") ? s.bg_color! : preset.bg,
    accent: HEX.test(s.accent_color ?? "") ? s.accent_color! : preset.accent,
    pattern: PATTERNS.some((p) => p.key === s.pattern) ? s.pattern! : "none",
    font: FONTS.some((f) => f.key === s.font) ? s.font! : "classic",
    bgImage: IMAGE.test(s.bg_image ?? "") ? s.bg_image! : "",
    fade: Math.min(90, Math.max(0, Number(s.bg_fade ?? 40) || 0)),
    dark: (["off", "on", "auto", "evening"].includes(s.dark_mode ?? "") ? s.dark_mode : "off") as DarkMode,
  };
}

/** A small tiling SVG in the accent color, as a CSS url(). */
export function patternUrl(pattern: string, accent: string): string {
  const c = encodeURIComponent(accent);
  const svg: Record<string, string> = {
    dots: `<svg xmlns='http://www.w3.org/2000/svg' width='22' height='22'><circle cx='3' cy='3' r='1.4' fill='${c}' fill-opacity='0.22'/></svg>`,
    hearts: `<svg xmlns='http://www.w3.org/2000/svg' width='56' height='56'><path d='M14 19c-4-3-7-5.5-7-8.6C7 8.5 8.5 7 10.3 7c1.5 0 2.7.8 3.7 2.1C15 7.8 16.2 7 17.7 7 19.5 7 21 8.5 21 10.4c0 3.1-3 5.6-7 8.6z' fill='${c}' fill-opacity='0.16'/><path d='M42 47c-3-2.2-5-4-5-6.2 0-1.4 1.1-2.5 2.4-2.5 1.1 0 2 .6 2.6 1.5.6-.9 1.5-1.5 2.6-1.5 1.3 0 2.4 1.1 2.4 2.5 0 2.2-2 4-5 6.2z' fill='${c}' fill-opacity='0.12'/></svg>`,
    stars: `<svg xmlns='http://www.w3.org/2000/svg' width='60' height='60'><path d='M15 8l1.6 4.1 4.4.3-3.4 2.8 1.1 4.3L15 17.1l-3.7 2.4 1.1-4.3L9 12.4l4.4-.3z' fill='${c}' fill-opacity='0.16'/><circle cx='45' cy='42' r='1.6' fill='${c}' fill-opacity='0.2'/><circle cx='38' cy='14' r='1' fill='${c}' fill-opacity='0.2'/><circle cx='12' cy='46' r='1.1' fill='${c}' fill-opacity='0.18'/></svg>`,
  };
  return svg[pattern] ? `url("data:image/svg+xml,${svg[pattern]}")` : "none";
}

/** CSS custom properties for the whole page. */
export function appearanceCss(a: Appearance): string {
  const f = FONTS.find((x) => x.key === a.font) ?? FONTS[0];
  return `:root{--bg:${a.bg};--accent:${a.accent};--pattern:${a.bgImage ? "none" : patternUrl(a.pattern, a.accent)};` +
    `--bg-image:${a.bgImage ? `url("${a.bgImage}")` : "none"};--bg-fade:${a.fade}%;` +
    `--font-heading:var(${f.heading});--font-body:var(${f.body});--heading-weight:${f.weight};` +
    `--font-card:${f.cardTitles ? `var(${f.heading})` : `var(${f.body})`};--card-weight:${f.cardTitles ? f.weight : 600};}`;
}

/**
 * Inline script (runs before the page paints) that sets data-dark on <html>.
 * "evening" uses the viewer's own clock: dark from 7 PM to 7 AM. Re-checks every few minutes.
 */
export function darkModeScript(mode: DarkMode): string {
  return `(function(){var m=${JSON.stringify(mode)};function a(){var h=new Date().getHours();` +
    `var d=m==="on"||(m==="evening"&&(h>=19||h<7))||(m==="auto"&&window.matchMedia("(prefers-color-scheme: dark)").matches);` +
    `document.documentElement.toggleAttribute("data-dark",d);}window.__applyDark=function(x){m=x;a();};a();` +
    `if(!window.__darkTimer){window.__darkTimer=setInterval(a,300000);` +
    `window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",a);}})();`;
}
