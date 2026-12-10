import type { Meta, StoryObj } from "@storybook/react-vite";
import { Bar, Panel, Stat } from "@/components/crm/stat";
import { Button, Card } from "@/components/ui";

const meta = {
  title: "Composants/Card",
  component: Card,
  parameters: {
    docs: { description: { component: "Carte de base (`ui.tsx`) : rayon 12 px, bord `line`, `shadow-card`, 20 px de marge. `Stat`, `Panel` et `Bar` (`crm/stat.tsx`) en sont les déclinaisons du tableau de bord." } },
  },
  render: () => (
    <Card className="max-w-[360px]">
      <p className="text-[14px] font-medium">Plan Pro</p>
      <p className="mt-1 text-[13px] text-ink-2">12 places, toute la suite. Renouvellement le 1er janvier.</p>
      <div className="mt-4 flex gap-2">
        <Button variant="primary" size="sm">
          Gérer
        </Button>
        <Button size="sm">Factures</Button>
      </div>
    </Card>
  ),
} satisfies Meta<typeof Card>;
export default meta;

export const Simple: StoryObj<typeof meta> = {};

export const Chiffres: StoryObj = {
  name: "Stat",
  render: () => (
    <div className="grid max-w-[720px] grid-cols-3 gap-3">
      <Stat label="Clients" value="128" detail="+6 ce mois" />
      <Stat label="Licences actives" value="342" detail="sur 360 places" />
      <Stat label="Revenu mensuel" value="CHF 9 840" />
    </div>
  ),
};

export const Panneau: StoryObj = {
  name: "Panel et Bar",
  render: () => (
    <Panel title="Licences par logiciel" action={<Button size="sm" variant="ghost">Tout voir</Button>} className="max-w-[420px]">
      <div className="flex flex-col gap-3">
        {[
          ["Lamio", 120],
          ["TickUp", 86],
          ["Cairn", 54],
          ["Orbi", 12],
        ].map(([n, v]) => (
          <div key={n} className="flex items-center gap-3 text-[13px]">
            <span className="w-16">{n}</span>
            <Bar value={v as number} max={120} />
            <span className="tabular w-8 text-right text-ink-3">{v}</span>
          </div>
        ))}
      </div>
    </Panel>
  ),
};
