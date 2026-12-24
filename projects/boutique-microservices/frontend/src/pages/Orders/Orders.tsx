import React, { useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  Button,
  Grid,
  Alert,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Chip,
  Snackbar,
} from '@mui/material';
import {
  ExpandMore as ExpandIcon,
  Download as DownloadIcon,
  Reorder as ReorderIcon,
  ShoppingBagOutlined as BagIcon,
  ArrowForward as ArrowIcon,
} from '@mui/icons-material';
import { orderService } from '../../services/orderService';
import { productService } from '../../services/productService';
import { Order } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { storeConfig, formatPrice } from '../../config/store';
import { palette } from '../../theme';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';

const statusMeta: Record<string, { label: string; bg: string; color: string }> = {
  pending: { label: 'Pending', bg: palette.surfaceStrong, color: palette.ink },
  confirmed: { label: 'Confirmed', bg: palette.surfaceStrong, color: palette.ink },
  processing: { label: 'Processing', bg: palette.surfaceStrong, color: palette.ink },
  shipped: { label: 'Shipped', bg: palette.ink, color: '#ffffff' },
  delivered: { label: 'Delivered', bg: palette.paper, color: palette.ink },
  cancelled: { label: 'Cancelled', bg: palette.paper, color: palette.sale },
};

const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

