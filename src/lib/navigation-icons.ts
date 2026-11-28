import {
  BarChart3,
  Bell,
  Boxes,
  FileText,
  Folder,
  HelpCircle,
  Home,
  KeyRound,
  LayoutDashboard,
  LayoutGrid,
  ListTree,
  Lock,
  type LucideIcon,
  Menu,
  Package,
  Settings,
  Shield,
  ShoppingCart,
  SlidersHorizontal,
  Tags,
  UserCheck,
  UserCog,
  Users,
} from 'lucide-react'

const NAVIGATION_ICONS: Record<string, LucideIcon> = {
  LayoutDashboard,
  LayoutGrid,
  Package,
  Settings,
  Users,
  Shield,
  KeyRound,
  UserCheck,
  SlidersHorizontal,
  ListTree,
  Home,
  Folder,
  FileText,
  BarChart3,
  Boxes,
  ShoppingCart,
  Tags,
  Lock,
  UserCog,
  Menu,
  Bell,
  HelpCircle,
}

export const NAVIGATION_ICON_NAMES = Object.keys(NAVIGATION_ICONS)

export function getNavigationIcon(name?: string | null): LucideIcon {
  if (!name) return LayoutGrid
  return NAVIGATION_ICONS[name] ?? LayoutGrid
}
