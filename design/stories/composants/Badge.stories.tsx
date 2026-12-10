import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge, Empty } from "@/components/crm/kit";

const meta = {
  title: "Composants/Badge",
  component: Badge,
  args: { tone: "neutral", children: "Brouillon" },
  argTypes: { tone: { control: "inline-radio", options: ["ok", "warn", "danger", "accent", "neutral"] } },
  parameters: {
    docs: { description: { component: "Statut d'un objet (`crm/kit.tsx`). 22 px, pilule, toujours un mot : la couleur seule ne suffit jamais." } },
  },
} satisfies Meta<typeof Badge>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Neutre: Story = {};
export const Tons: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Badge tone="ok">Active</Badge>
      <Badge tone="warn">À l&apos;essai</Badge>
      <Badge tone="danger">Suspendue</Badge>
      <Badge tone="accent">Bêta</Badge>
      <Badge tone="neutral">Résiliée</Badge>
    </div>
  ),
};

export const EtatVide: StoryObj = {
  name: "État vide (Empty)",
  render: () => (
    <div className="max-w-[420px]">
      <Empty>Aucun client pour l&apos;instant. Ajoute le premier avec « Nouveau client ».</Empty>
    </div>
  ),
};
