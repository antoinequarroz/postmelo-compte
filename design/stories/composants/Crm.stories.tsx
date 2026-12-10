import type { Meta, StoryObj } from "@storybook/react-vite";
import { toast } from "sonner";
import { CompanyFilters } from "@/components/crm/companies";
import { ExportButton } from "@/components/crm/export-button";
import { companyFields, dealFields, licenseFields } from "@/components/crm/fields";
import { DeleteButton, NewButton, RecordModal } from "@/components/crm/kit";
import { LicenseFilters } from "@/components/crm/licenses";
import { QuickActions } from "@/components/crm/quick-actions";
import { Icon } from "@/components/icons";
import { ReauthDialog } from "@/components/reauth-dialog";
import { askForCode } from "@/lib/reauth";
import { Button } from "@/components/ui";
import { COMPANIES, PRODUCTS } from "../../src/demo-data";
import { Stage } from "../../src/doc";

const meta = {
  title: "Composants/CRM",
  parameters: {
    docs: {
      description: {
        component:
          "Les pièces du CRM du hub (`src/components/crm/`), réutilisables dans tout logiciel qui gère des fiches. Ici, les appels au serveur répondent « ok » : tout est cliquable.",
      },
    },
  },
} satisfies Meta;
export default meta;
type Story = StoryObj;

export const Suppression: Story = {
  name: "DeleteButton",
  parameters: { docs: { description: { story: "Supprime au deuxième clic, sans boîte de dialogue du navigateur. Le premier clic demande « Confirmer » pendant 3,5 s." } } },
  render: () => (
    <div className="flex items-center gap-4">
      <DeleteButton onConfirm={() => toast("Client supprimé")} />
      <DeleteButton compact onConfirm={() => toast("Licence supprimée")} label="Supprimer la licence" />
    </div>
  ),
};

export const Fiche: Story = {
  name: "RecordModal (formulaire de fiche)",
  parameters: { docs: { description: { story: "Un seul formulaire pour toutes les fiches, décrit par une liste de champs (`FieldDef`) : texte, e-mail, montant, date, liste, image. Champs `half` côte à côte." } } },
  render: () => (
    <Stage height={760}>
      <RecordModal title="Nouveau client" fields={companyFields} record={{ kind: "prospect", country: "CH" }} submit="Créer" onClose={() => {}} onSave={async () => toast("Client créé")} />
    </Stage>
  ),
};

export const Licence: Story = {
  name: "RecordModal (licence)",
  render: () => (
    <Stage height={760}>
      <RecordModal title="Nouvelle licence" fields={licenseFields(PRODUCTS, COMPANIES)} submit="Créer" onClose={() => {}} onSave={async () => toast("Licence créée")} />
    </Stage>
  ),
};

export const Boutons: Story = {
  name: "NewButton, QuickActions, ExportButton",
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <NewButton title="Nouvelle opportunité" fields={dealFields(PRODUCTS, COMPANIES)} submit="Créer" onSave={async () => toast("Opportunité créée")}>
        <Icon name="add" /> Opportunité
      </NewButton>
      <QuickActions products={PRODUCTS} companies={COMPANIES} />
      <ExportButton type="clients" />
    </div>
  ),
};

export const Filtres: Story = {
  name: "Filtres de liste",
  render: () => (
    <div className="flex flex-col gap-4">
      <CompanyFilters q="" kind="" />
      <LicenseFilters products={PRODUCTS} product="" status="" />
    </div>
  ),
};

export const CodeDeConfirmation: Story = {
  name: "ReauthDialog (code avant une action sensible)",
  parameters: { docs: { description: { story: "Avant un export ou une suppression sensible, l'admin retape son code à 6 chiffres. `askForCode()` ouvre la boîte, monté une fois par page." } } },
  render: () => (
    <Stage height={420}>
      <div className="p-6">
        <Button variant="danger" onClick={async () => toast((await askForCode()) ? "Action confirmée" : "Action annulée")}>
          <Icon name="download" /> Exporter les clients
        </Button>
      </div>
      <ReauthDialog />
    </Stage>
  ),
};
