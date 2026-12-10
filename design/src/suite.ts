/**
 * The apps of the suite as the hub's catalogue knows them (seed of src/server/crm.ts, 2026-12-10),
 * next to the accent each app really uses (accents.ts). A difference between the two is shown in the
 * Storybook: the catalogue colour must equal the app's day accent (charter, DESIGN.md §1.8).
 */
import { ACCENTS, type AppAccent } from "./accents";

export type Family = "equipe" | "media" | "pilotage" | "hub";
export type SuiteApp = AppAccent & {
  slug: string;
  family: Family;
  status: "disponible" | "beta" | "bientot" | "hub";
  category: string;
  tagline: string;
  points: string[];
  /** Colour in the catalogue seed ("" = theme ink). */
  catalogue: string;
  page: string;
  repo?: string;
};

const META: Record<string, Omit<SuiteApp, keyof AppAccent>> = {
  compte: {
    slug: "compte", family: "hub", status: "hub", category: "Compte unique", catalogue: "#12805c", page: "https://compte.postmelo.ch", repo: "postmelo-compte",
    tagline: "Un seul compte pour tous les outils PostMelo.",
    points: ["Connexion unique (Postmelo ID) pour toute la suite", "Site postmelo.ch en français, anglais et allemand", "CRM : clients, licences, pipeline, catalogue", "Abonnements et facturation"],
  },
  lamio: {
    slug: "lamio", family: "equipe", status: "disponible", category: "Messagerie d'équipe", catalogue: "#6f42e6", page: "https://postmelo.ch/lamio", repo: "maya-teams",
    tagline: "La messagerie de l'équipe, et la base de la suite.",
    points: ["Canaux publics et privés, messages directs et fils de réponses", "Fichiers, images, réactions et mentions", "Tout arrive en direct, avec les non-lus et les notifications", "Recherche ⌘K, app Mac et iPhone"],
  },
  cairn: {
    slug: "cairn", family: "equipe", status: "disponible", category: "Notes et coffre", catalogue: "#4f56e8", page: "https://postmelo.ch/cairn", repo: "cairn",
    tagline: "Tes notes et tes secrets, chez toi. Un Notion sur mesure.",
    points: ["Notes en Markdown, import depuis Notion", "Coffre chiffré pour mots de passe et clés SSH", "IA qui répond à partir de toutes tes notes", "Apps Mac et iPhone avec Face ID"],
  },
  tickup: {
    slug: "tickup", family: "equipe", status: "disponible", category: "Gestion de projet", catalogue: "", page: "https://postmelo.ch/tickup", repo: "tickup",
    tagline: "Projets, epics et tickets, en kanban ou en liste.",
    points: ["Kanban, liste, sprints et planning Gantt", "Roadmap de tous les projets", "GitHub relié aux tickets", "Import depuis Linear"],
  },
  stickup: {
    slug: "stickup", family: "equipe", status: "beta", category: "Tableau blanc", catalogue: "#f2b80c", page: "https://stickup.postmelo.ch/", repo: "stickup",
    tagline: "Le tableau blanc de l'équipe : post-it, formes et flèches, à plusieurs et en direct.",
    points: ["Canevas infini : post-it, formes, texte, crayon, cadres et flèches", "À plusieurs en direct, avec les curseurs de chacun", "Modèles brainstorming, rétrospective et kanban", "Des post-it qui deviennent des tickets TickUp"],
  },
  alfred: {
    slug: "alfred", family: "equipe", status: "beta", category: "Agenda et rendez-vous", catalogue: "#2f8fd8", page: "https://postmelo.ch/alfred", repo: "alfred",
    tagline: "L'assistant de ton temps : agenda et prise de rendez-vous.",
    points: ["Vues jour, semaine et mois, événements récurrents", "Synchro iCloud dans les deux sens", "Page publique de prise de rendez-vous", "E-mails de confirmation et d'annulation"],
  },
  metricove: {
    slug: "metricove", family: "media", status: "disponible", category: "Contenu et réseaux sociaux", catalogue: "#ff5a1f", page: "https://postmelo.ch/metricove", repo: "Metricoe_v2",
    tagline: "Créer, programmer et publier sur tous tes comptes.",
    points: ["Posts et carrousels créés avec ta fiche de marque et l'IA", "Instagram, Facebook, X, LinkedIn et YouTube", "Posts programmés et publiés automatiquement, vidéos et Shorts", "Un seul calendrier éditorial pour tous les comptes"],
  },
  nino: {
    slug: "nino", family: "media", status: "beta", category: "Studio vidéo", catalogue: "#e5484d", page: "https://postmelo.ch/nino", repo: "nino-studio",
    tagline: "La régie de ton studio : podcast, table ronde, live.",
    points: ["Pilote OBS depuis le PC, l'iPad ou le Stream Deck", "Réalisation automatique selon qui parle", "Invités à distance et diffusion live", "Prises prêtes pour DaVinci Resolve"],
  },
  maya: {
    slug: "maya-studio", family: "media", status: "bientot", category: "Production et diffusion", catalogue: "#d6409f", page: "https://postmelo.ch/maya", repo: "maya-studio",
    tagline: "Le moteur de production : scènes, compositing et diffusion.",
    points: ["Scènes, sources et mode studio aperçu / programme", "Enregistrement MP4 et diffusion RTMP / SRT", "Entièrement pilotable, Nino s'y branche", "App desktop Windows et macOS"],
  },
  orbi: {
    slug: "orbi", family: "pilotage", status: "beta", category: "Statistiques et monitoring", catalogue: "#c026a3", page: "https://orbi.postmelo.ch/", repo: "orbi",
    tagline: "Le poste de pilotage : erreurs, disponibilité, visites et revenus au même endroit.",
    points: ["Erreurs regroupées par cause, compatible avec les SDK Sentry", "Disponibilité vérifiée chaque minute, certificats et domaines", "Stats de visites sans cookie, en direct", "Revenus Stripe et réseaux sociaux, alertes sur ton téléphone"],
  },
};

export const SUITE: SuiteApp[] = ACCENTS.map((a) => ({ ...a, ...META[a.id] }));

export const FAMILY_LABEL: Record<Family, string> = { hub: "Socle", equipe: "Équipe", media: "Médias", pilotage: "Pilotage" };
export const STATUS: Record<SuiteApp["status"], { label: string; tone: "ok" | "accent" | "warn" | "neutral" }> = {
  disponible: { label: "Disponible", tone: "ok" },
  beta: { label: "Bêta", tone: "accent" },
  bientot: { label: "Bientôt", tone: "warn" },
  hub: { label: "Socle", tone: "neutral" },
};

/** Apps known to the hub's sign-in but not yet in the catalogue nor in the charter. */
export const UPCOMING = [{ id: "devsign", name: "DevSign", role: "Atelier de design", note: "Branché sur le compte (PR #49). Accent, picto et page produit à définir." }];

export const sameColour = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
