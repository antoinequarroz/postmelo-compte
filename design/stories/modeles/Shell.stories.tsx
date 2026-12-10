import { Bell, Inbox, LayoutGrid, Search, Settings, Users } from "lucide-react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { toast } from "sonner";
import { AdminNav } from "@/components/crm/nav";
import { Badge, Empty } from "@/components/crm/kit";
import { Panel, Stat } from "@/components/crm/stat";
import { ProductIcon } from "@/components/product-icon";
import { Avatar, Button, Card, Kbd, PageHeader } from "@/components/ui";
import { cn } from "@/lib/utils";

const meta = { title: "Modèles/Écran d'app", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;

const ROWS = [
  { name: "Atelier Fournier Sàrl", who: "Léa Fournier", plan: "Pro", status: ["Active", "ok"] },
  { name: "Rochat & Fils", who: "Camille Rochat", plan: "Standard", status: ["À l'essai", "warn"] },
  { name: "Studio Perret", who: "Julie Perret", plan: "Pro", status: ["Active", "ok"] },
  { name: "Keller Transports", who: "Nora Keller", plan: "Standard", status: ["Suspendue", "danger"] },
] as const;

/** The hub's real sidebar (src/components/crm/nav.tsx) with a typical page. */
export const AdminDuHub: StoryObj = {
  name: "Admin du hub (vraie barre latérale)",
  parameters: { pathname: "/admin/clients" },
  render: () => (
    <div className="flex min-h-[720px] max-md:flex-col">
      <AdminNav name="Camille Rochat" id="u_camille" />
      <main className="min-w-0 flex-1">
        <PageHeader title="Clients" subtitle="128 entreprises · 6 nouvelles ce mois">
          <Button>Exporter</Button>
          <Button variant="primary" onClick={() => toast("Client ajouté")}>
            Nouveau client
          </Button>
        </PageHeader>
        <div className="flex flex-col gap-5 p-7 max-md:p-4">
          <div className="grid grid-cols-3 gap-3 max-md:grid-cols-1">
            <Stat label="Clients" value="128" detail="+6 ce mois" />
            <Stat label="Licences actives" value="342" detail="sur 360 places" />
            <Stat label="Essais en cours" value="14" />
          </div>
          <Panel title="Derniers clients">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="text-left text-[11.5px] text-ink-3">
                  <th className="pb-2 font-medium">Entreprise</th>
                  <th className="pb-2 font-medium">Contact</th>
                  <th className="pb-2 font-medium">Plan</th>
                  <th className="pb-2 font-medium">Licence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {ROWS.map((r) => (
                  <tr key={r.name}>
                    <td className="py-2.5 font-medium">{r.name}</td>
                    <td className="py-2.5">
                      <span className="flex items-center gap-2 text-ink-2">
                        <Avatar id={r.who} name={r.who} size="xs" /> {r.who}
                      </span>
                    </td>
                    <td className="py-2.5 text-ink-2">{r.plan}</td>
                    <td className="py-2.5">
                      <Badge tone={r.status[1]}>{r.status[0]}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </div>
      </main>
    </div>
  ),
};

const NAV = [
  { label: "Accueil", icon: LayoutGrid, on: true },
  { label: "Boîte de réception", icon: Inbox, count: 3 },
  { label: "Équipe", icon: Users },
  { label: "Notifications", icon: Bell },
  { label: "Réglages", icon: Settings },
];

/** The frame every app of the suite starts from: change the accent in the toolbar to see it as Lamio, Cairn, Orbi… */
export const AppDeLaSuite: StoryObj = {
  name: "Gabarit d'un logiciel",
  render: () => (
    <div className="flex min-h-[640px] max-md:flex-col">
      <aside className="flex w-[232px] shrink-0 flex-col border-r border-line bg-bg-2/60 p-3 backdrop-blur-xl max-md:w-full max-md:border-b max-md:border-r-0">
        <div className="flex items-center gap-2.5 px-2 pb-5 pt-2">
          <ProductIcon id="lamio" size="sm" className="size-8" />
          <span>
            <span className="block font-display text-[21px] leading-none">Logiciel</span>
            <span className="block text-[11.5px] text-ink-3">by PostMelo</span>
          </span>
        </div>
        <button className="press mb-3 flex h-9 items-center gap-2 rounded-lg border border-line-strong bg-surface px-2.5 text-[13px] text-ink-3 shadow-card" onClick={() => toast("Recherche")}>
          <Search className="size-4" strokeWidth={1.8} /> Chercher
          <span className="ml-auto flex gap-0.5">
            <Kbd>⌘</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>
        <nav className="flex flex-col gap-0.5 max-md:flex-row max-md:overflow-x-auto">
          {NAV.map((l) => (
            <a key={l.label} href="#" onClick={(e) => e.preventDefault()} className={cn("press flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13.5px] max-md:shrink-0", l.on ? "bg-surface font-medium text-ink shadow-card" : "text-ink-2 hover:bg-ink/5 hover:text-ink")}>
              <l.icon className={cn("size-4", l.on ? "text-accent" : "text-ink-3")} strokeWidth={1.8} />
              {l.label}
              {l.count && <span className="tabular ml-auto rounded-full bg-accent px-1.5 text-[11px] font-medium text-accent-ink">{l.count}</span>}
            </a>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-2.5 border-t border-line px-1.5 pt-3 max-md:hidden">
          <Avatar id="u_lea" name="Léa Fournier" size="sm" />
          <span className="min-w-0 flex-1 truncate text-[13px]">Léa Fournier</span>
        </div>
      </aside>
      <main className="min-w-0 flex-1">
        <PageHeader title="Accueil" subtitle="Mercredi 10 décembre">
          <Button variant="primary">Nouveau</Button>
        </PageHeader>
        <div className="grid grid-cols-2 gap-4 p-7 max-md:grid-cols-1 max-md:p-4">
          <Card>
            <p className="text-[14px] font-medium">À faire aujourd&apos;hui</p>
            <ul className="mt-3 flex flex-col gap-2 text-[13px] text-ink-2">
              <li className="flex items-center gap-2">
                <Badge tone="accent">Nouveau</Badge> Relire la proposition Studio Perret
              </li>
              <li className="flex items-center gap-2">
                <Badge tone="warn">Bientôt</Badge> Renouveler la licence Keller
              </li>
              <li className="flex items-center gap-2">
                <Badge tone="ok">Fait</Badge> Envoyer le devis à Marc
              </li>
            </ul>
          </Card>
          <Card>
            <p className="text-[14px] font-medium">Messages</p>
            <div className="mt-3">
              <Empty>Rien de nouveau. Les messages de l&apos;équipe arrivent ici.</Empty>
            </div>
          </Card>
        </div>
      </main>
    </div>
  ),
};

export const Notifications: StoryObj = {
  name: "Toasts",
  parameters: { layout: "padded" },
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => toast("Modifications enregistrées")}>Info</Button>
      <Button onClick={() => toast.success("Licence activée")}>Réussite</Button>
      <Button onClick={() => toast.error("Le paiement a échoué. Vérifie la carte dans Facturation.")}>Erreur</Button>
      <Button onClick={() => toast("Client supprimé", { action: { label: "Annuler", onClick: () => {} } })}>Avec action</Button>
    </div>
  ),
};
