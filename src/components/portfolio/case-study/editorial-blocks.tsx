import { Fragment, useRef, type ReactNode } from "react";
import { motion, useMotionTemplate, useReducedMotion, useTransform, type MotionValue } from "framer-motion";
import { Check, ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ContentBlock } from "@/data/case-studies";
import { ScrubIn, ScrubWord, ScrubWords } from "@/components/portfolio/home-motion";
import { useScrollProgress } from "@/components/portfolio/scroll-container";
import { ZoomableScreenshot } from "@/components/portfolio/case-study/media";
import { H3, LEDE, MEASURE, PROSE, sentenceCase, type EditorialTone } from "@/components/portfolio/case-study/editorial-tone";

type Block<T extends ContentBlock["type"]> = Extract<ContentBlock, { type: T }>;

/* ── Text ─────────────────────────────────────────────────────────────────── */

/** **bold** turns up the ink; _italic_ is spoken in the accent. */
export function RichText({ text, tone, boldClassName }: { text: string; tone: EditorialTone; boldClassName?: string }): ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|_[^_]+_)/g);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className={cn("font-semibold", boldClassName ?? tone.strong)}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("_") && part.endsWith("_") && part.length > 2) {
      return (
        <em key={index} className={tone.accentText}>
          {part.slice(1, -1)}
        </em>
      );
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

function Prose({ text, tone, className }: { text: string; tone: EditorialTone; className?: string }) {
  return (
    <p className={cn(MEASURE, PROSE, tone.body, className)}>
      <RichText text={text} tone={tone} />
    </p>
  );
}

/** A statement that lights up word by word as it crosses the reading zone; bold words land in the accent. */
function ScrubStatement({ text, tone, className }: { text: string; tone: EditorialTone; className?: string }) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScrollProgress(ref, ["start 88%", "start 40%"]);
  // Spaces are kept only where the text has them, so punctuation hugging a bold phrase ("70%,") stays attached.
  const words: { word: string; bold: boolean; gap: boolean }[] = [];
  text
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .forEach((part) => {
      const bold = part.startsWith("**") && part.endsWith("**");
      const body = bold ? part.slice(2, -2) : part;
      if (/^\s/.test(body) && words.length > 0) words[words.length - 1].gap = true;
      const pieces = body.split(/\s+/).filter(Boolean);
      pieces.forEach((word, i) => words.push({ word, bold, gap: i < pieces.length - 1 || /\s$/.test(body) }));
    });
  const boldClass = cn("font-semibold", tone.accentText);

  return (
    <p ref={ref} className={className}>
      {words.map(({ word, bold, gap }, index) => {
        const start = (index / words.length) * 0.85;
        return (
          <Fragment key={`${word}-${index}`}>
            {reduceMotion ? (
              <span className={bold ? boldClass : undefined}>{word}</span>
            ) : (
              <ScrubWord progress={scrollYProgress} range={[start, start + 0.15 + 0.85 / words.length]} from={0.18} lift={false} className={bold ? boldClass : undefined}>
                {word}
              </ScrubWord>
            )}
            {gap && index < words.length - 1 ? " " : null}
          </Fragment>
        );
      })}
    </p>
  );
}

/* ── Numbers ──────────────────────────────────────────────────────────────── */

