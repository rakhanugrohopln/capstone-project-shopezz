import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedAdminRoute({ children }) {
  const { admin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-admin-bg flex items-center justify-center text-admin-text">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-admin-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-admin-muted">Verifying administrator session...</p>
        </div>
      </div>
    );
  }

  if (!admin) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return children;
}
