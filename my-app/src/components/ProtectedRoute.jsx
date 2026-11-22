import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute({ children, allowedRoles }) {
  const { user, profile, loading } = useAuth();

  // Wait until Supabase finishes checking authentication
  if (loading) {
    return <div>Loading...</div>;
  }

  // Not logged in
  if (!user) {
    return <Navigate to="/" replace />;
  }

  // No profile or insufficient permissions
  if (!profile) {
    return <Navigate to="/" replace />;
  }

  // Check whether the user has permission to access this route
  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default ProtectedRoute;