/** Figures set like a ledger, the same way Built to Scale sets its numbers on Home. */
function Ledger({ items, tone, className }: { items: { value: string; label: string }[]; tone: EditorialTone; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-2 gap-x-8 gap-y-8", items.length >= 4 ? "sm:grid-cols-4" : "sm:grid-cols-3", className)}>
      {items.map((item) => (
        <div key={item.label} className={cn("flex flex-col border-t pt-5", tone.rule)}>
          <dt className={cn("order-last mt-3 text-[15px] leading-[1.4]", tone.muted)}>{item.label}</dt>
          <dd className={cn("whitespace-nowrap text-[clamp(2.25rem,4.2vw,3.5rem)] font-medium leading-none tracking-[-0.04em] tabular-nums", tone.strong)}>
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/* ── Process ──────────────────────────────────────────────────────────────── */

function PhaseDot({ progress, at, tone }: { progress: MotionValue<number>; at: number; tone: EditorialTone }) {
  const opacity = useTransform(progress, [Math.max(0, at - 0.04), at], [0, 1]);
  const scale = useTransform(progress, [Math.max(0, at - 0.04), at], [0.4, 1]);
  return (
    <span aria-hidden="true" className={cn("absolute left-[-0.3125rem] top-[0.5rem] h-2.5 w-2.5 rounded-full border-2", tone.isDark ? "border-[#2a2a46] bg-white/25" : "border-[#eaf0ff] bg-slate-900/20")}>
      <motion.span className="absolute inset-[-2px] rounded-full" style={{ background: tone.accent, opacity, scale }} />
    </span>
  );
}

/** Twelve phases as one line that fills in as you read down it. */
function PhaseTimeline({ items, tone }: { items: Block<"phases">["items"]; tone: EditorialTone }) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScrollProgress(ref, ["start 70%", "end 62%"]);
  const progress = reduceMotion ? null : scrollYProgress;

  return (
    <ol ref={ref} className="relative">
      {items.map((item, index) => (
        <li key={item.range} className="relative grid grid-cols-[3.25rem_minmax(0,1fr)] gap-x-6 sm:grid-cols-[4.5rem_minmax(0,1fr)] sm:gap-x-10">
          <span className={cn("pt-[0.1rem] text-right text-[15px] font-medium tabular-nums", tone.muted)}>
            <span className="sr-only">Phase </span>
            {item.range}
          </span>
          <div className={cn("relative border-l pb-9 pl-7 sm:pl-9", tone.rule, index === items.length - 1 && "border-transparent pb-0")}>
            {/* The accent line grows over the hairline as the reader passes each phase. */}
            {progress && index < items.length - 1 && (
              <PhaseSegment progress={progress} from={index / (items.length - 1)} to={(index + 1) / (items.length - 1)} tone={tone} />
            )}
            {progress ? (
              <PhaseDot progress={progress} at={index / (items.length - 1)} tone={tone} />
            ) : (
              <span aria-hidden="true" className="absolute left-[-0.3125rem] top-[0.5rem] h-2.5 w-2.5 rounded-full" style={{ background: tone.accent }} />
            )}
            <h4 className={cn("text-[1.125rem] font-medium leading-[1.35]", tone.strong)}>{item.stage}</h4>
            <p className={cn("mt-1.5 max-w-[36rem] text-[15.5px] leading-[1.65]", tone.body)}>{item.deliverable}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function PhaseSegment({ progress, from, to, tone }: { progress: MotionValue<number>; from: number; to: number; tone: EditorialTone }) {
  const scaleY = useTransform(progress, [from, to], [0, 1]);
  return (
    <motion.span
      aria-hidden="true"
      className="absolute bottom-0 left-[-1px] top-[0.75rem] w-px origin-top"
      style={{ background: tone.accent, scaleY }}
    />
  );
}

/* ── Research ─────────────────────────────────────────────────────────────── */

function ResearchGoals({ goals, tone }: { goals: Block<"research-goals">["goals"]; tone: EditorialTone }) {
  return (
    <div>
      <h3 className={cn(H3, tone.strong)}>Research goals</h3>
      <ol className={cn("mt-8", MEASURE)}>
        {goals.map((goal) => (
          <li key={goal.id} className={cn("grid grid-cols-[2.75rem_minmax(0,1fr)] border-t py-4", tone.rule)}>
            <span className={cn("pt-[0.15rem] text-[15px] font-medium tabular-nums", tone.accentText)}>{goal.id}</span>
            <span className={cn("text-[1.0625rem] leading-[1.6]", tone.body)}>{goal.text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function ResearchQuestions({ rows, tone }: { rows: Block<"research-questions">["rows"]; tone: EditorialTone }) {
  const roles = Array.from(new Set(rows.map((row) => row.role)));
  const typeColor = (type: string) => (type === "GENERATIVE" ? tone.accent : tone.second);

  return (
    <div>
      <h3 className={cn(H3, tone.strong)}>Research questions</h3>
      <p className={cn("mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[14px]", tone.muted)}>
        {(["GENERATIVE", "EVALUATIVE"] as const).map((type) => (
          <span key={type} className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: typeColor(type) }} />
            {sentenceCase(type)}
          </span>
        ))}
      </p>
      <div className="mt-8 grid gap-x-12 gap-y-12 lg:grid-cols-2">
        {roles.map((role) => (
          <div key={role}>
            <h4 className={cn("text-[1.0625rem] font-medium", tone.strong)}>Asked to {role}s</h4>
            <ul className="mt-4">
              {rows
                .filter((row) => row.role === role)
                .map((row) => (
                  <li key={row.question} className={cn("border-t py-4", tone.rule)}>
                    <p className={cn("text-[1.0625rem] leading-[1.5]", tone.strong)}>{row.question}</p>
                    <p className="mt-1.5 inline-flex items-center gap-2 text-[13.5px] font-medium" style={{ color: typeColor(row.questionType) }}>
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: typeColor(row.questionType) }} />
                      {sentenceCase(row.questionType)}
                    </p>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

function SuccessMetrics({ rows, tone }: { rows: Block<"success-metrics">["rows"]; tone: EditorialTone }) {
  const head = cn("pb-3 text-left text-[14px] font-medium", tone.muted);
  return (
    <div>
      <h3 className={cn(H3, tone.strong)}>Success metrics</h3>

      <table className="mt-8 hidden w-full border-collapse sm:table">
        <thead>
          <tr>
            <th scope="col" className={head}>Metric</th>
            <th scope="col" className={head}>Baseline</th>
            <th scope="col" className={head}>Target</th>
            <th scope="col" className={cn(head, "text-right")}>Outcome</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.metric} className={cn("border-t", tone.rule)}>
              <th scope="row" className={cn("py-5 pr-6 text-left text-[1.0625rem] font-medium", tone.strong)}>{row.metric}</th>
              <td className={cn("py-5 pr-6 text-[15.5px]", tone.muted)}>{row.baseline}</td>
              <td className={cn("py-5 pr-6 text-[15.5px] tabular-nums", tone.body)}>{row.target}</td>
              <td className={cn("whitespace-nowrap py-5 text-right text-[1.75rem] font-medium leading-none tracking-[-0.03em] tabular-nums", tone.accentText)}>{row.outcome}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="mt-6 sm:hidden">
        {rows.map((row) => (
          <li key={row.metric} className={cn("border-t py-5", tone.rule)}>
            <div className="flex items-baseline justify-between gap-4">
              <p className={cn("text-[1.0625rem] font-medium", tone.strong)}>{row.metric}</p>
              <p className={cn("whitespace-nowrap text-[1.6rem] font-medium leading-none tracking-[-0.03em] tabular-nums", tone.accentText)}>
                <span className="sr-only">Outcome </span>
                {row.outcome}
              </p>
            </div>
            <p className={cn("mt-2 text-[14.5px]", tone.muted)}>
              Baseline: {row.baseline} · Target: {row.target}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ── Ideation: three directions go in, the two that failed dim and strike out as you read ── */

function IdeaColumn({
  card,
  progress,
  still,
  tone,
}: {
  card: Block<"ideation-cards">["cards"][number];
  progress: MotionValue<number>;
  /** Reduced motion: show the verdict already reached. */
  still: boolean;
  tone: EditorialTone;
}) {
  const rejected = card.status === "rejected";
  const dim = useTransform(progress, [0, 1], [1, rejected ? 0.62 : 1]);
  const strike = useTransform(progress, [0, 1], [0, 1]);
  const strikeEnd = tone.isDark ? "rgba(255,255,255,0.75)" : "rgba(15,23,42,0.6)";
  const strikeColor = useTransform(progress, [0.2, 1], [tone.isDark ? "rgba(255,255,255,0)" : "rgba(15,23,42,0)", strikeEnd]);

  return (
    <motion.article
      className={cn("relative border-t pt-6", tone.rule)}
      style={still ? { opacity: rejected ? 0.62 : 1 } : { opacity: dim }}
    >
      {!rejected && (
        <motion.span
          aria-hidden="true"
          className="absolute -top-px left-0 h-[2px] w-full origin-left"
          style={{ background: tone.accent, scaleX: still ? 1 : strike }}
        />
      )}
      <p className={cn("flex items-center gap-1.5 text-[13.5px] font-medium", rejected ? tone.muted : tone.accentText)}>
        {rejected ? <X className="h-3.5 w-3.5" aria-hidden="true" /> : <Check className="h-3.5 w-3.5" aria-hidden="true" />}
        {rejected ? "Rejected" : "Selected"}
      </p>
      {/* A line-through whose colour fades in strikes the failed ideas, and it survives the title wrapping. */}
      <motion.h4
        className={cn("mt-3 text-[1.25rem] font-medium leading-[1.3]", tone.strong)}
        style={
          rejected
            ? { textDecorationLine: "line-through", textDecorationThickness: "1.5px", textDecorationColor: still ? strikeEnd : strikeColor }
            : undefined
        }
      >
        {card.title}
      </motion.h4>
      <p className={cn("mt-3 text-[15.5px] leading-[1.65]", tone.body)}>{card.description}</p>
    </motion.article>
  );
}

function Ideation({ block, tone }: { block: Block<"ideation-cards">; tone: EditorialTone }) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScrollProgress(ref, ["start 75%", "start 30%"]);

  return (
    <div>
      <h3 className={cn(H3, tone.strong)}>Ideation</h3>
      <Prose text={block.openingLine} tone={tone} className="mt-6" />
      <div ref={ref} className="mt-12 grid gap-10 lg:grid-cols-3 lg:gap-8">
        {block.cards.map((card) => (
          <IdeaColumn key={card.title} card={card} progress={scrollYProgress} still={Boolean(reduceMotion)} tone={tone} />
        ))}
      </div>
      <Prose text={block.closingLine} tone={tone} className="mt-12" />
    </div>
  );
}

/* ── People ───────────────────────────────────────────────────────────────── */

function Persona({ persona, tone, wide = false }: { persona: Block<"rich-persona">; tone: EditorialTone; wide?: boolean }) {
  const list = (title: string, items: string[]) => (
    <div>
      <h4 className={cn("text-[15px] font-medium", tone.strong)}>{title}</h4>
      <ul className="mt-3">
        {items.map((item) => (
          <li key={item} className={cn("border-t py-3 text-[15.5px] leading-[1.55]", tone.rule, tone.body)}>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <article className={cn("border-t pt-8", tone.rule, wide && "lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-14")}>
      <div>
      <header className="flex items-center gap-4">
        {persona.avatarPhoto ? (
          <img src={persona.avatarPhoto} alt="" loading="lazy" decoding="async" className="h-14 w-14 shrink-0 rounded-full object-cover" />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-lg font-medium"
            style={{ background: persona.avatarColor, color: persona.avatarTextColor }}
          >
            {persona.initial}
          </span>
        )}
        <div className="min-w-0">
          <h3 className={cn("text-[1.5rem] font-medium leading-[1.15] tracking-[-0.02em]", tone.strong)}>{persona.name}</h3>
          <p className={cn("mt-1 text-[15px]", tone.body)}>
            {persona.role} · {persona.company}
          </p>
          <p className={cn("text-[14px]", tone.muted)}>{persona.location}</p>
        </div>
      </header>

      <blockquote className={cn("mt-8 text-balance text-[clamp(1.3rem,1.9vw,1.6rem)] font-medium leading-[1.35] tracking-[-0.015em]", tone.strong)}>
        <span className={tone.accentText}>“</span>
        {persona.quote}
        <span className={tone.accentText}>”</span>
      </blockquote>
      </div>

      <div>
      <div className={cn("grid gap-8 sm:grid-cols-2", wide ? "mt-10 lg:mt-0" : "mt-10")}>
        {list("Goals", persona.goals)}
        {list("Pain points", persona.painPoints)}
      </div>

      <div className="mt-8">
        <h4 className={cn("text-[15px] font-medium", tone.strong)}>Behaviour</h4>
        <p className={cn("mt-2 text-[15.5px] leading-[1.65]", tone.body)}>{persona.behaviour}</p>
      </div>
      </div>
    </article>
  );
}

/* ── Screens ──────────────────────────────────────────────────────────────── */

/** The screenshot opens out of a rounded inset as it scrolls in. */
function ClipReveal({ children, tone }: { children: ReactNode; tone: EditorialTone }) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScrollProgress(ref, ["start 98%", "start 45%"]);
  const inset = useTransform(scrollYProgress, [0, 1], [7, 0]);
  const clipPath = useMotionTemplate`inset(${inset}% ${inset}% ${inset}% ${inset}% round 18px)`;
  return (
    <motion.div
      ref={ref}
      className={cn("overflow-hidden rounded-[18px] border", tone.rule)}
      style={reduceMotion ? undefined : { clipPath }}
    >
      {children}
    </motion.div>
  );
}

function Screen({ block, total, tone }: { block: Block<"screen">; total: number; tone: EditorialTone }) {
  return (
    <article>
      <p className={cn("text-[14px] font-medium tabular-nums", tone.muted)}>
        Screen {Number(block.number)} of {total}
      </p>
      <h3 className={cn("mt-2 text-balance text-[clamp(1.75rem,3vw,2.5rem)] font-medium leading-[1.1] tracking-[-0.025em]", tone.strong)}>
        {block.title}
      </h3>
      <p className={cn(MEASURE, LEDE, "mt-4", tone.body)}>
        <span className={tone.muted}>Primary question: </span>
        {block.question}
      </p>

      {block.image && (
        <div className="mt-10">
          <ClipReveal tone={tone}>
            <ZoomableScreenshot
              src={block.image}
              alt={`${block.title} screen`}
              className="rounded-none"
              ringClassName={tone.isDark ? "focus-visible:ring-(--brand)" : "focus-visible:ring-(--brand-ink)"}
            />
          </ClipReveal>
        </div>
      )}

      <div className="mt-10">
        <h4 className={cn("text-[15px] font-medium", tone.strong)}>{sentenceCase(block.decisionsHeading ?? "Key decisions")}</h4>
        <div className="mt-4 grid gap-x-10 sm:grid-cols-2">
          {block.decisions.map((decision) => (
            <p key={decision} className={cn("border-t py-4 text-[15.5px] leading-[1.7]", tone.rule, tone.body)}>
              {decision}
            </p>
          ))}
        </div>
      </div>
    </article>
  );
}

/* ── Decisions, reflection, appendix ─────────────────────────────────────── */

function Decision({ block, tone }: { block: Block<"decision">; tone: EditorialTone }) {
  return (
    <article className={cn("grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-4 border-t pt-8 sm:grid-cols-[5rem_minmax(0,1fr)] sm:gap-x-6", tone.rule)}>
      <span aria-hidden="true" className={cn("text-[clamp(2rem,3.2vw,2.75rem)] font-medium leading-[0.9] tracking-[-0.04em] tabular-nums", tone.accentText)}>
        {block.number}
      </span>
      <div>
        <h3 className={cn("text-balance text-[clamp(1.3rem,1.9vw,1.6rem)] font-medium leading-[1.2] tracking-[-0.02em]", tone.strong)}>
          <span className="sr-only">Decision {block.number}: </span>
          {block.title}
        </h3>
        <p className={cn(MEASURE, PROSE, "mt-4", tone.body)}>{block.body}</p>
      </div>
    </article>
  );
}

function Reflection({ block, tone, inGrid = false }: { block: Block<"reflection">; tone: EditorialTone; inGrid?: boolean }) {
  return (
    <div>
      <h3 className={cn(inGrid ? "text-[1.3rem] font-medium leading-[1.2] tracking-[-0.015em]" : H3, tone.strong)}>{block.heading}</h3>
      <ol className={cn(inGrid ? "mt-5" : "mt-8", !inGrid && MEASURE)}>
        {block.items.map((item, index) => (
          <li key={item} className={cn("grid grid-cols-[2.25rem_minmax(0,1fr)] border-t py-5", tone.rule)}>
            <span className={cn("pt-[0.2rem] text-[15px] font-medium tabular-nums", tone.accentText)}>{index + 1}</span>
            <span className={cn(inGrid ? "text-pretty text-[15.5px] leading-[1.7]" : PROSE, tone.body)}>{item}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Appendix({ block, tone }: { block: Block<"appendix-blocks">; tone: EditorialTone }) {
  return (
    <div>
      <Prose text={block.intro} tone={tone} />
      <div className={cn("mt-8 border-b", MEASURE, tone.rule)}>
        {block.items.map((item) => (
          <details key={item.number} className={cn("group border-t", tone.rule)}>
            <summary
              className={cn(
                "flex min-h-14 cursor-pointer list-none items-center gap-4 py-4 [&::-webkit-details-marker]:hidden",
                "rounded-sm focus-visible:outline-none focus-visible:ring-2",
                tone.isDark ? "focus-visible:ring-white/40" : "focus-visible:ring-slate-900/30",
              )}
            >
              <span className={cn("w-7 shrink-0 text-[14px] font-medium tabular-nums", tone.muted)}>{item.number}</span>
              <span className={cn("flex-1 text-[1.125rem] font-medium", tone.strong)}>{item.title}</span>
              <ChevronDown aria-hidden="true" className={cn("h-4 w-4 shrink-0 transition-transform duration-300 group-open:rotate-180", tone.muted)} />
            </summary>
            <div className="space-y-4 pb-7 pl-11">
              {item.paragraphs.map((paragraph) => (
                <p key={paragraph} className={cn("text-[15.5px] leading-[1.7]", tone.body)}>
                  <RichText text={paragraph} tone={tone} />
                </p>
              ))}
              <p className={cn("text-[15px] leading-[1.65]", tone.muted)}>
                <span className={cn("font-medium", tone.strong)}>Why it's not in the case study: </span>
                {item.why}
              </p>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}


/* ── Blocks the CPI story adds ───────────────────────────────────────────── */

/** A note set apart on a faint tint, the one boxed element in the reading column. */
function Callout({ text, tone }: { text: string; tone: EditorialTone }) {
  return (
    <aside
      className={cn(
        MEASURE,
        "rounded-2xl border px-6 py-6 sm:px-8 sm:py-7",
        tone.isDark ? "border-white/10 bg-white/[0.045]" : "border-slate-900/8 bg-white/65",
      )}
    >
      <p className={cn("text-pretty text-[1.125rem] leading-[1.65] sm:text-[1.1875rem]", tone.strong)}>
        <RichText text={text} tone={tone} />
      </p>
    </aside>
  );
}

function Figure({ block, tone }: { block: Block<"image">; tone: EditorialTone }) {
  return (
    <figure>
      <ClipReveal tone={tone}>
        <ZoomableScreenshot
          src={block.src}
          alt={block.alt}
          className="rounded-none"
          ringClassName={tone.isDark ? "focus-visible:ring-(--brand)" : "focus-visible:ring-(--brand-ink)"}
        />
      </ClipReveal>
      {block.caption && <figcaption className={cn("mt-4 text-[14px]", tone.muted)}>{block.caption}</figcaption>}
    </figure>
  );
}

/** Skills read as a list, not as chips: chips look like buttons. */
function RoleList({ tags, tone }: { tags: string[]; tone: EditorialTone }) {
  return (
    <ul className="grid grid-cols-2 gap-x-8 sm:grid-cols-3 lg:grid-cols-4">
      {tags.map((tag) => (
        <li key={tag} className={cn("border-t py-3.5 text-[15.5px]", tone.rule, tone.body)}>
          {tag}
        </li>
      ))}
    </ul>
  );
}

function StepRule({ progress, from, to, tone, still }: { progress: MotionValue<number>; from: number; to: number; tone: EditorialTone; still: boolean }) {
  const scaleX = useTransform(progress, [from, to], [0, 1]);
  return (
    <motion.span
      aria-hidden="true"
      className="absolute -top-px left-0 h-[2px] w-full origin-left"
      style={{ background: tone.accent, scaleX: still ? 1 : scaleX }}
    />
  );
}

/** A sequence read left to right; each step's rule fills in turn as the row scrolls through. */
function ProcessSteps({ steps, tone }: { steps: Block<"process-steps">["steps"]; tone: EditorialTone }) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScrollProgress(ref, ["start 85%", "end 55%"]);
  return (
    <ol ref={ref} className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-5">
      {steps.map((step, index) => (
        <li key={step.label} className={cn("relative border-t pt-5", tone.rule)}>
          <StepRule progress={scrollYProgress} from={index / steps.length} to={(index + 1) / steps.length} tone={tone} still={Boolean(reduceMotion)} />
          <span className={cn("text-[14px] font-medium tabular-nums", tone.accentText)}>{index + 1}</span>
          <h4 className={cn("mt-2 text-[1.125rem] font-medium leading-[1.3]", tone.strong)}>{step.label}</h4>
          {step.description && <p className={cn("mt-2 text-[15px] leading-[1.6]", tone.body)}>{step.description}</p>}
          {step.subItems && (
            <ul className="mt-3 space-y-1.5">
              {step.subItems.map((item) => (
                <li key={item} className={cn("text-[15px] leading-[1.5]", tone.body)}>
                  {item}
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );
}

function ShareSegment({ progress, width, color, start }: { progress: MotionValue<number>; width: number; color: string; start: number }) {
  const scaleX = useTransform(progress, [start, start + 0.35], [0, 1]);
  return <motion.span className="h-full origin-left" style={{ width: `${width}%`, background: color, scaleX }} />;
}

/** Three weights that add to 100%, drawn as one bar split by share rather than three separate rings. */
function ShareBar({ items, tone }: { items: Block<"donut-stats">["items"]; tone: EditorialTone }) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScrollProgress(ref, ["start 85%", "start 45%"]);
  const colors = [tone.accent, tone.second, tone.isDark ? "rgba(255,255,255,0.55)" : "rgba(15,23,42,0.45)"];

  return (
    <div ref={ref}>
      <div aria-hidden="true" className={cn("flex h-3 gap-1 overflow-hidden rounded-full", tone.isDark ? "bg-white/[0.06]" : "bg-slate-900/[0.06]")}>
        {items.map((item, index) =>
          reduceMotion ? (
            <span key={item.label} className="h-full" style={{ width: `${item.percentage}%`, background: colors[index % colors.length] }} />
          ) : (
            <ShareSegment key={item.label} progress={scrollYProgress} width={item.percentage} color={colors[index % colors.length]} start={index * 0.2} />
          ),
        )}
      </div>
      <dl className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-3">
        {items.map((item, index) => (
          <div key={item.label} className="flex flex-col">
            <dt className={cn("order-2 mt-3 inline-flex items-center gap-2 text-[1.0625rem] font-medium", tone.strong)}>
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ background: colors[index % colors.length] }} />
              {item.label}
            </dt>
            <dd className={cn("order-1 text-[clamp(2.25rem,4vw,3.25rem)] font-medium leading-none tracking-[-0.04em] tabular-nums", tone.strong)}>
              {item.percentage}%
            </dd>
            <dd className={cn("order-3 mt-2 text-[15px] leading-[1.6]", tone.body)}>{item.description}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Tensions({ items, tone }: { items: Block<"tensions">["items"]; tone: EditorialTone }) {
  return (
    <ul className="grid gap-x-12 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item.title} className={cn("border-t py-6", tone.rule)}>
          <h4 className={cn("text-balance text-[1.2rem] font-medium leading-[1.3]", tone.strong)}>{item.title}</h4>
          <p className={cn("mt-2.5 text-[15.5px] leading-[1.7]", tone.body)}>{item.desc}</p>
        </li>
      ))}
    </ul>
  );
}

/** Each style set in the product's own face (Urbanist for CPI, Poppins for YIF), at the top of its size range. */
function TypeScale({ items, tone }: { items: Block<"type-scale">["items"]; tone: EditorialTone }) {
  return (
    <div>
      <h3 className={cn(H3, tone.strong)}>Type scale</h3>
      <ol className="mt-8">
        {items.map((item) => {
          // The top of the range ("32–40px" → 40), floored at 13px so the smallest styles stay legible here.
          const px = Number(item.size.match(/\d+/g)?.pop() ?? 16);
          return (
            <li key={item.name} className={cn("grid items-baseline gap-x-8 gap-y-2 border-t py-5 sm:grid-cols-[minmax(0,1fr)_14rem]", tone.rule)}>
              <p
                className={cn("min-w-0 truncate leading-[1.15]", tone.strong)}
                style={{ fontFamily: `${item.font}, 'Instrument Sans', sans-serif`, fontWeight: Number(item.weight), fontSize: `${Math.max(px, 13)}px` }}
              >
                {item.name}
              </p>
              <div className="text-[14px] leading-[1.5]">
                <p className={tone.strong}>
                  {item.font} · <span className="tabular-nums">{item.size}</span> · <span className="tabular-nums">{item.weight}</span>
                </p>
                <p className={tone.muted}>{item.usage}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function ColorSystem({ items, tone }: { items: Block<"color-system">["items"]; tone: EditorialTone }) {
  return (
    <div>
      <h3 className={cn(H3, tone.strong)}>Colour</h3>
      <ul className="mt-8 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.hex}>
            <span
              aria-hidden="true"
              className={cn("block h-20 rounded-xl border sm:h-24", tone.isDark ? "border-white/10" : "border-slate-900/8")}
              style={{ background: item.hex }}
            />
            <p className={cn("mt-4 text-[1.0625rem] font-medium", tone.strong)}>{item.name}</p>
            <p className={cn("mt-0.5 text-[14px]", tone.muted)}>
              {item.role} · <span className="font-mono text-[13px] uppercase">{item.hex}</span>
            </p>
            <p className={cn("mt-2 text-[15px] leading-[1.6]", tone.body)}>{item.usage}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The closing argument, one statement at a time, each lighting up as it is read. */
function ConclusionStatements({ items, tone }: { items: string[]; tone: EditorialTone }) {
  return (
    <ol>
      {items.map((item) => (
        <li key={item} className={cn("border-t py-8 first:border-t-0 first:pt-0", tone.rule)}>
          <ScrubStatement
            text={item}
            tone={tone}
            className={cn("max-w-[48rem] text-balance text-[clamp(1.5rem,2.7vw,2.25rem)] font-medium leading-[1.22] tracking-[-0.025em]", tone.strong)}
          />
        </li>
      ))}
    </ol>
  );
}

function LearningsGrid({ items, tone }: { items: Block<"learnings-grid">["items"]; tone: EditorialTone }) {
  return (
    <ol className="grid gap-x-12 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item.number} className={cn("border-t py-7", tone.rule)}>
          <span className={cn("text-[14px] font-medium tabular-nums", tone.accentText)}>{item.number}</span>
          <h4 className={cn("mt-2 text-[1.3rem] font-medium leading-[1.25] tracking-[-0.015em]", tone.strong)}>{item.label}</h4>
          <p className={cn("mt-3 text-[15.5px] leading-[1.7]", tone.body)}>{item.body}</p>
        </li>
      ))}
    </ol>
  );
}

/** The last word, set large in the text face. */
function ClosingQuote({ text, tone }: { text: string; tone: EditorialTone }) {
  return (
    <figure className="py-6 sm:py-10">
      <blockquote className={cn("max-w-[44rem] text-balance text-[clamp(1.9rem,3.6vw,2.9rem)] font-medium leading-[1.15] tracking-[-0.025em]", tone.strong)}>
        <span className={tone.accentText}>“</span>
        {text}
        <span className={tone.accentText}>”</span>
      </blockquote>
    </figure>
  );
}

/* ── YIF ──────────────────────────────────────────────────────────────────── */

const RING = { dark: "focus-visible:ring-(--brand)", light: "focus-visible:ring-(--brand-ink)" };

function GoalList({ items, tone }: { items: Block<"design-decisions">["items"]; tone: EditorialTone }) {
  return (
    <ol className="grid gap-x-10 md:grid-cols-3">
      {items.map((item, index) => (
        <li key={item.bold} className={cn("border-t pb-6 pt-5", tone.rule)}>
          <span className={cn("text-[14px] font-medium tabular-nums", tone.accentText)}>{String(index + 1).padStart(2, "0")}</span>
          <p className={cn("mt-3 text-pretty text-[1.1875rem] leading-[1.5] tracking-[-0.01em]", tone.body)}>
            <span className={cn("font-medium", tone.strong)}>{item.bold}</span> {item.body}
          </p>
        </li>
      ))}
    </ol>
  );
}

function GanttBar({ progress, at, phase, weeks, color, still }: { progress: MotionValue<number>; at: number; phase: Block<"gantt-timeline">["uxPhases"][number]; weeks: number; color: string; still: boolean }) {
  const scaleX = useTransform(progress, [at, at + 0.3], [0, 1]);
  return (
    <motion.span
      className="absolute inset-y-0 origin-left rounded-full"
      style={{ left: `${(phase.startWeek / weeks) * 100}%`, width: `${((phase.endWeek - phase.startWeek) / weeks) * 100}%`, background: color, scaleX: still ? 1 : scaleX }}
    />
  );
}

/** Twelve weeks on one ruler; each phase's bar draws itself in order as the chart scrolls through. */
function Gantt({ block, tone }: { block: Block<"gantt-timeline">; tone: EditorialTone }) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScrollProgress(ref, ["start 85%", "end 60%"]);
  const weeks = Array.from({ length: block.totalWeeks }, (_, i) => i + 1);
  const tracks = [
    { name: "UX Design", phases: block.uxPhases, color: tone.accent, offset: 0 },
    { name: "UI Design", phases: block.uiPhases, color: tone.second, offset: block.uxPhases.length },
  ];
  const total = block.uxPhases.length + block.uiPhases.length;
  const columns = "sm:grid-cols-[13rem_minmax(0,1fr)]";
  const gridLines = {
    backgroundImage: `repeating-linear-gradient(to right, ${tone.isDark ? "rgba(255,255,255,0.07)" : "rgba(15,23,42,0.07)"} 0 1px, transparent 1px calc(100% / ${block.totalWeeks}))`,
  };

  return (
    <div ref={ref}>
      <div aria-hidden="true" className={cn("hidden gap-x-6 sm:grid", columns)}>
        <span className={cn("text-[13px]", tone.muted)}>Week</span>
        <div className="grid" style={{ gridTemplateColumns: `repeat(${block.totalWeeks}, minmax(0, 1fr))` }}>
          {weeks.map((week) => (
            <span key={week} className={cn("pl-1 text-[13px] tabular-nums", tone.muted)}>
              {week}
            </span>
          ))}
        </div>
      </div>

      {tracks.map((track) => (
        <div key={track.name} className="mt-8 first:mt-5">
          <h4 className={cn("flex items-center gap-2 text-[15px] font-medium", tone.strong)}>
            <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: track.color }} />
            {track.name}
          </h4>
          <ol className="mt-3">
            {track.phases.map((phase, i) => (
              <li key={phase.label} className={cn("grid gap-x-6 gap-y-3 border-t py-4 sm:items-center", columns, tone.rule)}>
                <div>
                  <p className={cn("text-[1.0625rem] font-medium leading-[1.3]", tone.strong)}>
                    {phase.label}
                    <span className={cn("ml-2 text-[14px] font-normal tabular-nums", tone.muted)}>
                      Weeks {phase.startWeek + 1}–{phase.endWeek}
                    </span>
                  </p>
                  <p className={cn("mt-1 text-[14px] leading-[1.5]", tone.body)}>{phase.subItems.join(" · ")}</p>
                </div>
                <div aria-hidden="true" className="relative h-3 rounded-full sm:h-3.5" style={gridLines}>
                  <GanttBar
                    progress={scrollYProgress}
                    at={((track.offset + i) / total) * 0.7}
                    phase={phase}
                    weeks={block.totalWeeks}
                    color={track.color}
                    still={Boolean(reduceMotion)}
                  />
                </div>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

type MemberPersonaData = Block<"yif-persona">;

function MemberPersona({ persona, tone }: { persona: MemberPersonaData; tone: EditorialTone }) {
  const list = (title: string, items: string[]) => (
    <div>
      <h4 className={cn("text-[15px] font-medium", tone.strong)}>{title}</h4>
      <ul className="mt-3">
        {items.map((item) => (
          <li key={item} className={cn("border-t py-3 text-[15.5px] leading-[1.55]", tone.rule, tone.body)}>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <article className={cn("border-t pt-8 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-14", tone.rule)}>
      <div>
        <header className="flex items-center gap-4">
          {persona.avatarPhoto ? (
            <img src={persona.avatarPhoto} alt="" loading="lazy" decoding="async" className="h-14 w-14 shrink-0 rounded-full object-cover" />
          ) : (
            <span aria-hidden="true" className={cn("flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-lg font-medium", tone.isDark ? "bg-white/10" : "bg-slate-900/8", tone.strong)}>
              {persona.name.charAt(0)}
            </span>
          )}
          <div className="min-w-0">
            <h3 className={cn("text-[1.5rem] font-medium leading-[1.15] tracking-[-0.02em]", tone.strong)}>{persona.name}</h3>
            <p className={cn("mt-1 text-[15px]", tone.body)}>
              {persona.occupation} · Age {persona.age}
            </p>
            <p className={cn("text-[14px]", tone.muted)}>
              {persona.education} · {persona.location}
            </p>
          </div>
        </header>
        <p className={cn("mt-8 text-pretty text-[1.1875rem] leading-[1.6] tracking-[-0.005em]", tone.body)}>{persona.story}</p>
        <div className="mt-8">
          <h4 className={cn("text-[15px] font-medium", tone.accentText)}>Needs</h4>
          <p className={cn("mt-2 text-pretty text-[1.125rem] font-medium leading-[1.5]", tone.strong)}>{persona.needs}</p>
        </div>
      </div>

      <div className="mt-10 space-y-10 lg:mt-0">
        <div className="grid gap-8 sm:grid-cols-2">
          {list("Goals", persona.goals)}
          {list("Pain points", persona.painPoints)}
        </div>
        {persona.motivations && persona.motivations.length > 0 && list("Motivations", persona.motivations)}
      </div>
    </article>
  );
}

/** The portal's sitemap, as the classic layout drew it. */
const SITEMAP: { name: string; items: string[] }[] = [
  { name: "Profile", items: ["Name / Age / DOB", "Documents", "Status", "Department", "Achievements", "Salary Details", "Update Profile"] },
  { name: "Raise an Issue", items: ["Fill Survey"] },
  { name: "Calendar", items: ["Upcoming Events", "Holidays", "Available Leaves", "Apply for Leave"] },
  { name: "View Dept. Members", items: ["Name / Age / DOB / CD"] },
  { name: "Hall of Fame", items: [] },
  { name: "Open Positions", items: ["Send Applications"] },
];

/**
 * A real tree in HTML rather than a fixed-width drawing: on wide screens the six modules fan out in a row,
 * narrower ones read it as an indented outline, and nothing scrolls sideways.
 */
function Sitemap({ tone }: { tone: EditorialTone }) {
  const line = tone.isDark ? "bg-white/25" : "bg-slate-900/20";
  const node = cn(
    "inline-block rounded-lg border px-3.5 py-2 text-[15px] font-medium leading-tight",
    tone.isDark ? "border-white/15 bg-[#23233b]" : "border-slate-900/10 bg-white",
    tone.strong,
  );

  return (
    <figure aria-label="Portal sitemap">
      <div className="flex justify-center">
        <span className="rounded-lg px-4 py-2.5 text-[16px] font-semibold leading-tight" style={{ background: tone.accent, color: tone.isDark ? "#16162a" : "#ffffff" }}>
          Login Portal
        </span>
      </div>
      <span aria-hidden="true" className={cn("mx-auto block h-6 w-px", line)} />

      <div className="relative grid grid-cols-2 xl:mx-auto xl:max-w-[30rem]">
        <span aria-hidden="true" className={cn("absolute inset-x-1/4 top-0 h-px", line)} />
        <div className="flex flex-col items-center">
          <span aria-hidden="true" className={cn("h-5 w-px", line)} />
          <span className={node}>Login</span>
          <span aria-hidden="true" className={cn("h-6 w-px", line)} />
        </div>
        <div className="flex flex-col items-center">
          <span aria-hidden="true" className={cn("h-5 w-px", line)} />
          <span className={node}>Signout</span>
        </div>
      </div>

      <ul className="relative xl:grid xl:grid-cols-6 xl:gap-x-3">
        <li aria-hidden="true" className={cn("absolute inset-x-[calc(100%/12)] top-0 hidden h-px xl:block", line)} />
        {SITEMAP.map((module, index) => {
          const last = index === SITEMAP.length - 1;
          return (
            <li key={module.name} className={cn("relative pl-[calc(25%+1.25rem)] xl:flex xl:flex-col xl:items-center xl:pl-0 xl:pt-5 xl:text-center", !last && "pb-6 xl:pb-0")}>
              {/* Outline: a rail down from Login with a short branch to each module. */}
              <span aria-hidden="true" className={cn("absolute left-1/4 top-0 w-px xl:hidden", line, last ? "h-[1.2rem]" : "h-full")} />
              <span aria-hidden="true" className={cn("absolute left-1/4 top-[1.2rem] h-px w-5 xl:hidden", line)} />
              {/* Row: a stub up to the bus. */}
              <span aria-hidden="true" className={cn("absolute left-1/2 top-0 hidden h-5 w-px xl:block", line)} />
              <span className={node}>{module.name}</span>
              {module.items.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                  {module.items.map((item) => (
                    <li key={item} className={cn("text-[14px] leading-[1.4]", tone.body)}>
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </figure>
  );
}

function DesignLaws({ items, tone }: { items: Block<"design-laws">["items"]; tone: EditorialTone }) {
  return (
    <ol>
      {items.map((item, index) => (
        <li key={item.name} className={cn("grid gap-x-10 gap-y-5 border-t py-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]", tone.rule)}>
          <div>
            <span className={cn("text-[14px] font-medium tabular-nums", tone.accentText)}>{String(index + 1).padStart(2, "0")}</span>
            <h3 className={cn("mt-2 text-balance text-[clamp(1.3rem,1.9vw,1.6rem)] font-medium leading-[1.2] tracking-[-0.02em]", tone.strong)}>{item.name}</h3>
            <p className={cn("mt-3 text-pretty text-[1.0625rem] leading-[1.55]", tone.body)}>{item.concept}</p>
          </div>
          <div className="md:pt-8">
            <p className={cn("text-[14px] font-medium", tone.muted)}>Applied</p>
            <p className={cn("mt-2 text-pretty text-[15.5px] leading-[1.7]", tone.body)}>{item.implementation}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** The old page and the new portal side by side, each with what it lacked or gained. */
function BeforeAfter({ block, tone }: { block: Block<"before-after">; tone: EditorialTone }) {
  const side = (title: string, description: string, items: string[], image: string | undefined, after: boolean) => (
    <div>
      <h3 className={cn(H3, after ? tone.accentText : tone.strong)}>{title}</h3>
      <p className={cn("mt-2 text-[15px] leading-[1.5]", tone.muted)}>{description}</p>
      {image && (
        <div className="mt-6">
          <ClipReveal tone={tone}>
            <ZoomableScreenshot
              src={image}
              alt={`${title}: ${description}`}
              className="rounded-none"
              imageClassName="aspect-[4/3] object-top"
              ringClassName={tone.isDark ? RING.dark : RING.light}
            />
          </ClipReveal>
        </div>
      )}
      <ul className="mt-6">
        {items.map((item) => (
          <li key={item} className={cn("flex gap-3 border-t py-3.5 text-[15.5px] leading-[1.6]", tone.rule, tone.body)}>
            {after ? (
              <Check aria-hidden="true" className={cn("mt-1 h-4 w-4 shrink-0", tone.accentText)} />
            ) : (
              <X aria-hidden="true" className={cn("mt-1 h-4 w-4 shrink-0", tone.muted)} />
            )}
            {item}
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div className="grid gap-x-10 gap-y-20 xl:grid-cols-2">
      {side(block.beforeTitle, block.beforeDescription, block.beforeItems, block.beforeImage, false)}
      {side(block.afterTitle, block.afterDescription, block.afterItems, block.afterImage, true)}
    </div>
  );
}

/** A finished screen: its name, the screenshot, and what it shows. */
function Shot({ block, tone }: { block: Block<"placeholder-image">; tone: EditorialTone }) {
  if (!block.src) return null;
  return (
    <figure>
      <h3 className={cn("text-balance text-[clamp(1.3rem,1.9vw,1.6rem)] font-medium leading-[1.2] tracking-[-0.02em]", tone.strong)}>{block.label}</h3>
      <div className="mt-6">
        <ClipReveal tone={tone}>
          <ZoomableScreenshot
            src={block.src}
            alt={block.label}
            className="rounded-none"
            imageClassName="max-h-[52rem] object-top"
            ringClassName={tone.isDark ? RING.dark : RING.light}
          />
        </ClipReveal>
      </div>
      {block.caption && <figcaption className={cn(MEASURE, "mt-4 text-[15px] leading-[1.6]", tone.muted)}>{block.caption}</figcaption>}
    </figure>
  );
}

/** Superseded screens, kept small: a row of thumbnails that open full size, so the comparison is there without taking over. */
function EarlierScreens({ items, tone }: { items: Block<"earlier-screens">["items"]; tone: EditorialTone }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((item) => (
        <li key={item.label}>
          <div className={cn("overflow-hidden rounded-lg border", tone.rule)}>
            <ZoomableScreenshot
              src={item.image}
              alt={`Earlier version of the ${item.label}`}
              className="rounded-none"
              imageClassName="aspect-[16/10] object-top"
              ringClassName={tone.isDark ? RING.dark : RING.light}
              hint={false}
            />
          </div>
          <p className={cn("mt-2.5 text-[14px] leading-[1.4]", tone.muted)}>{item.label}</p>
        </li>
      ))}
    </ul>
  );
}

/* ── The block switch ─────────────────────────────────────────────────────── */

export function EditorialBlock({ block, tone, screenTotal, inGrid = false }: { block: ContentBlock; tone: EditorialTone; screenTotal: number; inGrid?: boolean }) {
  switch (block.type) {
    case "paragraph":
      return <Prose text={block.text} tone={tone} />;

    case "exec-summary":
      return (
        <div>
          {block.paragraphs.map((paragraph, index) => (
            <p key={paragraph} className={cn(MEASURE, index === 0 ? cn(LEDE, tone.strong) : cn(PROSE, tone.body, "mt-6"))}>
              <RichText text={paragraph} tone={tone} />
            </p>
          ))}
          <ScrubIn distance={32}>
            <Ledger items={block.metrics} tone={tone} className="mt-14" />
          </ScrubIn>
        </div>
      );

    case "foundation-statement":
      return (
        <div>
          <p className={cn("max-w-[46rem] text-balance text-[clamp(2rem,4.2vw,3.5rem)] font-medium leading-[1.06] tracking-[-0.035em]", tone.strong)}>
            <ScrubWords text={block.statement} from={0.14} offset={["start 90%", "start 55%"]} />
          </p>
          <p className={cn(MEASURE, LEDE, "mt-8", tone.body)}>
            <RichText text={block.body} tone={tone} />
          </p>
        </div>
      );

    case "research-block":
      return (
        <div>
          <Ledger items={block.stats} tone={tone} />
          <div className="mt-12 space-y-6">
            {block.paragraphs.map((paragraph) => (
              <Prose key={paragraph.text} text={paragraph.text} tone={tone} />
            ))}
          </div>
        </div>
      );

    case "problem-callout":
      return (
        <figure>
          <ScrubStatement
            text={block.text}
            tone={tone}
            className={cn("max-w-[48rem] text-balance text-[clamp(1.6rem,3vw,2.5rem)] font-medium leading-[1.22] tracking-[-0.025em]", tone.strong)}
          />
          <figcaption className={cn("mt-6 text-[14px] font-medium", tone.muted)}>{sentenceCase(block.overline)}</figcaption>
        </figure>
      );

    case "phases":
      return <PhaseTimeline items={block.items} tone={tone} />;

    case "research-goals":
      return <ResearchGoals goals={block.goals} tone={tone} />;

    case "research-questions":
      return <ResearchQuestions rows={block.rows} tone={tone} />;

    case "success-metrics":
      return <SuccessMetrics rows={block.rows} tone={tone} />;

    case "what-i-found":
      return (
        <div>
          <h3 className={cn(H3, tone.strong)}>What I found</h3>
          <p className={cn(MEASURE, LEDE, "mt-6", tone.body)}>
            <RichText text={block.text} tone={tone} />
          </p>
        </div>
      );

    case "ideation-cards":
      return <Ideation block={block} tone={tone} />;

    case "persona-pair":
      return (
        <div className="grid gap-16 lg:grid-cols-2 lg:gap-12">
          {block.personas.map((persona) => (
            <Persona key={persona.name} persona={persona} tone={tone} />
          ))}
        </div>
      );

    case "screen":
      return <Screen block={block} total={screenTotal} tone={tone} />;

    case "decision":
      return <Decision block={block} tone={tone} />;

    case "heading":
      return <h3 className={cn(H3, tone.strong)}>{block.text}</h3>;

    case "callout":
      return <Callout text={block.text} tone={tone} />;

    case "image":
      return <Figure block={block} tone={tone} />;

    case "role-tags":
      return <RoleList tags={block.tags} tone={tone} />;

    case "process-steps":
      return <ProcessSteps steps={block.steps} tone={tone} />;

    case "timeline-visual":
      return <PhaseTimeline items={block.items} tone={tone} />;

    case "donut-stats":
      return <ShareBar items={block.items} tone={tone} />;

    case "tensions":
      return <Tensions items={block.items} tone={tone} />;

    case "rich-persona":
      return <Persona persona={block} tone={tone} wide />;

    case "type-scale":
      return <TypeScale items={block.items} tone={tone} />;

    case "color-system":
      return <ColorSystem items={block.items} tone={tone} />;

    case "conclusion-statements":
      return <ConclusionStatements items={block.items} tone={tone} />;

    case "learnings-grid":
      return <LearningsGrid items={block.items} tone={tone} />;

    case "closing-quote":
      return <ClosingQuote text={block.text} tone={tone} />;

    case "stats-grid":
      return <Ledger items={block.items} tone={tone} />;

    case "reflection":
      return <Reflection block={block} tone={tone} inGrid={inGrid} />;

    case "appendix-blocks":
      return <Appendix block={block} tone={tone} />;

    case "design-decisions":
      return <GoalList items={block.items} tone={tone} />;

    case "gantt-timeline":
      return <Gantt block={block} tone={tone} />;

    case "process-phase-cards":
      return <ProcessSteps steps={block.items.map((item) => ({ label: item.title, subItems: item.bullets }))} tone={tone} />;

    case "yif-persona":
      return <MemberPersona persona={block} tone={tone} />;

    case "yif-persona-pair":
      return (
        <div className="space-y-20 sm:space-y-24">
          {block.personas.map((persona) => (
            <MemberPersona key={persona.name} persona={persona} tone={tone} />
          ))}
        </div>
      );

    case "ia-tree":
      return <Sitemap tone={tone} />;

    case "design-laws":
      return <DesignLaws items={block.items} tone={tone} />;

    case "before-after":
      return <BeforeAfter block={block} tone={tone} />;

    case "placeholder-image":
      return <Shot block={block} tone={tone} />;

    case "earlier-screens":
      return <EarlierScreens items={block.items} tone={tone} />;

    default:
      // Blocks no editorial study uses yet draw nothing rather than guess.
      return null;
  }
}
