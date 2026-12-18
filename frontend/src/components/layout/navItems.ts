import {
  CalendarClock,
  LayoutGrid,
  Pill,
  ShieldAlert,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { to: '/today', label: 'Today', icon: CalendarClock },
  { to: '/medicines', label: 'Medicines', icon: Pill },
  { to: '/safety', label: 'Safety', icon: ShieldAlert },
  { to: '/family', label: 'Family', icon: Users },
  { to: '/all', label: 'All', icon: LayoutGrid },
];
