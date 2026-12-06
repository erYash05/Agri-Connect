import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function ProtectedRoute({ roles, children }) {
  const { session } = useAuth();

  if (!session?.user) {
    return <Navigate to="/signin" replace />;
  }

  if (roles && roles.length && !roles.includes(session.user.role)) {
    return <Navigate to={`/dashboard/${session.user.role}`} replace />;
  }

  return children;
}
