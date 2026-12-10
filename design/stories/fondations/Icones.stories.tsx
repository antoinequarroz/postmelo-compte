import { useMemo, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { EmptyState } from "@/components/empty-art";
import { Icon, IconTile, icons, productGlyphs, type IconName, type IconSize } from "@/components/icons";
import { Button, inputClass } from "@/components/ui";
import { ACCENTS } from "../../src/accents";
import { Code, Section } from "../../src/doc";

/** Everything here comes from src/components/icons.tsx and src/components/empty-art.tsx. */

const SIZES: { size: IconSize; px: number; stroke: number; use: string }[] = [
  { size: "xs", px: 14, stroke: 2, use: "Badges, champs denses" },
  { size: "sm", px: 16, stroke: 1.8, use: "Défaut : boutons, nav, listes" },
  { size: "lg", px: 20, stroke: 1.6, use: "Barres d'outils, en-têtes" },
  { size: "xl", px: 24, stroke: 1.5, use: "Mobile, onglets du bas" },
  { size: "2xl", px: 28, stroke: 1.4, use: "Site public, cartes de fonctions" },
];

function Catalogue() {
  const [q, setQ] = useState("");
  const names = useMemo(() => (Object.keys(icons) as IconName[]).filter((n) => n.toLowerCase().includes(q.trim().toLowerCase())), [q]);
  return (
    <>
      <div className="mb-4 flex items-center gap-3">
        <div className="relative w-[280px]">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3">
            <Icon name="search" />
          </span>
          <input className={`${inputClass} pl-9`} placeholder="Chercher par sens (add, delete…)" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Chercher une icône" />
        </div>
        <span className="tabular text-[12px] text-ink-3">
          {names.length} sur {Object.keys(icons).length}
        </span>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-2">
        {names.map((n) => (
          <button
            key={n}
            className="press flex flex-col items-center gap-2 rounded-lg border border-line bg-surface px-2 py-3 text-ink-2 shadow-card hover:text-ink"
            title={`<Icon name="${n}" />`}
            onClick={() => navigator.clipboard?.writeText(`<Icon name="${n}" />`)}
          >
            <Icon name={n} size="lg" />
            <span className="font-mono text-[11px]">{n}</span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-[11.5px] text-ink-3">Un clic copie le code.</p>
    </>
  );
}

function Icons() {
  return (
    <div className="max-w-[1000px]">
      <Section
        title="Un jeu, nommé par le sens"
        intro={
          <>
            On appelle une icône par ce qu&apos;elle veut dire, jamais par son nom Lucide : <Code>{'<Icon name="edit" />'}</Code> est le même crayon dans tous les logiciels. Une icône manque ? On l&apos;ajoute dans <Code>src/components/icons.tsx</Code>, jamais en import direct. Seule, elle prend un <Code>label</Code>.
          </>
        }
      >
        <Catalogue />
      </Section>

      <Section title="Tailles et traits" intro="Le trait diminue quand l'icône grandit, pour rester aussi fin que le texte Geist.">
        <div className="flex flex-wrap items-end gap-6">
          {SIZES.map((s) => (
            <div key={s.size} className="flex w-32 flex-col items-start gap-2">
              <Icon name="settings" size={s.size} className="text-ink" />
              <span className="font-mono text-[12px] text-ink">
                {s.size} · {s.px} px · {s.stroke}
              </span>
              <span className="text-[11.5px] text-ink-3">{s.use}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Couleur" intro="ink-3 au repos, ink au survol, accent si actif. Les icônes d'état vont toujours avec un mot.">
        <div className="flex flex-wrap items-center gap-5 text-[13px]">
          <span className="flex items-center gap-1.5 text-ink-3"><Icon name="inbox" /> Au repos</span>
          <span className="flex items-center gap-1.5 text-ink"><Icon name="inbox" /> Survol</span>
          <span className="flex items-center gap-1.5 font-medium text-ink"><Icon name="inbox" className="text-accent" /> Actif</span>
          <span className="flex items-center gap-1.5 text-ok"><Icon name="success" /> Enregistré</span>
          <span className="flex items-center gap-1.5 text-warn"><Icon name="warning" /> À vérifier</span>
          <span className="flex items-center gap-1.5 text-danger"><Icon name="error" /> Échec</span>
          <Button size="sm" variant="ghost" aria-label="Supprimer">
            <Icon name="delete" label="Supprimer" />
          </Button>
        </div>
      </Section>

      <Section title="Tuile d'icône" intro={<><Code>IconTile</Code> : 40 px, rayon 10, accent doux. États vides, cartes de fonctions, onboarding.</>}>
        <div className="flex gap-3">
          {(["inbox", "calendar", "lock", "upload", "agent"] as IconName[]).filter((n) => n in icons).map((n) => (
            <IconTile key={n} name={n} />
          ))}
        </div>
      </Section>

      <Section title="Glyphes des logiciels" intro={<>Quand le picto est trop petit (moins de 20 px) : <Code>productGlyphs</Code>.</>}>
        <div className="flex flex-wrap gap-4">
          {(Object.entries(productGlyphs) as [string, (typeof productGlyphs)[keyof typeof productGlyphs]][]).map(([id, Glyph]) => {
            const app = ACCENTS.find((a) => a.id === id);
            return (
              <span key={id} className="flex items-center gap-1.5 text-[13px] text-ink-2">
                <Glyph width={16} height={16} strokeWidth={1.8} aria-hidden style={{ color: app?.id === "tickup" ? undefined : app?.day.accent }} />
                {app?.name ?? id}
              </span>
            );
          })}
        </div>
      </Section>
    </div>
  );
}

const meta = { title: "Fondations/Icônes", component: Icons } satisfies Meta<typeof Icons>;
export default meta;
export const Jeu: StoryObj<typeof meta> = { name: "Jeu d'icônes" };

export const EtatVide: StoryObj = {
  name: "Illustration d'état vide",
  parameters: { docs: { description: { story: "`EmptyState` : deux fragments d'interface fantômes et une tuile, sans personnage. Tout en tokens, juste le jour comme la nuit." } } },
  render: () => (
    <div className="grid max-w-[880px] grid-cols-2 gap-4 max-md:grid-cols-1">
      <div className="rounded-xl border border-line bg-surface shadow-card">
        <EmptyState icon="inbox" title="Aucun message" action={<Button variant="primary">Écrire</Button>}>
          Les messages de ton équipe arrivent ici.
        </EmptyState>
      </div>
      <div className="rounded-xl border border-line bg-surface shadow-card">
        <EmptyState icon="calendar" title="Rien de prévu">
          Les rendez-vous de la semaine s&apos;affichent ici.
        </EmptyState>
      </div>
    </div>
  ),
};
