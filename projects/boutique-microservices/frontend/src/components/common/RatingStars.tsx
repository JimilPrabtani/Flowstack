import React from 'react';
import { Box, Typography } from '@mui/material';
import { Star as StarIcon, StarBorder as StarBorderIcon } from '@mui/icons-material';
import { palette } from '../../theme';

interface RatingStarsProps {
  rating?: number;
  reviewCount?: number;
  showCount?: boolean;
}

const RatingStars: React.FC<RatingStarsProps> = ({ rating = 0, reviewCount, showCount = true }) => {
  if (!rating) return null;
  const full = Math.round(rating);
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.35 }} aria-label={`Rated ${rating} out of 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Box key={i} sx={{ display: 'flex', color: i < full ? palette.ink : palette.faint }}>
          {i < full ? <StarIcon sx={{ fontSize: '0.95rem' }} /> : <StarBorderIcon sx={{ fontSize: '0.95rem' }} />}
        </Box>
      ))}
      {showCount && (
        <Typography variant="caption" sx={{ color: palette.muted, ml: 0.4 }}>
          {rating.toFixed(1)} ({reviewCount ?? 0})
        </Typography>
      )}
    </Box>
  );
};

export default RatingStars;
