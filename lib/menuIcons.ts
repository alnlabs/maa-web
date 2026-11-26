import type { LucideIcon } from "lucide-react";
import {
  Bell,
  Briefcase,
  Building2,
  ClipboardList,
  Database,
  Home,
  IndianRupee,
  Settings2,
  Shield,
  Type,
  Users,
} from "lucide-react";
import type { MenuIconName } from "@society/contract";

export const MENU_ICONS: Record<MenuIconName, LucideIcon> = {
  home: Home,
  users: Users,
  "clipboard-list": ClipboardList,
  bell: Bell,
  "indian-rupee": IndianRupee,
  "settings-2": Settings2,
  "building-2": Building2,
  shield: Shield,
  briefcase: Briefcase,
  database: Database,
  type: Type,
};
