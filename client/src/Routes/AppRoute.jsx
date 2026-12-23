import { lazy, Suspense } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import LoginPage from "../pages/LoginPage";
import RegisterPage from "../pages/RegisterPage";
import ProtectedRoute from "../components/ProtectedRoute";
import AdminLayout from "../pages/AdminLayout";
import { useAuth } from "../contexts/AuthContext";
const AdminDashboard = lazy(() => import("../pages/AdminDashboard"));
const AdminCategories = lazy(() => import("../pages/AdminCategories"));
const AdminProducts = lazy(() => import("../pages/AdminProducts"));
const StoreSetupPage = lazy(() => import("../pages/StoreSetupPage"));
const AdminProfile = lazy(() => import("../pages/AdminProfile"));
const CustomersPage = lazy(() => import("../pages/CustomersPage"));
const KhataDetailPage = lazy(() => import("../pages/KhataDetailPage"));

// bills page. 
const AdminBills = lazy(() => import("../pages/AdminBills"));
const CreateBill = lazy(() => import("../pages/CreateBill"));
const ViewBill = lazy(() => import("../pages/ViewBill"));
const EditBill = lazy(() => import("../pages/EditBill"));


const AdminSetupGate = ({ children }) => {
  const { user } = useAuth();
  const location = useLocation();
  const onSetupPage = location.pathname === "/admin/store-setup";

  if (!user) return children;

  if (!user.storeProfileCompleted && !onSetupPage) {
    return <Navigate to="/admin/store-setup" replace />;
  }

  if (user.storeProfileCompleted && onSetupPage) {
    return <Navigate to="/admin" replace />;
  }

  return children;
};

const AppRoute = () => {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-primary text-text-secondary text-sm">
          Loading…
        </div>
      }
    >
    <Routes>
      {/* Public routes */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<LoginPage />} />
        <Route path="/reset-password" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Admin routes — single ProtectedRoute wraps the whole layout */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["ADMIN"]}>
              <AdminSetupGate>
                <AdminLayout />
              </AdminSetupGate>
            </ProtectedRoute>
          }
        >
          {/* /admin/store-setup */}
          <Route path="store-setup" element={<StoreSetupPage />} />

          {/* index — /admin */}
          <Route index element={<AdminDashboard />} />

          {/* /admin/categories */}
          <Route path="categories" element={<AdminCategories />} />

          {/* /admin/products */}
          <Route path="products" element={<AdminProducts />} />

          {/* /admin/sales */}

          {/* /admin/analytics */}

          {/* /admin/customers */}
          <Route path="customers" element={<CustomersPage />} />

          {/* /admin/customers/:customerId/khata */}
          <Route path="customers/:customerId/khata" element={<KhataDetailPage />} />

          {/* /admin/bulk-purchases */}

          {/* /admin/bulk-purchases/:id */}


          {/* /admin/profile */}
          <Route path="profile" element={<AdminProfile />} />

          {/* /admin/bills */}
          <Route path="bills">
            <Route index element={<AdminBills />} />
            <Route path="create" element={<CreateBill />} />
            <Route path=":id" element={<ViewBill />} />
            <Route path=":id/edit" element={<EditBill />} />
          </Route>
        </Route>

        {/* Catch all */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Suspense>
  );
};

        export default AppRoute;