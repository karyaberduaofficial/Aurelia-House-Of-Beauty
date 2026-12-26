import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { BeautyFlowProvider } from './store/BeautyFlowContext';
import { ToastViewport } from './components/ui/Toast';
import { CustomerLayout } from './components/customer/CustomerLayout';
import { LandingPage } from './pages/customer/LandingPage';
import { CatalogPage } from './pages/customer/CatalogPage';
import { StaffPage } from './pages/customer/StaffPage';
import { FacilitiesLocationPage } from './pages/customer/FacilitiesLocationPage';
import { BookingPage } from './pages/customer/BookingPage';
import { CustomerPortalPage } from './pages/customer/CustomerPortalPage';
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminOperationsPage } from './pages/admin/AdminOperationsPage';
import { AdminPosTreatmentPage } from './pages/admin/AdminPosTreatmentPage';
import { AdminQaStaffCmsPage } from './pages/admin/AdminQaStaffCmsPage';
import { AdminInventoryPage } from './pages/admin/AdminInventoryPage';
import { OwnerLayout } from './pages/owner/OwnerLayout';
import { OwnerBiDashboardPage } from './pages/owner/OwnerBiDashboardPage';
import { OwnerGovernancePage } from './pages/owner/OwnerGovernancePage';

export default function App() {
  return (
    <BeautyFlowProvider>
      <BrowserRouter>
        <Routes>
          {/* Customer Public & Registered PWA */}
          <Route path="/" element={<CustomerLayout><LandingPage /></CustomerLayout>} />
          <Route path="/layanan" element={<CustomerLayout><CatalogPage /></CustomerLayout>} />
          <Route path="/tim" element={<CustomerLayout><StaffPage /></CustomerLayout>} />
          <Route path="/ruangan" element={<CustomerLayout><FacilitiesLocationPage /></CustomerLayout>} />
          <Route path="/booking" element={<CustomerLayout><BookingPage /></CustomerLayout>} />
          <Route path="/portal" element={<CustomerLayout><CustomerPortalPage /></CustomerLayout>} />

          {/* Management PWA — Admin Operations */}
          <Route path="/admin" element={<AdminLayout><AdminOperationsPage /></AdminLayout>} />
          <Route path="/admin/pos" element={<AdminLayout><AdminPosTreatmentPage /></AdminLayout>} />
          <Route path="/admin/qa-staf" element={<AdminLayout><AdminQaStaffCmsPage /></AdminLayout>} />
          <Route path="/admin/inventory" element={<AdminLayout><AdminInventoryPage /></AdminLayout>} />

          {/* Management PWA — Owner Executive BI & Governance */}
          <Route path="/owner" element={<OwnerLayout><OwnerBiDashboardPage /></OwnerLayout>} />
          <Route path="/owner/governance" element={<OwnerLayout><OwnerGovernancePage /></OwnerLayout>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastViewport />
      </BrowserRouter>
    </BeautyFlowProvider>
  );
}
