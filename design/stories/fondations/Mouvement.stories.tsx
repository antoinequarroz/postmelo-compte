import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Icon } from "@/components/icons";
import { Button, Card } from "@/components/ui";
import { duration, ease, move, stagger, useReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Code, Section } from "../../src/doc";

/** Everything here comes from src/app/globals.css (motion tokens and primitives) and src/lib/motion.ts. */

const DURATIONS: { key: keyof typeof duration; use: string }[] = [
  { key: "instant", use: "Changement de couleur, survol" },
  { key: "fast", use: "Appui, sortie, popover, tick" },
  { key: "base", use: "Modale, menu, chevron" },
  { key: "slow", use: "Tiroir, feuille, toast" },
  { key: "slower", use: "Grands blocs, rare dans l'app" },
  { key: "story", use: "Site public uniquement" },
];

const CURVES = [
  { css: "--ease-out", js: ease.out, use: "Entrées et réponses à un geste (par défaut)" },
  { css: "--ease-in", js: ease.in, use: "Sorties uniquement" },
  { css: "--ease-in-out", js: ease.inOut, use: "Déplacement d'un point à un autre" },
  { css: "--ease-drawer", js: ease.drawer, use: "Tiroirs et feuilles" },
  { css: "--ease-spring", js: null, use: "Ressort amorti, sans rebond (.settle)" },
];

function Replay({ children, label = "Rejouer" }: { children: (k: number) => React.ReactNode; label?: string }) {
  const [k, setK] = useState(0);
  return (
    <div className="flex flex-col gap-3">
      <div>
        <Button size="sm" variant="ghost" onClick={() => setK((v) => v + 1)}>
          <Icon name="refresh" /> {label}
        </Button>
      </div>
      {children(k)}
    </div>
  );
}

function Demo({ name, use, children }: { name: string; use: string; children: React.ReactNode }) {
  return (
    <Card className="flex flex-col gap-3 p-4">
      <div>
        <p className="font-mono text-[12px] text-ink">.{name}</p>
        <p className="text-[12px] text-ink-3">{use}</p>
      </div>
      <div className="min-h-[96px]">{children}</div>
    </Card>
  );
}

function Primitives() {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(12);
  const [drag, setDrag] = useState(false);
  const [far, setFar] = useState(false);
  return (
    <div className="grid grid-cols-3 gap-3 max-lg:grid-cols-2 max-md:grid-cols-1">
      <Demo name="press" use="Tout ce qui se clique">
        <button className="press h-9 rounded-lg border border-line-strong bg-surface px-3.5 text-[13.5px] shadow-card">Appuie</button>
      </Demo>
      <Demo name="rise" use="Liste qui arrive, décalage 40 ms">
        <Replay>
          {(k) => (
            <div key={k} className="flex flex-col gap-1.5">
              {["Camille", "Léa", "Marc"].map((n, i) => (
                <div key={n} className="rise rounded-md border border-line bg-surface-2 px-2.5 py-1 text-[12.5px]" style={{ animationDelay: `${i * stagger.app * 1000}ms` }}>
                  {n}
                </div>
              ))}
            </div>
          )}
        </Replay>
      </Demo>
      <Demo name="dialog-popup" use="Modale, popover (.popover)">
        <Replay>{(k) => <div key={k} className="dialog-popup rounded-xl border border-line-strong bg-surface p-3 text-[12.5px] shadow-card">Nouveau client</div>}</Replay>
      </Demo>
      <Demo name="drawer" use="Panneau latéral, entre par la droite">
        <Replay>
          {(k) => (
            <div className="relative h-20 overflow-hidden rounded-lg bg-ink/5">
              <div key={k} className="drawer absolute inset-y-0 right-0 w-1/2 border-l border-line bg-surface p-2 text-[12px] shadow-card">
                Détails
              </div>
            </div>
          )}
        </Replay>
      </Demo>
      <Demo name="sheet" use="Feuille mobile, monte du bas">
        <Replay>
          {(k) => (
            <div className="relative h-20 overflow-hidden rounded-lg bg-ink/5">
              <div key={k} className="sheet absolute inset-x-0 bottom-0 h-1/2 rounded-t-xl border-t border-line bg-surface p-2 text-[12px] shadow-card">
                Partager
              </div>
            </div>
          )}
        </Replay>
      </Demo>
      <Demo name="toast-in" use="Notification en bas">
        <Replay>{(k) => <div key={k} className="toast-in mx-auto w-fit rounded-xl border border-line-strong bg-surface px-3 py-2 text-[12.5px] shadow-card">Modifications enregistrées</div>}</Replay>
      </Demo>
      <Demo name="disclosure" use="Ouvrir / fermer une section, avec .chevron">
        <button className="flex items-center gap-1.5 text-[13px] font-medium" data-open={open || undefined} onClick={() => setOpen((v) => !v)}>
          Options avancées <span className="chevron inline-flex"><Icon name="disclosure" /></span>
        </button>
        <div className="disclosure mt-2" data-open={open || undefined}>
          <div>
            <p className="text-[12.5px] text-ink-2">Le contenu se déplie en hauteur, sans saut.</p>
          </div>
        </div>
      </Demo>
      <Demo name="tick" use="Chiffre qui change sur place">
        <div className="flex items-center gap-3">
          <span key={count} className="tick tabular font-display text-[34px] leading-none">
            {count}
          </span>
          <Button size="sm" onClick={() => setCount((c) => c + 1)}>
            <Icon name="add" /> 1
          </Button>
        </div>
      </Demo>
      <Demo name="lift" use="Carte saisie (data-dragging)">
        <div
          className="lift w-fit cursor-grab select-none rounded-lg border border-line bg-surface px-3 py-2 text-[12.5px] shadow-card"
          data-dragging={drag || undefined}
          onPointerDown={() => setDrag(true)}
          onPointerUp={() => setDrag(false)}
          onPointerLeave={() => setDrag(false)}
        >
          Maintiens-moi
        </div>
      </Demo>
      <Demo name="settle" use="Retour en place, ressort sans rebond">
        <div className="relative h-10 rounded-lg bg-ink/5" onClick={() => setFar((v) => !v)}>
          <span className="settle absolute top-1 left-1 size-8 rounded-md bg-accent" style={{ transform: far ? "translateX(160px)" : "none" }} />
        </div>
        <p className="mt-2 text-[11.5px] text-ink-3">Clique la piste</p>
      </Demo>
      <Demo name="skeleton" use="Chargement de plus de 300 ms">
        <div className="flex flex-col gap-2">
          <div className="skeleton h-3 w-3/4" />
          <div className="skeleton h-3 w-1/2" />
          <div className="skeleton h-3 w-2/3" />
        </div>
      </Demo>
      <Demo name="spinner" use="Action en cours, apparaît après un délai">
        <Button variant="primary" disabled>
          <Icon name="loading" /> Envoi…
        </Button>
      </Demo>
      <Demo name="draw" use="Coche de réussite qui se trace">
        <Replay>
          {(k) => (
            <svg key={k} className="draw size-10 text-ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          )}
        </Replay>
      </Demo>
      <Demo name="reveal" use="Site public : apparaît au défilement (.is-in)">
        <Replay>{(k) => <RevealOnce key={k} />}</Replay>
      </Demo>
    </div>
  );
}

function RevealOnce() {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const t = requestAnimationFrame(() => setInView(true));
    return () => cancelAnimationFrame(t);
  }, []);
  return <p className={cn("reveal font-display text-[24px] leading-none", inView && "is-in")}>Un seul compte.</p>;
}

