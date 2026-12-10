/**
 * Fictitious data for the stories (charter: Camille, Léa, Marc, Julie, Nora; never real clients).
 * Shapes follow src/server/crm.ts so the hub's real CRM components can be shown.
 */
import type { DealRow, LicenseRow } from "@/server/crm";
import { ACCENTS } from "./accents";

const iso = (days: number) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);
const now = new Date().toISOString();

export const PRODUCTS = ACCENTS.filter((a) => a.id !== "compte").map((a) => ({ id: a.id, name: a.name, color: a.day.accent }));

export const COMPANIES = [
  { id: "c1", name: "Atelier Fournier Sàrl" },
  { id: "c2", name: "Rochat & Fils" },
  { id: "c3", name: "Studio Perret" },
  { id: "c4", name: "Keller Transports" },
  { id: "c5", name: "Dubois Architectes" },
];

const lic = (id: string, company: number, product: string, plan: string, seats: number, price: number, status: string, renewal: number | null): LicenseRow => ({
  id,
  company_id: COMPANIES[company].id,
  company_name: COMPANIES[company].name,
  product_id: product,
  product_name: PRODUCTS.find((p) => p.id === product)?.name ?? product,
  plan,
  seats,
  price_cents: price,
  status,
  start_date: iso(-120),
  renewal_date: renewal === null ? null : iso(renewal),
  notes: "",
  created_at: now,
  plan_id: null,
  subscription_id: null,
});

export const LICENSES: LicenseRow[] = [
  lic("l1", 0, "lamio", "pro", 12, 14400, "actif", 42),
  lic("l2", 0, "tickup", "standard", 12, 9600, "actif", 42),
  lic("l3", 1, "cairn", "essai", 4, 0, "essai", 9),
  lic("l4", 2, "metricove", "pro", 3, 8900, "actif", 120),
  lic("l5", 3, "orbi", "standard", 2, 3900, "suspendu", -6),
  lic("l6", 4, "alfred", "entreprise", 30, 42000, "actif", 300),
  lic("l7", 4, "stickup", "essai", 30, 0, "essai", 3),
];

const deal = (id: string, company: number, product: string | null, title: string, value: number, stage: string, close: number | null): DealRow => ({
  id,
  company_id: COMPANIES[company].id,
  company_name: COMPANIES[company].name,
  product_id: product,
  product_name: product ? (PRODUCTS.find((p) => p.id === product)?.name ?? null) : null,
  title,
  value_cents: value,
  stage,
  expected_close: close === null ? null : iso(close),
  created_at: now,
  updated_at: now,
});

export const DEALS: DealRow[] = [
  deal("d1", 1, "lamio", "Messagerie pour l'atelier", 180000, "nouveau", 30),
  deal("d2", 4, "cairn", "Coffre de clés du bureau", 96000, "qualifie", 21),
  deal("d3", 2, "nino", "Régie des lives", 240000, "proposition", 14),
  deal("d4", 3, "tickup", "Suivi des tournées", 120000, "negociation", 5),
  deal("d5", 0, "orbi", "Monitoring du site", 46800, "gagne", -2),
  deal("d6", 3, null, "Suite complète", 380000, "perdu", -20),
];

export const PEOPLE = ["Camille Rochat", "Léa Fournier", "Marc Dubois", "Julie Perret", "Nora Keller"];
