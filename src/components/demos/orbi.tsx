"use client";

import { Check, CheckCircle2, Globe, Smartphone, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { soft } from "@/components/landing/mocks";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { DemoShell, onColor, type Step } from "./shell";

type Issue = { id: string; error: string; where: string; count: number; people: number; env: string; release: string; trace: string[] };

const ISSUES = (where: string[]): Issue[] => [
  {
    id: "e1",
    error: "TypeError: Cannot read properties of undefined (reading 'items')",
    where: where[0],
    count: 48,
    people: 12,
    env: "Safari 18 · iPhone",
    release: "lamio@2.4.1",
    trace: ["at ChannelList (channels.tsx:42:18)", "at renderWithHooks (react-dom.js:1104)", "at Sidebar (sidebar.tsx:88:7)"],
  },
  {
    id: "e2",
    error: "StripeCardError: Your card was declined",
    where: where[1],
    count: 7,
    people: 3,
    env: "Node 22",
    release: "metricove@1.9.0",
    trace: ["at checkout (billing.ts:131:11)", "at POST (route.ts:24:5)", "at handler (next-server.js:812)"],
  },
  {
    id: "e3",
    error: "TimeoutError: /api/agenda took longer than 10 s",
    where: where[2],
    count: 2,
    people: 1,
    env: "Node 22",
    release: "alfred@0.8.3",
    trace: ["at fetchCalendar (icloud.ts:57:9)", "at sync (agenda.ts:203:3)", "at GET (route.ts:12:10)"],
  },
];

/** What the demo says, in each language. The errors stay in English, as the apps write them. */
const T = {
  fr: {
    title: "Orbi · Erreurs · Cette semaine",
    hint: "Ouvre une erreur, puis marque-la comme corrigée",
    live: "En direct",
    visitors: "visiteurs",
    uptime: "Disponibilité",
    uptimeValue: "99,98 %",
    open: "À traiter",
    visits: "Visites · aujourd'hui",
    times: (n: number) => `${n}×`,
    people: (n: number) => `${n} ${n > 1 ? "personnes touchées" : "personne touchée"}`,
    trace: "Trace",
    resolve: "Marquer comme corrigée",
    resolved: "Corrigée",
    toast: "Erreur corrigée",
    toastText: "Orbi te prévient si elle revient.",
    allClear: "Plus aucune erreur à traiter.",
    where: ["lamio.ch · /canaux", "metricove · paiement", "alfred · synchro iCloud"],
  },
  en: {
    title: "Orbi · Errors · This week",
    hint: "Open an error, then mark it as fixed",
    live: "Live",
    visitors: "visitors",
    uptime: "Uptime",
    uptimeValue: "99.98%",
    open: "To handle",
    visits: "Visits · today",
    times: (n: number) => `${n}×`,
    people: (n: number) => `${n} ${n > 1 ? "people affected" : "person affected"}`,
    trace: "Stack trace",
    resolve: "Mark as fixed",
    resolved: "Fixed",
    toast: "Error fixed",
    toastText: "Orbi tells you if it comes back.",
    allClear: "No errors left to handle.",
    where: ["lamio.ch · /channels", "metricove · checkout", "alfred · iCloud sync"],
  },
  de: {
    title: "Orbi · Fehler · Diese Woche",
    hint: "Öffne einen Fehler und markiere ihn dann als behoben",
    live: "Live",
    visitors: "Besucher",
    uptime: "Verfügbarkeit",
    uptimeValue: "99,98 %",
    open: "Offen",
    visits: "Besuche · heute",
    times: (n: number) => `${n}×`,
    people: (n: number) => `${n} ${n > 1 ? "Personen betroffen" : "Person betroffen"}`,
    trace: "Stacktrace",
    resolve: "Als behoben markieren",
    resolved: "Behoben",
    toast: "Fehler behoben",
    toastText: "Orbi meldet sich, falls er wiederkommt.",
    allClear: "Keine offenen Fehler mehr.",
    where: ["lamio.ch · /kanaele", "metricove · Checkout", "alfred · iCloud-Sync"],
  },
} satisfies Record<Locale, unknown>;

/** Orbi: the errors of the suite grouped by cause. Open one to read its trace, then mark it as fixed. */
export function OrbiDemo({ color, locale = "fr" }: { color: string; locale?: Locale }) {
  const t = T[locale];
  const issues = ISSUES(t.where);
  const [open, setOpen] = useState("e1");
  const [fixed, setFixed] = useState<string[]>([]);
  const [toast, setToast] = useState(false);
  const [visitors, setVisitors] = useState(128);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // The live counter moves a little, like a real one.
  useEffect(() => {
    const id = setInterval(() => setVisitors((v) => Math.max(96, Math.min(164, v + Math.round(Math.random() * 8 - 4)))), 1800);
    return () => clearInterval(id);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const current = issues.find((i) => i.id === open);
  const left = issues.filter((i) => !fixed.includes(i.id));
  const resolve = (id = open) => {
    if (fixed.includes(id)) return;
    setFixed((f) => [...f, id]);
    setToast(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(false), 2600);
    const next = issues.find((i) => i.id !== id && !fixed.includes(i.id));
    if (next) setOpen(next.id);
  };
  const reset = () => {
    clearTimeout(timer.current);
    setOpen("e1");
    setFixed([]);
    setToast(false);
  };
  const script = (): Step[] => [
    { at: "issue-e1", do: () => setOpen("e1"), wait: 1600 },
    { at: "resolve", do: () => resolve("e1"), wait: 2400 },
    { at: "issue-e3", do: () => setOpen("e3"), wait: 1600 },
    { at: "resolve", do: () => resolve("e3"), wait: 2800 },
  ];

  return (
    <DemoShell title={t.title} color={color} locale={locale} hint={t.hint} script={script} reset={reset}>
      <div className="flex h-full flex-col">
        {/* Three numbers at a glance */}
        <div className="grid shrink-0 grid-cols-3 gap-2 border-b border-[color:var(--edge-07)] p-3">
          <div className="rounded-lg bg-wash/[0.03] px-3 py-2">
            <p className="flex items-center gap-1.5 text-[10px] text-ink-3">
              <span className="relative flex size-1.5">
                <span className="absolute inset-0 animate-ping rounded-full opacity-60" style={{ background: color }} />
                <span className="relative size-1.5 rounded-full" style={{ background: color }} />
              </span>
              {t.live}
            </p>
            <p className="tabular mt-0.5 text-[16px] font-semibold">
              {visitors} <span className="text-[10.5px] font-normal text-ink-3">{t.visitors}</span>
            </p>
          </div>
          <div className="rounded-lg bg-wash/[0.03] px-3 py-2">
            <p className="text-[10px] text-ink-3">{t.uptime}</p>
            <p className="tabular mt-0.5 text-[16px] font-semibold">{t.uptimeValue}</p>
          </div>
          <div className="rounded-lg bg-wash/[0.03] px-3 py-2">
            <p className="text-[10px] text-ink-3">{t.open}</p>
            <p className="tabular mt-0.5 text-[16px] font-semibold">{left.length}</p>
          </div>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 sm:grid-cols-[1fr_1.15fr]">
          {/* The errors, grouped by cause */}
          <div className="flex min-h-0 flex-col gap-1.5 overflow-hidden p-3 max-sm:shrink-0">
            {issues.map((i) => {
              const done = fixed.includes(i.id);
              return (
                <button
                  key={i.id}
                  type="button"
                  data-demo={`issue-${i.id}`}
                  onClick={() => setOpen(i.id)}
                  className={cn("rounded-lg border px-2.5 py-2 text-left transition-colors", open === i.id ? "border-transparent" : "border-transparent hover:bg-[var(--glass-05)]", done && "opacity-50")}
                  style={open === i.id ? { background: soft(color, 12), borderColor: soft(color, 30) } : undefined}
                >
                  <span className="flex items-center gap-2">
                    {done ? <Check className="size-3 shrink-0 text-[var(--ok-text)]" /> : <span className="size-1.5 shrink-0 rounded-full" style={{ background: color }} />}
                    <span className={cn("min-w-0 flex-1 truncate font-mono text-[10.5px]", done && "line-through")}>{i.error}</span>
                    <span className="tabular shrink-0 text-[10px] text-ink-3">{t.times(i.count)}</span>
                  </span>
                  <span className="mt-0.5 block truncate pl-3.5 text-[10px] text-ink-3">{i.where}</span>
                </button>
              );
            })}
            {left.length === 0 && (
              <p className="demo-pop mt-2 flex items-center gap-1.5 text-[11px] text-[var(--ok-text)]">
                <CheckCircle2 className="size-3.5" /> {t.allClear}
              </p>
            )}
            {/* The visits of the day, live */}
            <div className="mt-auto hidden flex-col rounded-lg bg-wash/[0.03] p-2.5 sm:flex">
              <p className="text-[10px] uppercase tracking-wider text-ink-3">{t.visits}</p>
              <svg viewBox="0 0 240 64" className="mt-1.5 h-16 w-full" preserveAspectRatio="none" aria-hidden>
                <defs>
                  <linearGradient id="orbi-visits" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor={color} stopOpacity="0.3" />
                    <stop offset="1" stopColor={color} stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d="M0 54 C20 52 30 56 50 46 S80 44 100 36 S130 42 150 30 S185 22 205 18 S228 14 240 8 L240 64 L0 64Z" fill="url(#orbi-visits)" />
                <path className="graph" d="M0 54 C20 52 30 56 50 46 S80 44 100 36 S130 42 150 30 S185 22 205 18 S228 14 240 8" fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
              </svg>
            </div>
          </div>

          {/* The error opened */}
          {current && (
            <div key={current.id} className="demo-pop flex min-h-0 flex-col border-t border-[color:var(--edge-07)] p-3 sm:border-l sm:border-t-0">
              <p className="font-mono text-[11px] leading-snug">{current.error}</p>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] text-ink-2 max-sm:hidden">
                <span className="flex items-center gap-1 rounded-md bg-wash/[0.04] px-1.5 py-0.5">
                  <Users className="size-3" /> {t.people(current.people)}
                </span>
                <span className="flex items-center gap-1 rounded-md bg-wash/[0.04] px-1.5 py-0.5">
                  {current.env.includes("iPhone") ? <Smartphone className="size-3" /> : <Globe className="size-3" />} {current.env}
                </span>
                <span className="rounded-md bg-wash/[0.04] px-1.5 py-0.5 font-mono">{current.release}</span>
              </div>
              <p className="mt-3 text-[10px] uppercase tracking-wider text-ink-3 max-sm:hidden">{t.trace}</p>
              <div className="mt-1 rounded-lg bg-[#121214] p-2 font-mono text-[10px] leading-relaxed text-[#d6d3cc]">
                {current.trace.map((line, n) => (
                  <p key={line} className={cn("truncate", n === 0 && "text-[#f6f4ef]")}>
                    {line}
                  </p>
                ))}
              </div>
              <button
                type="button"
                data-demo="resolve"
                disabled={fixed.includes(current.id)}
                onClick={() => resolve()}
                className="press mt-auto flex items-center justify-center gap-1.5 rounded-xl py-2.5 max-sm:mt-3 font-medium transition-opacity disabled:opacity-40"
                style={{ background: color, color: onColor(color) }}
              >
                <Check className="size-4" /> {fixed.includes(current.id) ? t.resolved : t.resolve}
              </button>
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div className="demo-pop absolute right-4 top-16 z-30 flex items-center gap-2 rounded-xl border border-[color:var(--edge-12)] bg-raised px-3 py-2 shadow-2xl">
          <CheckCircle2 className="size-4 shrink-0" style={{ color }} />
          <span>
            <span className="block font-medium">{t.toast}</span>
            <span className="text-[10.5px] text-ink-3">{t.toastText}</span>
          </span>
        </div>
      )}
    </DemoShell>
  );
}
