import { Navigate, Route, Routes } from 'react-router';
import { Layout } from './presentation/components/Layout';
import { FiltersProvider } from './presentation/hooks/useFilters';
import { ControlPage } from './presentation/pages/ControlPage';
import { EventsPage } from './presentation/pages/EventsPage';
import { OverviewPage } from './presentation/pages/OverviewPage';
import { SitesPage } from './presentation/pages/SitesPage';

export function App() {
  return (
    <FiltersProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<ControlPage />} />
          <Route path="apercu" element={<OverviewPage />} />
          <Route path="events" element={<EventsPage />} />
          <Route path="sites" element={<SitesPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </FiltersProvider>
  );
}
