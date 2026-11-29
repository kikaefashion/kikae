import AppTabs from '@/components/navigation/app-tabs';

// The headless `Tabs` navigator falls back to the alphabetically-first route
// (`discover`) when no anchor is set, which broke deep links and redirects to
// `/` (they landed on `/discover`). Pin the initial route to the Home tab.
export const unstable_settings = {
  anchor: 'index',
};

export default function TabsLayout() {
  return <AppTabs />;
}
