import React, { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  Button,
  Grid,
  IconButton,
  Alert,
  Snackbar,
} from '@mui/material';
import {
  Add as AddIcon,
  Remove as RemoveIcon,
  DeleteOutline as DeleteIcon,
  ShoppingBagOutlined as BagIcon,
  ArrowForward as ArrowIcon,
} from '@mui/icons-material';
import { useCart } from '../../contexts/CartContext';
import { Product } from '../../types';
import { productService } from '../../services/productService';
import { formatPrice } from '../../config/store';
import { palette } from '../../theme';
import ProductCard from '../../components/common/ProductCard';
import Reveal from '../../components/common/Reveal';

const Cart: React.FC = () => {
  const { items, total, itemCount, removeItem, updateQuantity, clearCart } = useCart();
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [snackbar, setSnackbar] = useState('');

  useEffect(() => {
    let cancelled = false;
    productService.getAll().then((all) => {
      if (cancelled) return;
      const inCart = new Set(items.map((i) => i.id));
      setSuggestions(all.filter((p) => !inCart.has(p.id)).slice(0, 4));
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  const handleRemove = (cartKey: string, name: string) => {
    removeItem(cartKey);
    setSnackbar(`${name} removed from your bag`);
  };

  const summaryRow = (label: React.ReactNode, value: string, strong = false) => (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', py: 0.55 }}>
      <Typography variant={strong ? 'subtitle1' : 'body2'} color={strong ? 'text.primary' : 'text.secondary'} sx={{ fontWeight: strong ? 700 : 400 }}>
        {label}
      </Typography>
      <Typography variant={strong ? 'subtitle1' : 'body2'} sx={{ fontWeight: strong ? 700 : 500 }}>
        {value}
      </Typography>
    </Box>
  );

  if (items.length === 0) {
    return (
      <Container maxWidth="lg" sx={{ py: { xs: 5, md: 7 } }}>
        <Reveal>
          <BagIcon sx={{ fontSize: 44, color: palette.faint, mb: 2 }} />
          <Typography variant="h1" component="h1" gutterBottom sx={{ fontSize: 'clamp(2.5rem, 6vw, 5rem)' }}>
            Your bag is empty
          </Typography>
        </Reveal>
        <Reveal delay={90}>
          <Typography variant="body1" color="text.secondary" paragraph sx={{ maxWidth: '52ch', fontSize: '1.125rem' }}>
            Nothing here yet, but the new season is. Start with the pieces everyone is wearing.
          </Typography>
          <Button variant="contained" size="large" component={RouterLink} to="/products?sort=newest" endIcon={<ArrowIcon />} sx={{ mt: 1.5 }}>
            Start shopping
          </Button>
        </Reveal>
        {suggestions.length > 0 && (
          <Box sx={{ mt: { xs: 8, md: 12 } }}>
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
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3.5, md: 5 } }}>
      <Typography variant="h1" component="h1" gutterBottom sx={{ fontSize: 'clamp(2.5rem, 6vw, 5rem)' }}>
        Your bag
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3.5 }}>
        {itemCount} {itemCount === 1 ? 'item' : 'items'}
      </Typography>

      <Grid container spacing={{ xs: 3, md: 5 }}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Box sx={{ borderTop: `1px solid ${palette.line}` }}>
            {items.map((item) => (
              <Box key={item.cartKey} sx={{ display: 'flex', gap: { xs: 2, sm: 2.5 }, py: 2.75, borderBottom: `1px solid ${palette.line}` }}>
                <Box
                  component={RouterLink}
                  to={`/products/${item.id}`}
                  sx={{ width: { xs: 84, sm: 110 }, aspectRatio: '4 / 5', flexShrink: 0, backgroundColor: palette.surface, overflow: 'hidden', display: 'block' }}
                >
                  <Box component="img" src={item.imageUrl} alt={item.name} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </Box>
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5 }}>
                    <Box>
                      <Typography variant="subtitle1" component={RouterLink} to={`/products/${item.id}`} sx={{ color: palette.ink, textDecoration: 'none', fontWeight: 600, '&:hover': { textDecoration: 'underline', textUnderlineOffset: 3 } }}>
                        {item.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {item.category}
                        {item.selectedSize ? ` · Size ${item.selectedSize}` : ''}
                        {item.selectedColor ? ` · ${item.selectedColor}` : ''}
                      </Typography>
                    </Box>
                    <IconButton
                      size="small"
                      aria-label={`Remove ${item.name} from bag`}
                      onClick={() => handleRemove(item.cartKey, item.name)}
                      sx={{ alignSelf: 'flex-start' }}
                    >
                      <DeleteIcon sx={{ fontSize: '1.1rem' }} />
                    </IconButton>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 2, flexWrap: 'wrap', gap: 1.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', border: `1px solid ${palette.line}` }}>
                      <IconButton
                        size="small"
                        aria-label="Decrease quantity"
                        disabled={item.quantity <= 1}
                        onClick={() => updateQuantity(item.cartKey, item.quantity - 1)}
                      >
                        <RemoveIcon sx={{ fontSize: '0.95rem' }} />
                      </IconButton>
                      <Typography sx={{ minWidth: 32, textAlign: 'center', fontWeight: 600 }} aria-live="polite">
                        {item.quantity}
                      </Typography>
                      <IconButton
                        size="small"
                        aria-label="Increase quantity"
                        disabled={item.quantity >= (item.inventory ?? 99)}
                        onClick={() => updateQuantity(item.cartKey, item.quantity + 1)}
                      >
                        <AddIcon sx={{ fontSize: '0.95rem' }} />
                      </IconButton>
                    </Box>
                    <Box sx={{ textAlign: 'right' }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                        {formatPrice(item.price * item.quantity)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatPrice(item.price)} each
                      </Typography>
                    </Box>
                  </Box>
                </Box>
              </Box>
            ))}
          </Box>

          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, mt: 2.5, flexWrap: 'wrap' }}>
            <Button variant="outlined" component={RouterLink} to="/products">
              Continue shopping
            </Button>
            <Button
              variant="text"
              onClick={() => {
                clearCart();
                setSnackbar('Bag cleared');
              }}
              sx={{ color: palette.sale }}
            >
              Clear bag
            </Button>
          </Box>

          {suggestions.length > 0 && (
            <Box sx={{ mt: 7 }}>
              <Typography variant="h2" component="h2" gutterBottom sx={{ fontSize: '1.5rem' }}>
                Complete the look
              </Typography>
              <Grid container spacing={{ xs: 2, md: 3 }} sx={{ mt: 1 }}>
                {suggestions.map((p, i) => (
                  <Grid size={{ xs: 6, md: 4 }} key={p.id}>
                    <Reveal delay={i * 70}>
                      <ProductCard product={p} />
                    </Reveal>
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Box sx={{ position: { md: 'sticky' }, top: { md: 128 }, backgroundColor: palette.surface, p: { xs: 2.5, md: 3 } }}>
            <Typography variant="h3" component="h2" gutterBottom sx={{ fontSize: '1.2rem' }}>
              Order summary
            </Typography>

            {summaryRow('Order total', formatPrice(total), true)}

            <Button variant="contained" size="large" fullWidth component={RouterLink} to="/checkout" endIcon={<ArrowIcon />} sx={{ mt: 2 }}>
              Checkout
            </Button>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', mt: 1.5 }}>
              Demo order. No payment is collected.
            </Typography>
          </Box>
        </Grid>
      </Grid>

      <Snackbar open={Boolean(snackbar)} autoHideDuration={3200} onClose={() => setSnackbar('')} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert onClose={() => setSnackbar('')} severity="info" sx={{ borderRadius: 2 }}>
          {snackbar}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default Cart;
