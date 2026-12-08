import { Fragment, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { caseStudies, type CaseStudyData, type CaseStudySection, type ContentBlock } from "@/data/case-studies";
import { GridBackground } from "@/components/portfolio/grid-background";
import { StarField } from "@/components/portfolio/star-field";
import { PillButton, ScrubIn, ScrubWords } from "@/components/portfolio/home-motion";
import { ScrollContainerContext, useScrollProgress } from "@/components/portfolio/scroll-container";
import { CaseStudyVideo } from "@/components/portfolio/case-study/media";
import { EditorialBlock } from "@/components/portfolio/case-study/editorial-blocks";
import { editorialTone, isProseBlock, PROSE, type EditorialTone } from "@/components/portfolio/case-study/editorial-tone";

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

type EditorialCaseStudyProps = {
  study: CaseStudyData;
  isDark: boolean;
  onClose: () => void;
  onOpenCaseStudy?: (slug: string) => void;
};

/* ── Hero ─────────────────────────────────────────────────────────────────── */

/** Each word of the title rises out of its own line box, the way Home's hero opens. */
function RisingTitle({ text, className }: { text: string; className: string }) {
  const reduceMotion = useReducedMotion();
  const words = text.split(" ");
  return (
    <h1 className={className}>
      {words.map((word, index) => (
        <Fragment key={`${word}-${index}`}>
          <span className="-mb-[0.1em] inline-block overflow-hidden pb-[0.1em] align-bottom">
            <motion.span
              className="inline-block"
              initial={reduceMotion ? false : { y: "105%" }}
              animate={{ y: "0%" }}
              transition={{ duration: 1.05, ease: EASE_OUT, delay: 0.12 + index * 0.07 }}
            >
              {word}
            </motion.span>
          </span>
          {/* The space sits outside the clipped box, or the inline-block swallows it. */}
          {index < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </h1>
  );
}

/** The walkthrough sits a little inset and grows to full width as it scrolls up into view. */
function GrowingVideo({ study, tone }: { study: CaseStudyData; tone: EditorialTone }) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScrollProgress(ref, ["start end", "start 30%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.9, 1]);
  if (!study.demoVideo) return null;
  return (
    <motion.div ref={ref} style={reduceMotion ? undefined : { scale }} className="origin-top">
      <CaseStudyVideo src={study.demoVideo} poster={study.demoPoster} isDark={tone.isDark} accent={tone.accent} neutral />
    </motion.div>
  );
}

function Hero({ study, tone }: { study: CaseStudyData; tone: EditorialTone }) {
  const reduceMotion = useReducedMotion();
  const fadeUp = (delay: number) =>
    reduceMotion
      ? {}
      : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, ease: EASE_OUT, delay } };

  // XARISS repeats its headline numbers in its overview, so they're shown there once; CPI's only live here.
  const showStats = study.stats.length > 0 && !study.sections.some((section) => section.blocks.some((block) => block.type === "exec-summary"));

  const meta = [
    { label: "Role", value: study.role },
    { label: "Timeline", value: study.timeline },
    { label: "Tools", value: study.tools },
    { label: "Deliverable", value: study.deliverable },
  ];

  return (
    <header className="pt-14 sm:pt-24">
      <RisingTitle
        text={study.title}
        className={cn("max-w-[15ch] text-balance text-[clamp(2.75rem,6.6vw,6rem)] font-medium leading-[0.98] tracking-[-0.04em]", tone.strong)}
      />
      <motion.p {...fadeUp(0.5)} className={cn("mt-8 max-w-[40rem] text-pretty text-[clamp(1.15rem,1.6vw,1.375rem)] leading-[1.55]", tone.body)}>
        {study.subtitle}
      </motion.p>

      {showStats && (
        <motion.dl {...fadeUp(0.6)} className={cn("mt-14 grid grid-cols-2 gap-x-8 gap-y-8", study.stats.length >= 4 ? "sm:grid-cols-4" : "sm:grid-cols-3")}>
          {study.stats.map((stat) => (
            <div key={stat.label} className={cn("flex flex-col border-t pt-5", tone.rule)}>
              <dt className={cn("order-last mt-3 text-[15px] leading-[1.4]", tone.muted)}>{stat.label}</dt>
              <dd className={cn("whitespace-nowrap text-[clamp(2.25rem,4.2vw,3.5rem)] font-medium leading-none tracking-[-0.04em] tabular-nums", tone.strong)}>
                {stat.value}
              </dd>
            </div>
          ))}
        </motion.dl>
      )}

      <motion.dl {...fadeUp(0.7)} className={cn("grid grid-cols-2 gap-x-8 gap-y-7 lg:grid-cols-4", showStats ? "mt-12" : "mt-14")}>
        {meta.map((item) => (
          <div key={item.label} className={cn("flex flex-col border-t pt-4", tone.rule)}>
            <dt className={cn("text-[14px]", tone.muted)}>{item.label}</dt>
            <dd className={cn("mt-1.5 text-[16px] leading-[1.4]", tone.strong)}>{item.value}</dd>
          </div>
        ))}
      </motion.dl>

      <div className="mt-16 sm:mt-20">
        <GrowingVideo study={study} tone={tone} />
      </div>

      <ScrubIn className="mt-10" distance={40}>
        <div className={cn("w-full overflow-hidden rounded-2xl border", tone.rule)}>
          <img src={study.coverImage} alt={`${study.title} cover`} decoding="async" className="w-full object-cover" />
        </div>
      </ScrubIn>
    </header>
  );
}

/* ── Wayfinding ───────────────────────────────────────────────────────────── */

type NavGroup = { label: string | null; items: CaseStudySection[] };

/** Studies with chapters (CPI) group their sections; flat studies (XARISS) come back as one untitled group. */
function groupSections(sections: CaseStudySection[]): NavGroup[] {
  const groups: NavGroup[] = [];
  sections.forEach((section) => {
    const label = section.isAppendix ? null : section.group ?? null;
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(section);
    else groups.push({ label, items: [section] });
  });
  return groups;
}

type NavProps = {
  sections: CaseStudySection[];
  numbers: Record<string, string>;
  activeId: string;
  tone: EditorialTone;
  onJump: (id: string) => void;
};

function NavItem({ section, number, active, tone, onJump, size }: { section: CaseStudySection; number: string; active: boolean; tone: EditorialTone; onJump: (id: string) => void; size: "rail" | "sheet" }) {
  return (
    <button
      type="button"
      onClick={() => onJump(section.id)}
      aria-current={active ? "location" : undefined}
      className={cn(
        "group flex w-full items-baseline gap-3 rounded-sm text-left transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2",
        tone.isDark ? "focus-visible:ring-white/40" : "focus-visible:ring-slate-900/30",
        size === "rail" ? "py-1.5 text-[14px]" : "min-h-11 items-center text-[15px]",
        active ? cn("font-medium", tone.strong) : cn(size === "rail" ? tone.muted : tone.body, tone.isDark ? "hover:text-white" : "hover:text-slate-950"),
      )}
    >
      <span aria-hidden="true" className={cn("w-5 shrink-0 tabular-nums transition-colors duration-300", size === "rail" ? "text-[12px]" : "text-[13px]", active ? tone.accentText : tone.muted)}>
        {number}
      </span>
      <span className="relative">
        {section.shortTitle}
        {size === "rail" && (
          <span
            aria-hidden="true"
            className={cn(
              "absolute -bottom-0.5 left-0 h-px w-full origin-left transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
              active ? "scale-x-100" : "scale-x-0",
            )}
            style={{ background: tone.accent }}
          />
        )}
      </span>
    </button>
  );
}

function ContentsRail({ sections, numbers, activeId, behanceUrl, tone, onJump }: NavProps & { behanceUrl: string }) {
  const reduceMotion = useReducedMotion();
  const groups = groupSections(sections);
  const activeGroup = groups.find((group) => group.items.some((item) => item.id === activeId));

  return (
    <nav aria-label="Case study sections" className="sticky top-10 max-h-[calc(100vh-10rem)] overflow-y-auto">
      {groups.map((group, index) => {
        // In a chaptered study only the chapter being read lists its sections; the others fold to their title.
        const open = !group.label || group === activeGroup;
        return (
          <div key={group.label ?? `flat-${index}`} className={cn(group.label && index > 0 && "mt-3")}>
            {group.label && (
              <button
                type="button"
                onClick={() => onJump(group.items[0].id)}
                className={cn(
                  "flex w-full items-center justify-between rounded-sm py-1.5 text-left text-[13px] font-medium transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2",
                  tone.isDark ? "focus-visible:ring-white/40" : "focus-visible:ring-slate-900/30",
                  group === activeGroup ? tone.strong : cn(tone.muted, tone.isDark ? "hover:text-white" : "hover:text-slate-950"),
                )}
              >
                {group.label}
                <span className={cn("text-[12px] font-normal tabular-nums", tone.muted)}>
                  <span className="sr-only">, </span>
                  {group.items.length}
                  <span className="sr-only"> sections</span>
                </span>
              </button>
            )}
            <motion.ol
              initial={false}
              animate={open ? { height: "auto", opacity: 1 } : { height: 0, opacity: 0 }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.35, ease: EASE_OUT }}
              className={cn("overflow-hidden", group.label && "pl-1")}
              aria-hidden={open ? undefined : true}
            >
              {group.items.map((section) => (
                <li key={section.id}>
                  <NavItem section={section} number={numbers[section.id]} active={section.id === activeId} tone={tone} onJump={onJump} size="rail" />
                </li>
              ))}
            </motion.ol>
          </div>
        );
      })}
      <a
        href={behanceUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          "group mt-8 inline-flex items-center gap-1.5 border-t pt-5 text-[14px] transition-colors duration-300",
          tone.rule,
          tone.muted,
          tone.isDark ? "hover:text-white" : "hover:text-slate-950",
        )}
      >
        View on Behance
        <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </a>
    </nav>
  );
}

/** On phones the contents fold into one bar: where you are, and a list that opens beneath it. */
function ContentsBar({ sections, numbers, activeId, tone, onJump }: NavProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const active = sections.find((section) => section.id === activeId) ?? sections[0];
  const groups = groupSections(sections);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onPointer = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className={cn("relative z-20 border-b lg:hidden", tone.rule, tone.isDark ? "bg-[#1c1c32]/90 backdrop-blur-md" : "bg-[#eef3ff]/90 backdrop-blur-md")}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="case-study-contents"
        className="flex min-h-12 w-full items-center gap-3 px-6 text-left text-[15px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset sm:px-10"
      >
        <span className={cn("text-[13px] tabular-nums", tone.accentText)}>{active ? numbers[active.id] : ""}</span>
        <span className={cn("min-w-0 flex-1 truncate font-medium", tone.strong)}>{active?.shortTitle}</span>
        <span className={cn("text-[14px]", tone.muted)}>Contents</span>
        <ChevronDown aria-hidden="true" className={cn("h-4 w-4 transition-transform duration-300", tone.muted, open && "rotate-180")} />
      </button>
      {open && (
        <div
          id="case-study-contents"
          className={cn(
            "absolute inset-x-0 top-full max-h-[65vh] overflow-y-auto overscroll-contain border-b px-6 pb-3 pt-1 shadow-[0_16px_32px_-12px_rgba(0,0,0,0.35)] sm:px-10",
            tone.rule,
            tone.isDark ? "bg-[#1c1c32]" : "bg-[#f3f6ff]",
          )}
        >
          {groups.map((group, index) => (
            <div key={group.label ?? `flat-${index}`}>
              {group.label && <p className={cn("pb-1 pt-4 text-[13px] font-medium", tone.muted)}>{group.label}</p>}
              <ol>
                {group.items.map((section) => (
                  <li key={section.id}>
                    <NavItem
                      section={section}
                      number={numbers[section.id]}
                      active={section.id === activeId}
                      tone={tone}
                      onJump={(id) => {
                        setOpen(false);
                        onJump(id);
                      }}
                      size="sheet"
                    />
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Sections ─────────────────────────────────────────────────────────────── */

function SectionHeading({ section, tone, id }: { section: CaseStudySection; tone: EditorialTone; id: string }) {
  // One coral Caveat word on the page, where the data already marks an accent.
  const accentPart = section.titleParts?.find((part) => part.accent);
  const accentWord = accentPart?.text.trim().split(" ").pop();
  return (
    <h2
      id={id}
      className={cn(
        "text-balance font-medium tracking-[-0.03em]",
        section.isAppendix ? "text-[clamp(1.75rem,2.8vw,2.25rem)] leading-[1.1]" : "text-[clamp(2.25rem,4.2vw,3.5rem)] leading-[1.04]",
        tone.strong,
      )}
    >
      <ScrubWords
        text={section.title}
        from={0}
        lift
        offset={["start 96%", "start 66%"]}
        accent={
          accentWord
            ? { word: accentWord, className: cn("font-['Caveat'] text-[1.2em] font-semibold leading-none tracking-normal", tone.accentText) }
            : undefined
        }
      />
    </h2>
  );
}

/** Consecutive reflections sit side by side in a grid; every other block stands alone. */
function runs(blocks: ContentBlock[]): ContentBlock[][] {
  const out: ContentBlock[][] = [];
  blocks.forEach((block) => {
    const last = out[out.length - 1];
    if (last && block.type === "reflection" && last[0].type === "reflection") last.push(block);
    else out.push([block]);
  });
  return out;
}

function Section({
  section,
  tone,
  registerRef,
}: {
  section: CaseStudySection;
  tone: EditorialTone;
  registerRef: (el: HTMLElement | null) => void;
}) {
  const screenTotal = section.blocks.filter((block) => block.type === "screen").length;
  return (
    <section
      id={section.id}
      ref={registerRef}
      aria-labelledby={`${section.id}-title`}
      className={cn("scroll-mt-10", section.isAppendix ? cn("mt-32 border-t pt-16 sm:mt-40", tone.rule) : "pt-28 first:pt-24 sm:pt-40 sm:first:pt-32")}
    >
      <SectionHeading section={section} tone={tone} id={`${section.id}-title`} />
      {runs(section.blocks).map((run, index, all) => {
        const previous = all[index - 1]?.[all[index - 1].length - 1];
        const block = run[0];
        const close = previous && ((isProseBlock(previous) && isProseBlock(block)) || previous.type === "heading");
        const afterScreen = previous?.type === "screen" && (block.type === "screen" || block.type === "heading");
        return (
          <ScrubIn
            key={index}
            distance={28}
            offset={["start 100%", "start 78%"]}
            className={cn(index === 0 ? "mt-10 sm:mt-12" : close ? "mt-5" : afterScreen ? "mt-28 sm:mt-36" : "mt-16 sm:mt-20")}
          >
            {run.length > 1 ? (
              <div className="grid gap-x-12 gap-y-14 lg:grid-cols-2">
                {run.map((item, i) => (
                  <EditorialBlock key={i} block={item} tone={tone} screenTotal={screenTotal} inGrid />
                ))}
              </div>
            ) : (
              <EditorialBlock block={block} tone={tone} screenTotal={screenTotal} />
            )}
          </ScrubIn>
        );
      })}
    </section>
  );
}

/* ── The page ─────────────────────────────────────────────────────────────── */

export function EditorialCaseStudy({ study, isDark, onClose, onOpenCaseStudy }: EditorialCaseStudyProps) {
  const tone = editorialTone(isDark);
  const containerRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const [activeId, setActiveId] = useState(study.sections[0]?.id ?? "");
  const { scrollYProgress } = useScroll({ container: containerRef });

  // Numbered by position, so the contents always count 01, 02, 03… whatever the data says; the appendix gets a +.
  const numbers: Record<string, string> = {};
  study.sections.filter((section) => !section.isAppendix).forEach((section, i) => {
    numbers[section.id] = String(i + 1).padStart(2, "0");
  });
  study.sections.filter((section) => section.isAppendix).forEach((section) => {
    numbers[section.id] = "+";
  });

  const index = caseStudies.findIndex((entry) => entry.slug === study.slug);
  const next = caseStudies[(index + 1) % caseStudies.length];

  // The section being read is the last one whose top has passed the upper third of the panel.
  // Measured on scroll rather than by crossing events, so a long jump still lands on the right entry.
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return undefined;
    // Nine rectangle reads per scroll event is cheap, and it stays right even when frames are throttled.
    const measure = () => {
      const line = root.getBoundingClientRect().top + root.clientHeight * 0.3;
      const atEnd = root.scrollTop + root.clientHeight >= root.scrollHeight - 4;
      let current = study.sections[0]?.id ?? "";
      for (const section of study.sections) {
        const el = sectionRefs.current[section.id];
        if (el && el.getBoundingClientRect().top <= line) current = section.id;
      }
      if (atEnd) current = study.sections[study.sections.length - 1]?.id ?? current;
      setActiveId(current);
    };
    measure();
    root.addEventListener("scroll", measure, { passive: true });
    return () => root.removeEventListener("scroll", measure);
  }, [study]);

  function jumpTo(id: string) {
    const el = sectionRefs.current[id];
    const container = containerRef.current;
    if (!el || !container) return;
    const top = el.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - 24;
    container.scrollTo({ top, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className={cn("fixed inset-0 z-20 flex flex-col", tone.strong)}
    >
      {/* The same sky as Home, dimmed so the reading column stays calm over it. */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0",
          isDark ? "bg-gradient-to-b from-[#1a1a2e] via-[#252541] to-[#2d2d4a]" : "bg-gradient-to-b from-[#edf4ff] via-[#e4ebff] to-[#f6f1ff]",
        )}
      >
        <GridBackground isDark={isDark} />
        <StarField isDark={isDark} />
        <div className="absolute inset-0" style={{ background: isDark ? "rgba(26,26,46,0.5)" : "rgba(238,244,255,0.55)" }} />
      </div>

      <header className={cn("relative z-30 flex h-14 shrink-0 items-center justify-between border-b px-4 sm:px-8", tone.rule, isDark ? "bg-[#1a1a2e]/80 backdrop-blur-md" : "bg-white/70 backdrop-blur-md")}>
        <button
          type="button"
          onClick={onClose}
          className={cn("group flex min-h-11 items-center gap-2 rounded-sm px-2 text-[14px] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2", tone.body, isDark ? "hover:text-white focus-visible:ring-white/40" : "hover:text-slate-950 focus-visible:ring-slate-900/30")}
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
          Back to Work
        </button>
        <p className={cn("hidden text-[14px] font-medium sm:block", tone.strong)}>{study.title.split(" ")[0]}</p>
        <a
          href={study.behanceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn("group flex min-h-11 items-center gap-1.5 rounded-sm px-2 text-[14px] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2", tone.muted, isDark ? "hover:text-white focus-visible:ring-white/40" : "hover:text-slate-950 focus-visible:ring-slate-900/30")}
        >
          Behance
          <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </a>
        {/* How far through the story you are. */}
        <motion.span aria-hidden="true" className="absolute inset-x-0 -bottom-px h-[2px] origin-left" style={{ scaleX: scrollYProgress, background: tone.accent }} />
      </header>

      <ContentsBar sections={study.sections} numbers={numbers} activeId={activeId} tone={tone} onJump={jumpTo} />

      <div ref={containerRef} className="relative z-10 flex-1 overflow-y-auto overscroll-contain">
        <ScrollContainerContext.Provider value={containerRef}>
          <div className="mx-auto w-full max-w-[84rem] px-6 pb-44 sm:px-10">
            <Hero study={study} tone={tone} />

            <div className="lg:grid lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-16 xl:grid-cols-[12rem_minmax(0,1fr)] xl:gap-24">
              <div className="hidden pt-32 lg:block">
                <ContentsRail sections={study.sections} numbers={numbers} activeId={activeId} behanceUrl={study.behanceUrl} tone={tone} onJump={jumpTo} />
              </div>

              <main className="min-w-0">
                {study.sections.map((section) => (
                  <Section
                    key={section.id}
                    section={section}
                    tone={tone}
                    registerRef={(el) => {
                      sectionRefs.current[section.id] = el;
                    }}
                  />
                ))}

                {next && next.slug !== study.slug && onOpenCaseStudy && (
                  <ScrubIn className="mt-36 sm:mt-44">
                    <button
                      type="button"
                      onClick={() => onOpenCaseStudy(next.slug)}
                      className={cn(
                        "group block w-full rounded-sm border-t pt-10 text-left focus-visible:outline-none focus-visible:ring-2",
                        tone.rule,
                        isDark ? "focus-visible:ring-white/40" : "focus-visible:ring-slate-900/30",
                      )}
                    >
                      <span className={cn("block text-[clamp(1.05rem,1.4vw,1.2rem)]", tone.muted)}>Next case study</span>
                      <span className="mt-4 flex items-end justify-between gap-6">
                        <span className={cn("text-balance text-[clamp(2.5rem,6vw,5rem)] font-medium leading-[0.98] tracking-[-0.04em] transition-colors duration-500", tone.strong, isDark ? "group-hover:text-(--brand)" : "group-hover:text-(--brand-ink)")}>
                          {next.title}
                        </span>
                        <ArrowRight aria-hidden="true" className="mb-2 h-8 w-8 shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-2 sm:h-10 sm:w-10" />
                      </span>
                      <span className={cn("mt-6 block max-w-[40rem]", PROSE, tone.body)}>{next.subtitle}</span>
                    </button>
                  </ScrubIn>
                )}

                <div className={cn("mt-20 flex flex-wrap items-center gap-3 border-t pt-8", tone.rule)}>
                  <PillButton isDark={isDark} variant="outline" onClick={onClose}>
                    Back to Work
                  </PillButton>
                  <PillButton isDark={isDark} variant="outline" icon={ArrowUpRight} arrow="diagonal" href={study.behanceUrl} external>
                    View the full project on Behance
                  </PillButton>
                </div>
              </main>
            </div>
          </div>
        </ScrollContainerContext.Provider>
      </div>
    </motion.div>
  );
}
