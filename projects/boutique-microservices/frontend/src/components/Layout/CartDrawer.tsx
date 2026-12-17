import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Drawer,
  Box,
  Typography,
  IconButton,
  Button,
  Divider,
} from '@mui/material';
import {
  Close as CloseIcon,
  Add as AddIcon,
  Remove as RemoveIcon,
  DeleteOutline as DeleteIcon,
  ShoppingBagOutlined as BagIcon,
} from '@mui/icons-material';
import { useCart } from '../../contexts/CartContext';
import { storeConfig, formatPrice } from '../../config/store';
import { palette } from '../../theme';

const CartDrawer: React.FC = () => {
  const { items, total, itemCount, drawerOpen, closeCart, updateQuantity, removeItem } = useCart();
  const navigate = useNavigate();

  const threshold = storeConfig.freeShippingThreshold;
  const progress = Math.min(100, (total / threshold) * 100);
  const away = Math.max(0, threshold - total);

  const go = (path: string) => {
    closeCart();
    navigate(path);
  };

  return (
    <Drawer
      anchor="right"
      open={drawerOpen}
      onClose={closeCart}
      PaperProps={{ sx: { width: { xs: '100%', sm: 420 }, maxWidth: '100vw' } }}
      aria-label="Shopping bag"
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2.5, py: 2 }}>
          <Typography variant="h4" component="h2" sx={{ fontSize: '1.15rem' }}>
            Your bag{itemCount > 0 ? ` (${itemCount})` : ''}
          </Typography>
          <IconButton onClick={closeCart} aria-label="Close bag" size="small">
            <CloseIcon />
          </IconButton>
        </Box>
        <Divider sx={{ borderColor: palette.line }} />

        {items.length === 0 ? (
          <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', px: 4, textAlign: 'center', gap: 1.5 }}>
            <BagIcon sx={{ fontSize: 44, color: palette.faint }} />
            <Typography variant="h3" sx={{ fontSize: '1.25rem' }}>
              Your bag is empty
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Beautiful things are waiting. Start with what is new.
            </Typography>
            <Button variant="contained" onClick={() => go('/products?sort=newest')} sx={{ mt: 1 }}>
              Shop new in
            </Button>
          </Box>
        ) : (
          <>
            <Box sx={{ px: 2.5, py: 2, backgroundColor: palette.surface }}>
              <Typography variant="body2">
                {away > 0 ? (
                  <>
                    You are <strong>{formatPrice(away)}</strong> away from free shipping
                  </>
                ) : (
                  <strong>Free shipping unlocked</strong>
                )}
              </Typography>
              <Box sx={{ height: 4, backgroundColor: palette.surfaceStrong, mt: 1.25, borderRadius: 2, overflow: 'hidden' }}>
                <Box
                  sx={{
                    height: '100%',
                    width: `${progress}%`,
                    backgroundColor: palette.ink,
                    transition: 'width 450ms ease',
                  }}
                />
              </Box>
            </Box>

            <Box className="slim-scroll" sx={{ flexGrow: 1, overflowY: 'auto', px: 2.5 }}>
              {items.map((item) => (
                <Box key={item.cartKey} sx={{ display: 'flex', gap: 2, py: 2.25, borderBottom: `1px solid ${palette.line}` }}>
                  <Box
                    component="img"
                    src={item.imageUrl}
                    alt={item.name}
                    sx={{ width: 72, height: 90, objectFit: 'cover', backgroundColor: palette.surface, flexShrink: 0 }}
                  />
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                      <Typography variant="subtitle2" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.name}
                      </Typography>
                      <IconButton
                        size="small"
                        aria-label={`Remove ${item.name} from bag`}
                        onClick={() => removeItem(item.cartKey)}
                        sx={{ p: 0.25, flexShrink: 0 }}
                      >
                        <DeleteIcon sx={{ fontSize: '1.05rem' }} />
                      </IconButton>
                    </Box>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                      {item.category}
                      {item.selectedSize ? ` · Size ${item.selectedSize}` : ''}
                      {item.selectedColor ? ` · ${item.selectedColor}` : ''}
                    </Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1.25 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', border: `1px solid ${palette.line}` }}>
                        <IconButton
                          size="small"
                          aria-label="Decrease quantity"
                          disabled={item.quantity <= 1}
                          onClick={() => updateQuantity(item.cartKey, item.quantity - 1)}
                        >
                          <RemoveIcon sx={{ fontSize: '0.95rem' }} />
                        </IconButton>
                        <Typography variant="body2" sx={{ minWidth: 28, textAlign: 'center', fontWeight: 600 }}>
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
                      <Typography variant="subtitle2">{formatPrice(item.price * item.quantity)}</Typography>
                    </Box>
                  </Box>
                </Box>
              ))}
            </Box>

            <Box sx={{ px: 2.5, py: 2.5, borderTop: `1px solid ${palette.line}` }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
                <Typography variant="subtitle1">Subtotal</Typography>
                <Typography variant="subtitle1">{formatPrice(total)}</Typography>
              </Box>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                Shipping and taxes calculated at checkout.
              </Typography>
              <Button variant="contained" fullWidth size="large" onClick={() => go('/checkout')}>
                Checkout · {formatPrice(total)}
              </Button>
              <Button fullWidth onClick={() => go('/cart')} sx={{ mt: 0.5 }}>
                View bag
              </Button>
            </Box>
          </>
        )}
      </Box>
    </Drawer>
  );
};

export default CartDrawer;
