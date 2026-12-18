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
  { to: '/app/today', label: 'Today', icon: CalendarClock },
  { to: '/app/medicines', label: 'Medicines', icon: Pill },
  { to: '/app/safety', label: 'Safety', icon: ShieldAlert },
  { to: '/app/family', label: 'Family', icon: Users },
  { to: '/app/all', label: 'All', icon: LayoutGrid },
];
