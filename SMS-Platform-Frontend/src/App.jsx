import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { PageTitleProvider } from "./context/PageTitleContext";
 
import MainLayout from "./component/Layouts/MainLayout";
import AdminLayout from "./Admin Panel/Layouts/AdminLayout";
import Dashboard from "./pages/dashboard/Dashboard";
import ContactListHome from "./pages/contact_list/ContactListHome";
import Campaigns from "./pages/campaign/Campaigns";
import TemplateListTable from "./pages/TemplateList/TemplateListTable";
import Reports from "./pages/reports/Reports";
import AddTemplate from "./pages/TemplateList/AddTemplate";
import EditTemplate from "./pages/TemplateList/EditTemplate";
import ViewTemplate from "./pages/TemplateList/ViewTemplate";
import SignUp from "./pages/SignUp/SignUp";
import SignIn from "./pages/SignIn/SignIn";
import MasksPage from "./pages/Masks/MasksPage";
import EditMaskPage from "./pages/Masks/EditMaskPage";
import WalletPage from "./pages/Wallet/WalletPage";
import ProfilePage from "./pages/Profile/ProfilePage";
import IndivialSms from "./pages/send_sms/individual_sms/IndivialSms";
import BulkSms from "./pages/send_sms/bulk_sms/BulkSms";
import AdminProfilePage from "./Admin Panel/pages/Profile/AdminProfilePage";
import MaskManagePage from "./Admin Panel/pages/mask-manage/MaskManagePage";
import AdminNewDashboard from "./Admin Panel/pages/dashboard-page/dashboard";
import AdminUserMange from "./Admin Panel/pages/user-mange/AdminUserMange";  
import CustomerReports from "./Admin Panel/pages/contact-Report-page/Reportcontact";  
import AccountBalancePage from "./Admin Panel/pages/Acc-balance-page/acc-balancepage.jsx";
// import WalletTransactionsPage from "./Admin Panel/pages/wallet-transactions/WalletTransactionsPage";
 
function ProtectedRoute({ children }) {
  const { user } = useAuth();
  
  if (!user) {
    // Redirect to /signin if not authenticated
    return <Navigate to="/signin" replace />;
  }
  
  return children;
}

// AdminRoute component to guard admin routes
function AdminRoute({ children }) {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return <div>Loading authentication...</div>;  
  }
  
  if (!user) {
    return <Navigate to="/signin" replace />;
  }
  
  if (user.role !== 'admin') {
     return <Navigate to="/" replace />;
  }
  
  return children;
}

 function PublicRoute({ children }) {
  const { user } = useAuth();
  
  if (user) {
     if (user.role === 'admin') {
      return <Navigate to="/admin/dashboard-new" replace />;
    } else {
      return <Navigate to="/" replace />;
    }
  }
  
  return children;
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <PageTitleProvider>
          <Routes>
            {/* Public Routes - only accessible when not logged in */}
            <Route path="/signin" element={
              <PublicRoute>
                <SignIn />
              </PublicRoute>
            } />
            <Route path="/signup" element={
              <PublicRoute>
                <SignUp />
              </PublicRoute>
            } />

            {/* Admin Routes */}
            <Route 
              path="/admin"
              element={
                <AdminRoute>
                  <AdminLayout />
                </AdminRoute>
              }
            >
              <Route index element={<Navigate to="/admin/dashboard-new" replace />} />
              <Route path="dashboard-new" element={<AdminNewDashboard />} />
              <Route path="profile" element={<AdminProfilePage />} />
              <Route path="mask-requests" element={<MaskManagePage />} />
              <Route path="account-balance" element={<AccountBalancePage />} />
              {/* <Route path="wallet-transactions" element={<WalletTransactionsPage />} /> */}
              <Route path="customer-report" element={<CustomerReports />} />
              <Route path="user-mange" element={<AdminUserMange />} /> {/* New AdminUserMange Route */}
            </Route>

            {/* Protected Routes - only accessible when logged in */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <MainLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="contact_list" element={<ContactListHome />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="template_list" element={<TemplateListTable />} />
              <Route path="templates/add" element={<AddTemplate />} />
              <Route path="templates/edit/:id" element={<EditTemplate />} />
              <Route path="templates/view/:id" element={<ViewTemplate />} />
              <Route path="masks" element={<MasksPage />} />
              <Route path="edit-mask/:id" element={<EditMaskPage />} />
              <Route path="wallet" element={<WalletPage />} />
              <Route path="campaigns" element={<Campaigns />} />
              <Route path="reports" element={<Reports />} />
              <Route path="send_sms/individual" element={<IndivialSms />} />
              <Route path="send_sms/bulk" element={<BulkSms />} />
              <Route path="reports/customer" element={<Reports />} /> {/* Changed to use Reports component */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </PageTitleProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;