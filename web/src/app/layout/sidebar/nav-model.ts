export type NavIcon =
  | 'dashboard'
  | 'time'
  | 'trending'
  | 'globe'
  | 'research'
  | 'settings';

export interface NavItem {
  label: string;
  path: string;
  icon: NavIcon;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export function buildNavGroups(symbol: string): NavGroup[] {
  return [
    {
      label: '',
      items: [
        { label: 'Dashboard', path: '/dashboard', icon: 'dashboard' },
        { label: 'Global Markets', path: '/markets', icon: 'globe' },
        { label: 'Market Clock', path: '/markets/clock', icon: 'time' },
        { label: 'Discover', path: '/discover', icon: 'trending' },
        { label: 'Research', path: `/asset/${symbol}`, icon: 'research' },
      ],
    },
    {
      label: 'Settings',
      items: [
        { label: 'Settings & data status', path: '/system/api-health', icon: 'settings' },
      ],
    },
  ];
}
