import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@/components/ui";
import { Code, Section } from "../../src/doc";

const CURVES = [
  { name: "--ease-out", value: "cubic-bezier(0.23, 1, 0.32, 1)", use: "Entrées, réponses à un clic (par défaut)" },
  { name: "--ease-in-out", value: "cubic-bezier(0.77, 0, 0.175, 1)", use: "Déplacements d'un point à un autre" },
  { name: "--ease-drawer", value: "cubic-bezier(0.32, 0.72, 0, 1)", use: "Tiroirs et panneaux latéraux" },
];

function Motion() {
  const [on, setOn] = useState(false);
  const [key, setKey] = useState(0);
  return (
    <div className="max-w-[860px]">
      <Section title="Courbes" intro="150 à 220 ms dans l'app. Tout s'arrête avec « réduire les animations » du système.">
        <div className="mb-3">
          <Button onClick={() => setOn((v) => !v)}>Lancer</Button>
        </div>
        <div className="flex flex-col gap-3">
          {CURVES.map((c) => (
            <div key={c.name} className="rounded-xl border border-line bg-surface p-4 shadow-card">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-[12px] text-ink">{c.name}</span>
                <span className="font-mono text-[11px] text-ink-3">{c.value}</span>
                <span className="ml-auto text-[12px] text-ink-2">{c.use}</span>
              </div>
              <div className="relative mt-3 h-8 rounded-lg bg-ink/5">
                <span className="absolute top-1 size-6 rounded-md bg-accent" style={{ left: on ? "calc(100% - 28px)" : 4, transition: `left 600ms var(${c.name})` }} />
              </div>
            </div>
          ))}
        </div>
      </Section>
      <Section title="Classes prêtes" intro={<><Code>.press</Code> sur tout ce qui se clique (léger enfoncement), <Code>.rise</Code> pour une liste qui arrive, <Code>.dialog-popup</Code> pour les modales.</>}>
        <div className="flex items-center gap-3">
          <button className="press h-9 rounded-lg border border-line-strong bg-surface px-3.5 text-[13.5px] shadow-card">Appuie (.press)</button>
          <Button variant="ghost" onClick={() => setKey((k) => k + 1)}>
            Rejouer .rise
          </Button>
        </div>
        <div key={key} className="mt-4 flex flex-col gap-2">
          {["Camille Rochat", "Léa Fournier", "Marc Dubois", "Julie Perret"].map((n, i) => (
            <div key={n} className="rise rounded-lg border border-line bg-surface px-3 py-2 text-[13px]" style={{ animationDelay: `${i * 40}ms` }}>
              {n}
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}

const meta = { title: "Fondations/Mouvement", component: Motion } satisfies Meta<typeof Motion>;
export default meta;
export const Courbes: StoryObj<typeof meta> = {};
