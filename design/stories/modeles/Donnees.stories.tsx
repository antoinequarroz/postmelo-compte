import type { Meta, StoryObj } from "@storybook/react-vite";
import { CompanyFilters, NewCompany } from "@/components/crm/companies";
import { LicenseFilters, LicenseTable, NewLicense } from "@/components/crm/licenses";
import { Pipeline } from "@/components/crm/pipeline";
import { PageHeader } from "@/components/ui";
import { COMPANIES, DEALS, LICENSES, PRODUCTS } from "../../src/demo-data";

const meta = { title: "Modèles/Données", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj;

export const Tableau: Story = {
  name: "Tableau (licences du CRM)",
  parameters: { pathname: "/admin/licences", docs: { description: { story: "Le vrai tableau des licences du hub : filtres en haut, badge d'état, échéance, édition dans une modale, suppression en deux clics." } } },
  render: () => (
    <div>
      <PageHeader title="Licences" subtitle={`${LICENSES.length} licences · 5 clients`}>
        <NewLicense products={PRODUCTS} companies={COMPANIES} />
      </PageHeader>
      <div className="flex flex-col gap-4 p-7 max-md:p-4">
        <LicenseFilters products={PRODUCTS} product="" status="" />
        <LicenseTable licenses={LICENSES} products={PRODUCTS} />
      </div>
    </div>
  ),
};

export const TableauVide: Story = {
  name: "Tableau vide",
  render: () => (
    <div className="p-7">
      <LicenseTable licenses={[]} products={PRODUCTS} />
    </div>
  ),
};

export const Kanban: Story = {
  name: "Kanban (pipeline du CRM)",
  parameters: { pathname: "/admin/pipeline", docs: { description: { story: "Le vrai pipeline : glisse une carte vers une autre colonne (ou choisis l'étape sur la carte). La couleur de chaque carte est celle du logiciel concerné." } } },
  render: () => (
    <div>
      <PageHeader title="Pipeline" subtitle="6 opportunités · CHF 10 628 pondéré" />
      <div className="p-7 max-md:p-4">
        <Pipeline deals={DEALS} products={PRODUCTS} companies={COMPANIES} />
      </div>
    </div>
  ),
};

export const Recherche: Story = {
  name: "Recherche et création",
  render: () => (
    <div>
      <PageHeader title="Clients" subtitle="128 entreprises">
        <NewCompany />
      </PageHeader>
      <div className="p-7">
        <CompanyFilters q="" kind="" />
      </div>
    </div>
  ),
};