function Motion() {
  const reduced = useReducedMotion();
  const [on, setOn] = useState(false);
  return (
    <div className="max-w-[1000px]">
      <p className={cn("mb-6 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[12.5px]", reduced ? "bg-warn/14 text-ink" : "bg-ink/5 text-ink-2")}>
        <Icon name={reduced ? "pause" : "play"} />
        {reduced ? "Mouvement réduit actif : les déplacements et les échelles passent à 0." : "Mouvement complet. Le menu Animations de la barre d'outils simule « réduire les animations »."}
      </p>

      <Section title="Durées" intro={<>Tokens <Code>--dur-*</Code> (CSS) et <Code>duration</Code> (<Code>src/lib/motion.ts</Code>). Dans l&apos;app : 150 à 320 ms.</>}>
        <div className="divide-y divide-line rounded-xl border border-line bg-surface shadow-card">
          {DURATIONS.map((d) => (
            <div key={d.key} className="grid grid-cols-[140px_80px_1fr_220px] items-center gap-3 px-4 py-2.5 max-md:grid-cols-2">
              <span className="font-mono text-[12px]">--dur-{d.key}</span>
              <span className="tabular font-mono text-[12px] text-ink-3">{duration[d.key] * 1000} ms</span>
              <div className="h-1.5 rounded-full bg-ink/6">
                <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, duration[d.key] * 100)}%` }} />
              </div>
              <span className="text-[12px] text-ink-2">{d.use}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Courbes" intro="Jamais de rebond. Une entrée décélère, une sortie accélère.">
        <div className="mb-3">
          <Button onClick={() => setOn((v) => !v)}>
            <Icon name="play" /> Lancer
          </Button>
        </div>
        <div className="flex flex-col gap-3">
          {CURVES.map((c) => (
            <div key={c.css} className="rounded-xl border border-line bg-surface p-4 shadow-card">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-mono text-[12px] text-ink">{c.css}</span>
                <span className="font-mono text-[11px] text-ink-3">{c.js ? `[${c.js.join(", ")}]` : "linear(…)"}</span>
                <span className="ml-auto text-[12px] text-ink-2">{c.use}</span>
              </div>
              <div className="relative mt-3 h-8 rounded-lg bg-ink/5">
                <span className="absolute top-1 size-6 rounded-md bg-accent" style={{ left: on ? "calc(100% - 28px)" : 4, transition: `left 700ms var(${c.css})` }} />
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Amplitudes" intro={<>Déplacements <Code>--move-*</Code> ({Object.values(move).join(" / ")} px) et échelles <Code>--scale-press</Code> 0.97, <Code>--scale-enter</Code> 0.97, <Code>--scale-lift</Code> 1.02. Tout passe à 0 en mouvement réduit.</>}>
        <div className="flex items-end gap-4">
          {(Object.keys(move) as (keyof typeof move)[]).map((k) => (
            <div key={k} className="flex flex-col items-center gap-2">
              <div className="flex h-12 w-14 items-end justify-center rounded-lg bg-ink/5">
                <span className="mb-1 size-5 rounded bg-accent" style={{ transform: `translateY(calc(var(--move-${k}) * -1))` }} />
              </div>
              <span className="font-mono text-[11.5px] text-ink-3">--move-{k}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Primitives" intro="Les classes de globals.css, prêtes à poser. Une app n'écrit pas ses propres animations.">
        <Primitives />
      </Section>
    </div>
  );
}

const meta = { title: "Fondations/Mouvement", component: Motion } satisfies Meta<typeof Motion>;
export default meta;
export const Tout: StoryObj<typeof meta> = { name: "Durées, courbes et primitives" };
