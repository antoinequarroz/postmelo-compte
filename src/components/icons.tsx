/**
 * PostMelo · Jeu d'icônes commun (charte, chapitre 14).
 * Un seul fichier, identique dans chaque logiciel : on appelle une icône par son SENS,
 * jamais directement par son nom Lucide. Ainsi « Modifier » est le même crayon partout.
 *
 *   <Icon name="add" />                     16 px, trait 1.8, couleur du texte
 *   <Icon name="search" size="lg" />        20 px, trait 1.6
 *   <Icon name="delete" label="Supprimer" /> icône seule porteuse de sens : aria-label
 *
 * Une icône manque ? On l'ajoute ICI (et dans la charte), jamais en import direct.
 */
import {
  Activity, Archive, ArrowLeft, ArrowRight, ArrowUpDown, ArrowUpRight, AtSign, Bell, Bot, Box, Building2,
  Calendar, CalendarClock, ChartColumn, ChartLine, Check, ChevronDown, ChevronLeft, ChevronRight, CircleAlert,
  CircleCheck, CircleHelp, CircleX, Clapperboard, Clock, Command, Copy, CreditCard, Download, Ellipsis, Eye,
  EyeOff, FileText, Handshake, KeySquare, Laptop, MapPin, MessageSquareQuote, Minus, Newspaper, Package, PartyPopper, Rss, ShieldAlert, Fingerprint, Folder, Globe, GripVertical, History, House, Image, Inbox, Info, KeyRound,
  Languages, LayoutDashboard, LayoutGrid, Link, ListFilter, LoaderCircle, Lock, LockOpen, LogOut, Mail,
  Maximize2, Megaphone, Menu, MessageSquare, MessagesSquare, Mic, Minimize2, Monitor, Moon, PanelLeft,
  Paperclip, Pause, Pencil, PenTool, Phone, Pin, Play, Plus, Radio, Redo2, RefreshCw, Search, SendHorizontal, Settings,
  Share, ShieldCheck, Smartphone, Sparkles, SquareKanban, Star, StickyNote, Sun, Tag, Trash2, TriangleAlert,
  Undo2, Upload, UserRound, UsersRound, Vault, Video, X,
  type LucideIcon,
} from "lucide-react";
import clsx from "clsx";
import type { CSSProperties } from "react";

export const icons = {
  // Actions
  add: Plus,
  remove: Minus,
  edit: Pencil,
  delete: Trash2,
  close: X,
  confirm: Check,
  more: Ellipsis,
  search: Search,
  filter: ListFilter,
  sort: ArrowUpDown,
  copy: Copy,
  share: Share,
  download: Download,
  upload: Upload,
  send: SendHorizontal,
  attach: Paperclip,
  link: Link,
  external: ArrowUpRight,
  refresh: RefreshCw,
  undo: Undo2,
  redo: Redo2,
  archive: Archive,
  pin: Pin,
  favorite: Star,
  drag: GripVertical,
  expand: Maximize2,
  collapse: Minimize2,
  play: Play,
  pause: Pause,
  // Navigation
  back: ArrowLeft,
  next: ArrowRight,
  chevronLeft: ChevronLeft,
  chevronRight: ChevronRight,
  disclosure: ChevronDown,
  home: House,
  dashboard: LayoutDashboard,
  apps: LayoutGrid,
  menu: Menu,
  sidebar: PanelLeft,
  command: Command,
  settings: Settings,
  notifications: Bell,
  inbox: Inbox,
  history: History,
  logout: LogOut,
  rss: Rss,
  // Objets
  user: UserRound,
  team: UsersRound,
  company: Building2,
  deal: Handshake,
  product: Package,
  license: KeySquare,
  testimonial: MessageSquareQuote,
  article: Newspaper,
  location: MapPin,
  mail: Mail,
  mention: AtSign,
  phone: Phone,
  message: MessageSquare,
  calendar: Calendar,
  time: Clock,
  file: FileText,
  folder: Folder,
  image: Image,
  video: Video,
  mic: Mic,
  tag: Tag,
  billing: CreditCard,
  chart: ChartLine,
  bars: ChartColumn,
  language: Languages,
  web: Globe,
  desktop: Monitor,
  mobile: Smartphone,
  laptop: Laptop,
  // Sécurité
  lock: Lock,
  unlock: LockOpen,
  key: KeyRound,
  passkey: Fingerprint,
  secure: ShieldCheck,
  securityAlert: ShieldAlert,
  show: Eye,
  hide: EyeOff,
  // États (toujours accompagnés d'un mot)
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleAlert,
  info: Info,
  help: CircleHelp,
  failed: CircleX,
  celebrate: PartyPopper, // une seule fois : abonnement activé
  loading: LoaderCircle,
  // Thème
  light: Sun,
  dark: Moon,
  system: Monitor,
  // IA : réservé aux fonctions où l'IA agit (« l'IA t'aide à… »)
  ai: Sparkles,
  agent: Bot,
} satisfies Record<string, LucideIcon>;

/** Glyphe de chaque produit, quand le picto 3D est trop petit (moins de 20 px) ou interdit. */
export const productGlyphs = {
  compte: Box,
  lamio: MessagesSquare,
  cairn: Vault,
  tickup: SquareKanban,
  stickup: StickyNote,
  alfred: CalendarClock,
  metricove: Megaphone,
  nino: Clapperboard,
  maya: Radio,
  orbi: Activity,
  devsign: PenTool,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;

/** Taille → trait : le trait visible reste entre 1.2 et 1.5 px, comme le texte Geist 400-500. */
const sizes = {
  xs: { px: 14, stroke: 2 },   // badges, champs denses
  sm: { px: 16, stroke: 1.8 }, // défaut : boutons, nav, listes
  lg: { px: 20, stroke: 1.6 }, // barres d'outils, en-têtes, tuiles d'état vide
  xl: { px: 24, stroke: 1.5 }, // mobile, onglets du bas
  "2xl": { px: 28, stroke: 1.4 }, // site public, cartes de fonctions
} as const;
export type IconSize = keyof typeof sizes;

export function Icon({
  name,
  size = "sm",
  label,
  className,
  spin,
  style,
  strokeWidth,
}: {
  name: IconName;
  size?: IconSize;
  /** Donner un label si l'icône est seule (bouton-icône) ; sinon elle est décorative. */
  label?: string;
  className?: string;
  spin?: boolean;
  style?: CSSProperties;
  /** Seulement pour un dessin hors interface (maquette du site) ; sinon le trait suit la taille. */
  strokeWidth?: number;
}) {
  const Glyph = icons[name];
  const s = sizes[size];
  return (
    <Glyph
      width={s.px}
      height={s.px}
      strokeWidth={strokeWidth ?? s.stroke}
      style={style}
      className={clsx("shrink-0", (spin || name === "loading") && "spinner", className)}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
      focusable="false"
    />
  );
}

/** Tuile d'icône : états vides, cartes de fonctions, onboarding. 40 px, rayon 10, accent doux. */
export function IconTile({ name, className }: { name: IconName; className?: string }) {
  return (
    <span className={clsx("inline-flex size-10 items-center justify-center rounded-[10px] bg-accent-soft text-accent", className)}>
      <Icon name={name} size="lg" />
    </span>
  );
}
