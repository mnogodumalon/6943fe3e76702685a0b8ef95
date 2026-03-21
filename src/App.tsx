import { HashRouter, Routes, Route } from 'react-router-dom';
import { ActionsProvider } from '@/context/ActionsContext';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import WerkzeugePage from '@/pages/WerkzeugePage';
import MitarbeiterPage from '@/pages/MitarbeiterPage';
import WerkzeugausgabePage from '@/pages/WerkzeugausgabePage';
import WerkzeugzuweisungenPage from '@/pages/WerkzeugzuweisungenPage';
import WartungsprotokollePage from '@/pages/WartungsprotokollePage';

export default function App() {
  return (
    <HashRouter>
      <ActionsProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<DashboardOverview />} />
            <Route path="werkzeuge" element={<WerkzeugePage />} />
            <Route path="mitarbeiter" element={<MitarbeiterPage />} />
            <Route path="werkzeugausgabe" element={<WerkzeugausgabePage />} />
            <Route path="werkzeugzuweisungen" element={<WerkzeugzuweisungenPage />} />
            <Route path="wartungsprotokolle" element={<WartungsprotokollePage />} />
            <Route path="admin" element={<AdminPage />} />
          </Route>
        </Routes>
      </ActionsProvider>
    </HashRouter>
  );
}
