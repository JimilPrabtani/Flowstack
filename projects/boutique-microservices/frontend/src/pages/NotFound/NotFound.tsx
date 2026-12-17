import React, { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Container, Typography, Box, Button, Grid } from '@mui/material';
import { Product } from '../../types';
import { productService } from '../../services/productService';
import { palette } from '../../theme';
import ProductCard from '../../components/common/ProductCard';
import Reveal from '../../components/common/Reveal';

const NotFound: React.FC = () => {
  const [suggestions, setSuggestions] = useState<Product[]>([]);

  useEffect(() => {
    let cancelled = false;
    productService.getAll().then((all) => {
      if (!cancelled) setSuggestions(all.slice(0, 4));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 6, md: 9 } }}>
      <Box sx={{ textAlign: 'center', maxWidth: 640, mx: 'auto' }}>
        <Reveal>
          <Typography variant="h1" component="p" sx={{ fontSize: 'clamp(4rem, 12vw, 7rem)', color: palette.surfaceStrong, fontWeight: 700, lineHeight: 1, mb: 1 }}>
            404
          </Typography>
          <Typography variant="h1" component="h1" gutterBottom sx={{ fontSize: 'clamp(1.8rem, 3.5vw, 2.5rem)' }}>
            This page has wandered off
          </Typography>
          <Typography variant="body1" color="text.secondary" paragraph sx={{ maxWidth: '46ch', mx: 'auto' }}>
            The link may be old, or the piece may have sold out. The full collection is one tap away.
          </Typography>
        </Reveal>
        <Reveal delay={100}>
          <Box sx={{ display: 'flex', gap: 1.25, justifyContent: 'center', flexWrap: 'wrap', mt: 3 }}>
            <Button variant="contained" size="large" component={RouterLink} to="/products">
              Shop all products
            </Button>
            <Button variant="outlined" size="large" component={RouterLink} to="/">
              Back home
            </Button>
          </Box>
        </Reveal>
      </Box>

      {suggestions.length > 0 && (
        <Box sx={{ mt: { xs: 10, md: 13 } }}>
          <Reveal>
            <Typography variant="h2" component="h2" gutterBottom>
              Popular right now
            </Typography>
          </Reveal>
          <Grid container spacing={{ xs: 2, md: 3 }} sx={{ mt: 1 }}>
            {suggestions.map((p, i) => (
              <Grid size={{ xs: 6, md: 3 }} key={p.id}>
                <Reveal delay={i * 70}>
                  <ProductCard product={p} />
                </Reveal>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}
    </Container>
  );
};

export default NotFound;