const downloadInvoice = (order: Order) => {
  const addr = order.shippingAddress ?? ({} as Order['shippingAddress']);
  const lines = order.items.map(
    (item) =>
      `<tr><td>${esc(item.product?.name ?? item.productId)}</td><td>${item.quantity}</td><td>${formatPrice(item.price)}</td><td>${formatPrice(item.price * item.quantity)}</td></tr>`,
  );
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Order ${order.id}</title>
<style>body{font-family:Arial,sans-serif;color:#161613;padding:40px;max-width:720px;margin:auto}table{width:100%;border-collapse:collapse;margin:24px 0}td,th{padding:10px;text-align:left}tbody tr:nth-child(even){background:#f4f3ef}h1{font-size:28px}h2{font-size:16px;margin-top:32px}</style></head>
<body><h1>${storeConfig.name}</h1><p>Demo order #${order.id.slice(-8)}<br>Placed ${new Date(order.createdAt).toLocaleDateString()}</p>
<h2>Ship to</h2><p>${esc(addr.street)}<br>${esc(addr.city)}${addr.state ? `, ${esc(addr.state)}` : ''} ${esc(addr.zipCode)}<br>${esc(addr.country)}</p>
<table><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr>${lines.join('')}
<tr><td colspan="3"><strong>Order total</strong></td><td><strong>${formatPrice(order.totalAmount)}</strong></td></tr></table>
<p>Status: ${esc(order.status)}</p></body></html>`;
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `order-${order.id.slice(-8)}.html`;
  a.click();
  URL.revokeObjectURL(url);
};

const Orders: React.FC = () => {
  const { user } = useAuth();
  const { addItem, openCart } = useCart();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [snackbar, setSnackbar] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const justPlaced = searchParams.get('placed') === '1';

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!user) return;
      try {
        const mine = await orderService.getUserOrders();
        if (!cancelled) setOrders(Array.isArray(mine) ? mine : []);
      } catch {
        if (!cancelled) setError('We could not load your orders just now. Please sign in again or try in a moment.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const dismissPlaced = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('placed');
    setSearchParams(next, { replace: true });
  };

  const totals = useMemo(
    () => ({
      count: orders.length,
      spent: orders.reduce((sum, o) => sum + (typeof o.totalAmount === 'string' ? parseFloat(o.totalAmount) : o.totalAmount || 0), 0),
    }),
    [orders],
  );

  const handleReorder = async (order: Order) => {
    const products = await Promise.allSettled(order.items.map((item) => productService.getById(item.productId)));
    let added = 0;
    products.forEach((result, index) => {
      if (result.status !== 'fulfilled' || result.value.inventory < 1) return;
      addItem(result.value, { quantity: order.items[index].quantity });
      added += 1;
    });
    setSnackbar(added === products.length
      ? 'Previous order added to your bag'
      : 'Some items from this order are unavailable');
    if (added > 0) openCart();
  };

  if (!user) {
    return (
      <Container maxWidth="sm" sx={{ py: 9, textAlign: 'center' }}>
        <Typography variant="h1" component="h1" gutterBottom sx={{ fontSize: '2rem' }}>
          Sign in to see your orders
        </Typography>
        <Button variant="contained" component={RouterLink} to="/login?redirect=%2Forders" size="large">
          Sign in
        </Button>
      </Container>
    );
  }

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 5 }}>
        <LoadingSkeleton variant="list" count={3} />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3.5, md: 5 } }}>
      <Typography variant="h1" component="h1" gutterBottom sx={{ fontSize: 'clamp(2.5rem, 6vw, 5rem)', mb: 0.5 }}>
        My orders
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3.5 }}>
        {totals.count} {totals.count === 1 ? 'order' : 'orders'} · {formatPrice(totals.spent)} total
      </Typography>

      {justPlaced && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={dismissPlaced}>
          Demo order placed. Your order details are below.
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {orders.length === 0 && !error ? (
        <Box sx={{ textAlign: 'center', py: { xs: 6, md: 9 } }}>
          <BagIcon sx={{ fontSize: 52, color: palette.faint, mb: 2 }} />
          <Typography variant="h2" component="h2" gutterBottom sx={{ fontSize: '1.6rem' }}>
            No orders yet
          </Typography>
          <Typography variant="body1" color="text.secondary" paragraph sx={{ maxWidth: '44ch', mx: 'auto' }}>
            Your demo orders and downloadable order summaries will appear here.
          </Typography>
          <Button variant="contained" size="large" component={RouterLink} to="/products" endIcon={<ArrowIcon />}>
            Start shopping
          </Button>
        </Box>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          {orders.map((order) => {
            const meta = statusMeta[order.status] ?? statusMeta.pending;
            const total = typeof order.totalAmount === 'string' ? parseFloat(order.totalAmount) : order.totalAmount;
            return (
              <Box key={order.id} sx={{ border: `1px solid ${palette.line}`, p: { xs: 2, sm: 2.75 } }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2, flexWrap: 'wrap' }}>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                      Order #{order.id.slice(-8)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Placed{' '}
                      {new Date(order.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </Typography>
                  </Box>
                  <Chip
                    label={meta.label}
                    size="small"
                    sx={{
                      borderRadius: 2, backgroundColor: meta.bg, color: meta.color, fontWeight: 600,
                      border: `1px solid ${order.status === 'cancelled' || order.status === 'delivered' ? palette.line : 'transparent'}`,
                    }}
                  />
                </Box>

                <Accordion
                  elevation={0}
                  sx={{
                    backgroundColor: palette.surface, boxShadow: 'none', mt: 2,
                    '&:before': { display: 'none' },
                    '& .MuiAccordionSummary-root': { px: 2, minHeight: 52 },
                    '& .MuiAccordionDetails-root': { px: 2, pb: 2 },
                  }}
                >
                  <AccordionSummary expandIcon={<ExpandIcon />} id={`order-${order.id}-h`} aria-controls={`order-${order.id}-p`}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center', pr: 1 }}>
                      <Typography variant="subtitle2">
                        {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
                        {order.shippingAddress?.city ? ` · to ${order.shippingAddress.city}` : ''}
                      </Typography>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                        {formatPrice(total)}
                      </Typography>
                    </Box>
                  </AccordionSummary>
                  <AccordionDetails id={`order-${order.id}-p`}>
                    <Grid container spacing={2}>
                      {order.items.map((item) => (
                        <Grid size={{ xs: 12, sm: 6 }} key={item.id}>
                          <Box sx={{ display: 'flex', gap: 1.75, alignItems: 'center' }}>
                            <Box
                              component="img"
                              src={item.product?.imageUrl || 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=300&q=80'}
                              alt={item.product?.name ?? 'Ordered item'}
                              sx={{ width: 52, height: 64, objectFit: 'cover', backgroundColor: palette.paper }}
                            />
                            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                              <Typography variant="subtitle2" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {item.product?.name ?? item.productId}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                Qty {item.quantity} × {formatPrice(item.price)}
                              </Typography>
                            </Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {formatPrice(item.price * item.quantity)}
                            </Typography>
                          </Box>
                        </Grid>
                      ))}
                    </Grid>
                  </AccordionDetails>
                </Accordion>

                <Box sx={{ display: 'flex', gap: 1.25, mt: 2, flexWrap: 'wrap' }}>
                  <Button variant="outlined" size="small" startIcon={<DownloadIcon />} onClick={() => downloadInvoice(order)} sx={{ minHeight: 40 }}>
                    Download order summary
                  </Button>
                  {order.status !== 'cancelled' && (
                    <Button variant="contained" size="small" startIcon={<ReorderIcon />} onClick={() => handleReorder(order)} sx={{ minHeight: 40 }}>
                      Reorder items
                    </Button>
                  )}
                </Box>
              </Box>
            );
          })}
        </Box>
      )}

      <Snackbar open={Boolean(snackbar)} autoHideDuration={3200} onClose={() => setSnackbar('')} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert onClose={() => setSnackbar('')} severity="success" sx={{ borderRadius: 2 }}>
          {snackbar}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default Orders;
