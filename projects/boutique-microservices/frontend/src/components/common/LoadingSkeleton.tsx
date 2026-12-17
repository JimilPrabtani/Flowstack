import React from 'react';
import { Skeleton, Box, Grid } from '@mui/material';

interface LoadingSkeletonProps {
  variant?: 'product' | 'list' | 'detail';
  count?: number;
}

const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({ variant = 'product', count = 8 }) => {
  if (variant === 'detail') {
    return (
      <Grid container spacing={4} aria-label="Loading product">
        <Grid size={{ xs: 12, md: 6 }}>
          <Skeleton variant="rectangular" sx={{ aspectRatio: '4 / 5', width: '100%' }} />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Skeleton variant="text" height={24} width="35%" sx={{ mb: 1.5 }} />
          <Skeleton variant="text" height={44} width="70%" sx={{ mb: 2 }} />
          <Skeleton variant="text" height={28} width="40%" sx={{ mb: 3 }} />
          <Skeleton variant="text" height={18} width="90%" sx={{ mb: 1 }} />
          <Skeleton variant="text" height={18} width="80%" sx={{ mb: 3 }} />
          <Box sx={{ display: 'flex', gap: 1, mb: 3 }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} variant="rectangular" width={48} height={44} />
            ))}
          </Box>
          <Skeleton variant="rectangular" height={52} width="70%" />
        </Grid>
      </Grid>
    );
  }

  return (
    <Grid container spacing={{ xs: 2, md: 3 }} aria-label="Loading products">
      {Array.from({ length: count }).map((_, i) => (
        <Grid
          size={
            variant === 'list'
              ? { xs: 12 }
              : { xs: 6, sm: 4, lg: 3 }
          }
          key={i}
        >
          <Skeleton variant="rectangular" sx={{ aspectRatio: '4 / 5', width: '100%' }} />
          <Skeleton variant="text" height={20} width="80%" sx={{ mt: 1.5 }} />
          <Skeleton variant="text" height={16} width="50%" />
        </Grid>
      ))}
    </Grid>
  );
};

export default LoadingSkeleton;
