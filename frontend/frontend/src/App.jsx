import { Navigate, Route, Routes } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import AdminHospitalDashboardPage from "./pages/AdminHospitalDashboardPage";
import PatientDashboardPage from "./pages/PatientDashboardPage";
import PatientDetailPage from "./pages/PatientDetailPage";
import ProfilePage from "./pages/ProfilePage";
import NotFoundPage from "./pages/NotFoundPage";
import AppLayout from "./layouts/AppLayout";
import { useAuth } from "./hooks/useAuth";

function ProtectedRoute({ roles, children }) {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) return <div className="p-8">Loading...</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user?.role)) return <Navigate to="/profile" replace />;

  return children;
}

export default function App() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route
          index
          element={user?.role === "patient" ? <Navigate to="/patient" replace /> : <Navigate to="/admin" replace />}
        />
        <Route
          path="admin"
          element={
            <ProtectedRoute roles={["admin", "doctor"]}>
              <AdminHospitalDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/patients/:id"
          element={
            <ProtectedRoute roles={["admin", "doctor"]}>
              <PatientDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="patient"
          element={
            <ProtectedRoute roles={["patient"]}>
              <PatientDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route path="profile" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
