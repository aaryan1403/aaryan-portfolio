import type { ContentBlock } from "@/data/case-studies";

/* The case study's palette is Home's: white or slate ink, hairline rules, and one warm accent.
   The accent darkens in light mode so small text on the pale sky still clears 4.5:1. */
export function editorialTone(isDark: boolean) {
  return {
    isDark,
    strong: isDark ? "text-white" : "text-slate-950",
    body: isDark ? "text-white/[0.78]" : "text-slate-700",
    muted: isDark ? "text-white/[0.58]" : "text-slate-500",
    rule: isDark ? "border-white/[0.12]" : "border-slate-900/10",
    ruleBg: isDark ? "bg-white/[0.12]" : "bg-slate-900/10",
    accent: isDark ? "var(--brand)" : "var(--brand-ink)",
    accentText: isDark ? "text-(--brand)" : "text-(--brand-ink)",
    second: isDark ? "#c4b5fd" : "#6d28d9",
  };
}

export type EditorialTone = ReturnType<typeof editorialTone>;

/** The reading measure: about 70 characters of body text. */
export const MEASURE = "max-w-[40rem]";

export const PROSE = "text-pretty text-[1.0625rem] leading-[1.75] sm:text-[1.125rem]";
export const LEDE = "text-pretty text-[clamp(1.25rem,1.8vw,1.5rem)] leading-[1.5] tracking-[-0.01em]";
export const H3 = "text-balance text-[clamp(1.45rem,2.1vw,1.85rem)] font-medium leading-[1.15] tracking-[-0.02em]";

/** "WHY THIS UX WORKS" reads as a shout; set it in sentence case and keep the acronyms. */
export function sentenceCase(label: string) {
  const lower = label.toLowerCase();
  return (lower.charAt(0).toUpperCase() + lower.slice(1)).replace(/\b(ux|ui|kpi|ia)\b/g, (match) => match.toUpperCase());
}

/** Blocks that are plain running text sit close together; everything else gets room to breathe. */
export function isProseBlock(block: ContentBlock) {
  return block.type === "paragraph";
}
