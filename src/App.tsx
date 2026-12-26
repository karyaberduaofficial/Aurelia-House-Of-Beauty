import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './store/AuthContext';
import { BeautyFlowProvider } from './store/BeautyFlowContext';
import { ToastViewport } from './components/ui/Toast';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { CustomerLayout } from './components/customer/CustomerLayout';
import { LandingPage } from './pages/customer/LandingPage';
import { CatalogPage } from './pages/customer/CatalogPage';
import { StaffPage } from './pages/customer/StaffPage';
import { FacilitiesLocationPage } from './pages/customer/FacilitiesLocationPage';
import { BookingPage } from './pages/customer/BookingPage';
import { CustomerPortalPage } from './pages/customer/CustomerPortalPage';
import { CheckInVerifyPage } from './pages/customer/CheckInVerifyPage';
import { RoleLoginPage } from './pages/auth/RoleLoginPage';
import { StaffPortalPage } from './pages/staff/StaffPortalPage';
import { ProfileManagementPage } from './pages/shared/ProfileManagementPage';
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminOperationsPage } from './pages/admin/AdminOperationsPage';
import { AdminPosTreatmentPage } from './pages/admin/AdminPosTreatmentPage';
import { AdminQaStaffCmsPage } from './pages/admin/AdminQaStaffCmsPage';
import { AdminInventoryPage } from './pages/admin/AdminInventoryPage';
import { OwnerLayout } from './pages/owner/OwnerLayout';
import { OwnerBiDashboardPage } from './pages/owner/OwnerBiDashboardPage';
import { OwnerGovernancePage } from './pages/owner/OwnerGovernancePage';
import { OwnerMembershipGooglePage } from './pages/owner/OwnerMembershipGooglePage';

export default function App() {
  return (
    <AuthProvider>
      <BeautyFlowProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Customer Website */}
            <Route path="/" element={<CustomerLayout><LandingPage /></CustomerLayout>} />
            <Route path="/layanan" element={<CustomerLayout><CatalogPage /></CustomerLayout>} />
            <Route path="/tim" element={<CustomerLayout><StaffPage /></CustomerLayout>} />
            <Route path="/ruangan" element={<CustomerLayout><FacilitiesLocationPage /></CustomerLayout>} />
            <Route path="/booking" element={<CustomerLayout><BookingPage /></CustomerLayout>} />
            <Route path="/checkin/:bookingCode" element={<CustomerLayout><CheckInVerifyPage /></CustomerLayout>} />

            {/* Dedicated Role-Separated Login & Registration Paths */}
            <Route path="/login" element={<RoleLoginPage role="customer" />} />
            <Route path="/login/customer" element={<RoleLoginPage role="customer" />} />
            <Route path="/login/staf" element={<RoleLoginPage role="staff" />} />
            <Route path="/login/admin" element={<RoleLoginPage role="admin" />} />
            <Route path="/login/owner" element={<RoleLoginPage role="owner" />} />

            {/* Protected Customer Portal & Profile Management */}
            <Route
              path="/portal"
              element={
                <ProtectedRoute allowedRoles={['customer']} primaryRole="customer">
                  <CustomerLayout><CustomerPortalPage /></CustomerLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/portal/profil"
              element={
                <ProtectedRoute allowedRoles={['customer']} primaryRole="customer">
                  <CustomerLayout><ProfileManagementPage /></CustomerLayout>
                </ProtectedRoute>
              }
            />

            {/* Protected Staff Portal & Profile Management */}
            <Route
              path="/staf"
              element={
                <ProtectedRoute allowedRoles={['staff']} primaryRole="staff">
                  <StaffPortalPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/staf/profil"
              element={
                <ProtectedRoute allowedRoles={['staff']} primaryRole="staff">
                  <div className="min-h-dvh bg-[#FAF7F4]">
                    <div className="border-b border-[#E8DFD7] bg-white px-6 py-3">
                      <a href="/staf" className="text-xs font-semibold text-[#B97883] hover:underline">
                        ← Kembali ke Portal Staf Layanan
                      </a>
                    </div>
                    <ProfileManagementPage />
                  </div>
                </ProtectedRoute>
              }
            />

            {/* Protected Admin Operations Dashboard & Profile Management */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']} primaryRole="admin">
                  <AdminLayout><AdminOperationsPage /></AdminLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/pos"
              element={
                <ProtectedRoute allowedRoles={['admin']} primaryRole="admin">
                  <AdminLayout><AdminPosTreatmentPage /></AdminLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/qa-staf"
              element={
                <ProtectedRoute allowedRoles={['admin']} primaryRole="admin">
                  <AdminLayout><AdminQaStaffCmsPage /></AdminLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/inventory"
              element={
                <ProtectedRoute allowedRoles={['admin']} primaryRole="admin">
                  <AdminLayout><AdminInventoryPage /></AdminLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/profil"
              element={
                <ProtectedRoute allowedRoles={['admin']} primaryRole="admin">
                  <AdminLayout><ProfileManagementPage /></AdminLayout>
                </ProtectedRoute>
              }
            />

            {/* Protected Owner Executive BI, Membership, Google Integration, Governance & Profile */}
            <Route
              path="/owner"
              element={
                <ProtectedRoute allowedRoles={['owner']} primaryRole="owner">
                  <OwnerLayout><OwnerBiDashboardPage /></OwnerLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/owner/membership"
              element={
                <ProtectedRoute allowedRoles={['owner']} primaryRole="owner">
                  <OwnerLayout><OwnerMembershipGooglePage /></OwnerLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/owner/governance"
              element={
                <ProtectedRoute allowedRoles={['owner']} primaryRole="owner">
                  <OwnerLayout><OwnerGovernancePage /></OwnerLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/owner/profil"
              element={
                <ProtectedRoute allowedRoles={['owner']} primaryRole="owner">
                  <OwnerLayout><ProfileManagementPage /></OwnerLayout>
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <ToastViewport />
        </BrowserRouter>
      </BeautyFlowProvider>
    </AuthProvider>
  );
}
