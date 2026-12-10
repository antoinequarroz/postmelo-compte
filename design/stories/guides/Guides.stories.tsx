import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Icon } from "@/components/icons";
import { Button, Card, Field, inputClass, Kbd } from "@/components/ui";
import { cn } from "@/lib/utils";
import { Code, Section } from "../../src/doc";
import { SUITE } from "../../src/suite";

const meta = { title: "Guides" } satisfies Meta;
export default meta;
type Story = StoryObj;

/* ---------- Accessibilité ---------- */

function Accessibility() {
  return (
    <div className="max-w-[960px]">
      <Section title="Accessibilité" intro="Non négociable dans toute la suite. L'onglet Accessibility de chaque histoire lance axe sur le rendu.">
        <div className="grid grid-cols-2 gap-3 max-md:grid-cols-1">
          {[
            ["Contraste", "Texte ≥ 4.5:1, gros texte et icônes ≥ 3:1, en jour et en nuit. Vérifié par la CI (design/checks/contrast.mjs)."],
            ["Focus visible", "focus-visible:ring-2 ring-accent/50 sur tout ce qui se clique. Jamais outline: none sans remplacement."],
            ["Clavier", "Tout se fait au clavier. Échap ferme, ⌘K cherche, ↑ ↓ ↵ dans les listes."],
            ["Libellés", "aria-label sur les boutons-icônes (<Icon label>), aria-hidden sur les pictos décoratifs."],
            ["Modales", "role=dialog, aria-modal, titre lu, focus dans la modale, retour au bouton à la fermeture."],
            ["Cibles", "36 px minimum à la souris, 44 pt sur mobile."],
            ["Mouvement", "prefers-reduced-motion et Réglages › Animations : les amplitudes passent à 0."],
            ["Couleur", "Jamais seule pour dire un état : toujours un mot ou une icône."],
          ].map(([t, d]) => (
            <Card key={t} className="p-4">
              <p className="text-[14px] font-medium text-ink">{t}</p>
              <p className="mt-1 text-[13px] text-ink-2">{d}</p>
            </Card>
          ))}
        </div>
      </Section>
      <Section title="Essaie au clavier" intro={<>Appuie sur <Kbd>Tab</Kbd> : chaque élément montre l&apos;anneau d&apos;accent.</>}>
        <Card className="flex max-w-[520px] flex-col gap-4">
          <Field label="Nom de l'équipe">
            <input className={inputClass} placeholder="Atelier Fournier" />
          </Field>
          <div className="flex items-center gap-2">
            <Button variant="primary">Créer</Button>
            <Button>Annuler</Button>
            <Button variant="ghost" aria-label="Aide">
              <Icon name="help" label="Aide" />
            </Button>
            <a href="#" onClick={(e) => e.preventDefault()} className="ml-auto rounded text-[13px] font-medium text-accent outline-none focus-visible:ring-2 focus-visible:ring-accent/50">
              En savoir plus
            </a>
          </div>
        </Card>
      </Section>
    </div>
  );
}

export const Accessibilite: Story = { name: "Accessibilité", render: () => <Accessibility /> };

/* ---------- Checklist ---------- */

const ITEMS = [
  "Tokens identiques au hub, seul l'accent change (jour + nuit)",
  "Contrastes de l'accent vérifiés dans les deux modes",
  "Geist, Geist Mono, Instrument Serif chargées, aucune autre police",
  "ui.tsx, icons.tsx, empty-art.tsx repris sans modification",
  "Barre latérale 232 px, titres serif 28 px",
  "Icônes appelées par le sens (<Icon name>), Lucide uniquement",
  "Picto livré en clair et sombre (128 et 1024 px), favicon, icônes d'app",
  "Produit dans le catalogue du hub avec la même couleur, /<id> dans Caddy",
  "Accent ajouté à design/src/accents.ts (page dans ce Storybook)",
  "Connexion par Postmelo ID",
  "Accroche et fonctions en FR, EN, DE",
  "Chaque écran testé en clair, en sombre, au clavier, animations réduites",
  "États chargement, vide et erreur sur chaque liste",
  "Erreurs envoyées à Orbi",
];

function Checklist() {
  const apps = SUITE.filter((a) => a.id !== "compte");
  const [app, setApp] = useState(apps[0].id);
  const key = `pm-checklist-${app}`;
  const [done, setDone] = useState<number[]>([]);
  useEffect(() => {
    try {
      setDone(JSON.parse(localStorage.getItem(key) ?? "[]"));
    } catch {
      setDone([]);
    }
  }, [key]);
  const toggle = (i: number) => {
    const next = done.includes(i) ? done.filter((x) => x !== i) : [...done, i];
    setDone(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
  };
  const pct = Math.round((done.length / ITEMS.length) * 100);
  return (
    <div className="max-w-[760px]">
      <Section title="Checklist avant bêta" intro={<>Coche au fur et à mesure, par logiciel. Gardé dans ce navigateur (<Code>localStorage</Code>).</>}>
        <div className="mb-4 flex flex-wrap gap-1.5">
          {apps.map((a) => (
            <button key={a.id} onClick={() => setApp(a.id)} className={cn("press h-8 rounded-full border px-3 text-[12.5px]", a.id === app ? "border-accent/60 bg-accent-soft text-ink" : "border-line-strong text-ink-2 hover:bg-surface-2")}>
              {a.name}
            </button>
          ))}
        </div>
        <Card className="p-0">
          <div className="flex items-center gap-3 border-b border-line px-4 py-3">
            <span className="tabular font-display text-[28px] leading-none">{pct} %</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/6">
              <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${pct}%` }} />
            </div>
            <span className="tabular text-[12px] text-ink-3">
              {done.length} / {ITEMS.length}
            </span>
          </div>
          <ul className="divide-y divide-line">
            {ITEMS.map((t, i) => (
              <li key={t}>
                <label className="flex cursor-pointer items-center gap-3 px-4 py-2.5 text-[13.5px]">
                  <input type="checkbox" checked={done.includes(i)} onChange={() => toggle(i)} className="size-4 accent-[var(--accent)]" />
                  <span className={cn(done.includes(i) ? "text-ink-3 line-through" : "text-ink")}>{t}</span>
                </label>
              </li>
            ))}
          </ul>
        </Card>
      </Section>
    </div>
  );
}

export const ChecklistBeta: Story = { name: "Checklist avant bêta", render: () => <Checklist /> };
