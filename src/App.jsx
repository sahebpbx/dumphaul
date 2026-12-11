import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AppShell from './components/layout/AppShell';
import Dashboard from './pages/Dashboard';
import Fleet from './pages/Fleet';
import Dispatch from './pages/Dispatch';
import Drivers from './pages/Drivers';
import Clients from './pages/Clients';
import Vendors from './pages/Vendors';
import Invoices from './pages/Invoices';
import Payroll from './pages/Payroll';
import Settings from './pages/Settings';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppShell />}>
          <Route index element={<Dashboard />} />
          <Route path="fleet" element={<Fleet />} />
          <Route path="fleet/trailers" element={<Fleet />} />
          <Route path="dispatch" element={<Dispatch />} />
          <Route path="drivers" element={<Drivers />} />
          <Route path="clients" element={<Clients />} />
          <Route path="vendors" element={<Vendors />} />
          <Route path="invoices" element={<Invoices />} />
          <Route path="payroll" element={<Payroll />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;