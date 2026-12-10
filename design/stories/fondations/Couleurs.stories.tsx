import type { Meta, StoryObj } from "@storybook/react-vite";
import { hex, over, parse } from "../../src/contrast";
import { Code, Ratio, Section, useTokens } from "../../src/doc";

const NAMES = ["bg", "bg-2", "surface", "surface-2", "line", "line-strong", "ink", "ink-2", "ink-3", "accent", "accent-ink", "accent-soft", "ok", "warn", "danger"] as const;

const SURFACES = [
  { name: "bg", use: "Fond de l'app", cls: "bg-bg" },
  { name: "bg-2", use: "Barre latérale (à 60 % + flou)", cls: "bg-bg-2" },
  { name: "surface", use: "Cartes, champs, modales", cls: "bg-surface" },
  { name: "surface-2", use: "Survol, zones en retrait", cls: "bg-surface-2" },
] as const;

const INKS = [
  { name: "ink", use: "Texte principal, titres", cls: "text-ink" },
  { name: "ink-2", use: "Texte secondaire, labels", cls: "text-ink-2" },
  { name: "ink-3", use: "Légendes, placeholders, icônes au repos", cls: "text-ink-3" },
] as const;

const STATES = [
  { name: "ok", use: "Réussi, actif, publié" },
  { name: "warn", use: "À l'essai, à vérifier" },
  { name: "danger", use: "Erreur, suppression" },
] as const;

function Palette() {
  const t = useTokens(NAMES);
  const solid = (c: string) => hex(c);
  // Lines and soft fills are translucent: show them as they look on a card.
  const onSurface = (c: string) => (c && t.surface ? hex(`rgb(${over(parse(c), parse(t.surface)).slice(0, 3).join(",")})`) : "");

  return (
    <div className="max-w-[920px]">
      <Section title="Surfaces" intro="Quatre niveaux, du plus profond au plus proche. La nuit, la profondeur vient de surfaces plus claires, pas des ombres.">
        <div className="grid grid-cols-4 gap-3 max-md:grid-cols-2">
          {SURFACES.map((s) => (
            <div key={s.name} className="overflow-hidden rounded-xl border border-line-strong bg-surface shadow-card">
              <div className={`h-20 ${s.cls} border-b border-line`} />
              <div className="p-3">
                <p className="font-mono text-[12px] text-ink">--{s.name}</p>
                <p className="tabular font-mono text-[11.5px] text-ink-3">{solid(t[s.name])}</p>
                <p className="mt-1 text-[12px] text-ink-2">{s.use}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Encres" intro={<>La hiérarchie passe par la couleur, pas par la taille. Chaque encre doit tenir 4.5:1 sur <Code>--surface</Code> et sur <Code>--bg</Code>.</>}>
        <div className="divide-y divide-line rounded-xl border border-line bg-surface shadow-card">
          {INKS.map((i) => (
            <div key={i.name} className="flex items-center gap-4 px-4 py-3 max-md:flex-wrap">
              <span className="size-8 shrink-0 rounded-lg border border-line" style={{ background: `var(--${i.name})` }} />
              <div className="w-44 shrink-0">
                <p className="font-mono text-[12px] text-ink">--{i.name}</p>
                <p className="tabular font-mono text-[11.5px] text-ink-3">{solid(t[i.name])}</p>
              </div>
              <p className={`flex-1 text-[14px] ${i.cls}`}>{i.use}</p>
              <span className="flex gap-1.5 text-[11px] text-ink-3">
                surface <Ratio fg={t[i.name]} bg={t.surface} />
              </span>
              <span className="flex gap-1.5 text-[11px] text-ink-3">
                fond <Ratio fg={t[i.name]} bg={t.bg} />
              </span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Accent" intro="La seule couleur qui change d'un logiciel à l'autre. Choisis le logiciel dans la barre d'outils pour voir ses valeurs.">
        <div className="grid grid-cols-3 gap-3 max-md:grid-cols-1">
          <div className="rounded-xl border border-line bg-surface p-4 shadow-card">
            <div className="flex h-16 items-center justify-center rounded-lg bg-accent text-[14px] font-medium text-accent-ink">Texte sur accent</div>
            <p className="mt-3 font-mono text-[12px]">--accent · {solid(t.accent)}</p>
            <p className="font-mono text-[12px] text-ink-3">--accent-ink · {solid(t["accent-ink"])}</p>
            <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-ink-3">
              bouton <Ratio fg={t["accent-ink"]} bg={t.accent} />
            </div>
          </div>
          <div className="rounded-xl border border-line bg-surface p-4 shadow-card">
            <div className="flex h-16 items-center justify-center rounded-lg border border-line text-[14px] font-medium text-accent">Lien, icône active</div>
            <p className="mt-3 font-mono text-[12px]">--accent sur --surface</p>
            <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-ink-3">
              texte <Ratio fg={t.accent} bg={t.surface} /> icône <Ratio fg={t.accent} bg={t.surface} min={3} />
            </div>
          </div>
          <div className="rounded-xl border border-line bg-surface p-4 shadow-card">
            <div className="flex h-16 items-center justify-center rounded-lg bg-accent-soft text-[14px] font-medium text-accent">Puce, sélection</div>
            <p className="mt-3 font-mono text-[12px]">--accent-soft · {onSurface(t["accent-soft"])}</p>
            <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-ink-3">
              texte <Ratio fg={t.accent} bg={onSurface(t["accent-soft"])} />
            </div>
          </div>
        </div>
      </Section>

      <Section title="États" intro="Toujours avec un mot ou une icône, jamais la couleur seule. La nuit, les textes d'état prennent leur variante claire.">
        <div className="grid grid-cols-3 gap-3 max-md:grid-cols-1">
          {STATES.map((s) => (
            <div key={s.name} className="rounded-xl border border-line bg-surface p-4 shadow-card">
              <span className="inline-flex h-[22px] items-center rounded-full px-2 text-[11.5px] font-medium" style={{ background: `color-mix(in oklab, var(--${s.name}) 12%, transparent)`, color: `var(--${s.name})` }}>
                {s.use.split(",")[0]}
              </span>
              <p className="mt-3 font-mono text-[12px]">--{s.name} · {solid(t[s.name])}</p>
              <p className="text-[12px] text-ink-2">{s.use}</p>
              <div className="mt-2 flex gap-1.5 text-[11px] text-ink-3">
                texte <Ratio fg={t[s.name]} bg={t.surface} />
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Traits">
        <div className="grid grid-cols-2 gap-3">
          {(["line", "line-strong"] as const).map((n) => (
            <div key={n} className="rounded-xl bg-surface p-4" style={{ border: `1px solid var(--${n})` }}>
              <p className="font-mono text-[12px]">--{n}</p>
              <p className="text-[12px] text-ink-2">{n === "line" ? "Séparateurs, bords de carte" : "Bords de champ et de bouton"} · rendu {onSurface(t[n])}</p>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}

const meta = { title: "Fondations/Couleurs", component: Palette, parameters: { layout: "padded" } } satisfies Meta<typeof Palette>;
export default meta;

export const Tokens: StoryObj<typeof meta> = { name: "Tokens et contrastes" };
