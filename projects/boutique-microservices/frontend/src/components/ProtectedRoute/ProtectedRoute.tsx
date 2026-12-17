import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Container, Skeleton, Box } from '@mui/material';
import { useAuth } from '../../contexts/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <Container maxWidth="sm" sx={{ py: 6 }}>
        <Box aria-label="Loading your account">
          <Skeleton variant="text" height={40} width="55%" sx={{ mb: 2 }} />
          <Skeleton variant="rectangular" height={320} />
        </Box>
      </Container>
    );
  }

  if (!isAuthenticated) {
    const target = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(target)}`} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
