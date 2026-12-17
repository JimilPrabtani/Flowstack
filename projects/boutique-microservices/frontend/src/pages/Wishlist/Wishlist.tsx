import React, { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Container, Typography, Box, Button, Grid } from '@mui/material';
import { FavoriteBorder as WishlistIcon, ArrowForward as ArrowIcon } from '@mui/icons-material';
import { useWishlist } from '../../contexts/WishlistContext';
import { Product } from '../../types';
import { productService } from '../../services/productService';
import { palette } from '../../theme';
import ProductCard from '../../components/common/ProductCard';
import Reveal from '../../components/common/Reveal';

const Wishlist: React.FC = () => {
  const { items, clear } = useWishlist();
  const [suggestions, setSuggestions] = useState<Product[]>([]);

  useEffect(() => {
    if (items.length > 0) return;
    let cancelled = false;
    productService.getAll().then((all) => {
      if (!cancelled) setSuggestions(all.slice(0, 4));
    });
    return () => {
      cancelled = true;
    };
  }, [items.length]);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3.5, md: 5 } }}>
      <Reveal>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 2, flexWrap: 'wrap', mb: 3.5 }}>
        <Box>
          <Typography variant="h1" component="h1" gutterBottom sx={{ fontSize: 'clamp(2.5rem, 6vw, 5rem)', mb: 0.5 }}>
            Wishlist
          </Typography>
          <Typography variant="body1" color="text.secondary">
            {items.length} {items.length === 1 ? 'piece' : 'pieces'} saved for later
          </Typography>
        </Box>
        {items.length > 0 && (
          <Button variant="text" onClick={clear} sx={{ color: palette.sale, fontWeight: 600 }}>
            Clear wishlist
          </Button>
        )}
      </Box>
      </Reveal>

      {items.length === 0 ? (
        <>
          <Reveal>
            <Box sx={{ textAlign: 'center', py: { xs: 5, md: 7 } }}>
              <WishlistIcon sx={{ fontSize: 52, color: palette.faint, mb: 2 }} />
              <Typography variant="h2" component="h2" gutterBottom sx={{ fontSize: '1.6rem' }}>
                Nothing saved yet
              </Typography>
            </Box>
          </Reveal>
          <Reveal delay={90}>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="body1" color="text.secondary" paragraph sx={{ maxWidth: '44ch', mx: 'auto' }}>
                Tap the heart on any product and it will wait for you here, sizes, prices and all.
              </Typography>
              <Button variant="contained" size="large" component={RouterLink} to="/products" endIcon={<ArrowIcon />} sx={{ mt: 1.5 }}>
                Browse products
              </Button>
            </Box>
          </Reveal>
          {suggestions.length > 0 && (
            <Box sx={{ mt: { xs: 7, md: 10 } }}>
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
        </>
      ) : (
        <Grid container spacing={{ xs: 2, md: 3 }}>
          {items.map((product, i) => (
            <Grid size={{ xs: 6, sm: 4, md: 3 }} key={product.id}>
              <Reveal delay={(i % 4) * 70}>
                <ProductCard product={product} />
              </Reveal>
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
};

export default Wishlist;
