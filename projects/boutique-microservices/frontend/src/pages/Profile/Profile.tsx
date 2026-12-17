import React, { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  Button,
  Grid,
  Avatar,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
} from '@mui/material';
import {
  PersonOutline as PersonIcon,
  EmailOutlined as EmailIcon,
  CalendarTodayOutlined as CalendarIcon,
  ShoppingBagOutlined as OrdersIcon,
  FavoriteBorder as WishlistIcon,
  HelpOutline as HelpIcon,
  ExitToApp as LogoutIcon,
  ArrowForward as ArrowIcon,
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { useWishlist } from '../../contexts/WishlistContext';
import { useCart } from '../../contexts/CartContext';
import { orderService } from '../../services/orderService';
import { formatPrice } from '../../config/store';
import { palette } from '../../theme';

const Profile: React.FC = () => {
  const { user, logout } = useAuth();
  const { count: wishlistCount } = useWishlist();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const [orderCount, setOrderCount] = useState<number | null>(null);
  const [orderSpend, setOrderSpend] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!user) return;
    orderService
      .getUserOrders()
      .then((mine) => {
        if (cancelled || !Array.isArray(mine)) return;
        setOrderCount(mine.length);
        setOrderSpend(
          mine.reduce((sum, o) => sum + (typeof o.totalAmount === 'string' ? parseFloat(o.totalAmount) : o.totalAmount || 0), 0),
        );
      })
      .catch(() => {
        if (!cancelled) {
          setOrderCount(0);
          setOrderSpend(0);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (!user) {
    return (
      <Container maxWidth="sm" sx={{ py: 9, textAlign: 'center' }}>
        <Typography variant="h1" component="h1" gutterBottom sx={{ fontSize: '2rem' }}>
          Sign in to view your profile
        </Typography>
        <Button variant="contained" component={RouterLink} to="/login?redirect=%2Fprofile" size="large">
          Sign in
        </Button>
      </Container>
    );
  }

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const stats = [
    { label: 'Orders placed', value: orderCount === null ? '…' : String(orderCount) },
    { label: 'Total spent', value: orderSpend === null ? '…' : formatPrice(orderSpend) },
    { label: 'Wishlist pieces', value: String(wishlistCount) },
    { label: 'In your bag', value: String(itemCount) },
  ];

  const links = [
    { icon: <OrdersIcon />, label: 'Order history & invoices', body: 'Track, reorder and download', to: '/orders' },
    { icon: <WishlistIcon />, label: 'Wishlist', body: `${wishlistCount} saved ${wishlistCount === 1 ? 'piece' : 'pieces'}`, to: '/wishlist' },
    { icon: <PersonIcon />, label: 'Shopping bag', body: `${itemCount} ${itemCount === 1 ? 'item' : 'items'} waiting`, to: '/cart' },
    { icon: <HelpIcon />, label: 'Help & contact', body: 'Shipping, returns, sizing', to: '/help' },
  ];

  const details = [
    { icon: <PersonIcon />, label: 'Full name', value: `${user.firstName} ${user.lastName}` },
    { icon: <EmailIcon />, label: 'Email', value: user.email },
    {
      icon: <CalendarIcon />,
      label: 'Member since',
      value: user.createdAt
        ? new Date(user.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
        : 'Not provided',
    },
  ];

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3.5, md: 5 } }}>
      <Typography variant="h1" component="h1" gutterBottom sx={{ fontSize: 'clamp(2.5rem, 6vw, 5rem)' }}>
        Hello, {user.firstName}
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
        Your orders, wishlist and account details in one place.
      </Typography>

      <Grid container spacing={{ xs: 3, md: 4 }}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Box sx={{ backgroundColor: palette.surface, p: { xs: 2.5, md: 3 }, textAlign: 'center' }}>
            <Avatar
              sx={{
                width: 88, height: 88, mx: 'auto', mb: 2, backgroundColor: palette.ink, color: '#fff',
                fontSize: '1.8rem', fontWeight: 600,
              }}
            >
              {user.firstName.charAt(0)}
              {user.lastName.charAt(0)}
            </Avatar>
            <Typography variant="h3" component="h2" sx={{ fontSize: '1.3rem' }}>
              {user.firstName} {user.lastName}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {user.email}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1, textTransform: 'capitalize' }}>
              {user.role} account
            </Typography>
            <Button
              variant="outlined"
              color="error"
              startIcon={<LogoutIcon />}
              onClick={handleLogout}
              fullWidth
              sx={{ mt: 3, borderColor: palette.line, color: palette.sale, '&:hover': { borderColor: palette.sale, backgroundColor: palette.paper } }}
            >
              Sign out
            </Button>
          </Box>

          <Box sx={{ mt: 3, border: `1px solid ${palette.line}`, p: { xs: 2.5, md: 3 } }}>
            <Typography variant="h3" component="h2" gutterBottom sx={{ fontSize: '1.1rem', mb: 2 }}>
              Account details
            </Typography>
            <List disablePadding>
              {details.map((d, i) => (
                <React.Fragment key={d.label}>
                  <ListItem sx={{ px: 0, py: 1.25 }}>
                    <ListItemIcon sx={{ minWidth: 38, color: palette.muted }}>{d.icon}</ListItemIcon>
                    <ListItemText
                      primary={<Typography variant="caption" color="text.secondary">{d.label}</Typography>}
                      secondary={<Typography variant="body1" sx={{ fontWeight: 500 }}>{d.value}</Typography>}
                    />
                  </ListItem>
                  {i < details.length - 1 && <Divider sx={{ borderColor: palette.line }} />}
                </React.Fragment>
              ))}
            </List>
          </Box>
        </Grid>

        <Grid size={{ xs: 12, md: 8 }}>
          <Grid container spacing={2}>
            {stats.map((stat) => (
              <Grid size={{ xs: 6, md: 3 }} key={stat.label}>
                <Box sx={{ border: `1px solid ${palette.line}`, p: 2.5, height: '100%', boxSizing: 'border-box' }}>
                  <Typography variant="h3" component="p" sx={{ fontSize: '1.5rem', mb: 0.35 }}>
                    {stat.value}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {stat.label}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>

          <Box sx={{ mt: 3.5 }}>
            <Typography variant="h2" component="h2" gutterBottom sx={{ fontSize: '1.4rem' }}>
              Quick links
            </Typography>
            <Box sx={{ border: `1px solid ${palette.line}` }}>
              {links.map((link, i) => (
                <Box
                  key={link.label}
                  component={RouterLink}
                  to={link.to}
                  sx={{
                    display: 'flex', alignItems: 'center', gap: 2, px: { xs: 2, sm: 2.5 }, py: 2,
                    textDecoration: 'none', color: palette.ink,
                    borderBottom: i < links.length - 1 ? `1px solid ${palette.line}` : 'none',
                    '&:hover': { backgroundColor: palette.surface },
                  }}
                >
                  <Box sx={{ display: 'flex', color: palette.ink }}>{link.icon}</Box>
                  <Box sx={{ flexGrow: 1 }}>
                    <Typography variant="subtitle1">{link.label}</Typography>
                    <Typography variant="body2" color="text.secondary">{link.body}</Typography>
                  </Box>
                  <ArrowIcon sx={{ color: palette.faint, fontSize: '1.1rem' }} />
                </Box>
              ))}
            </Box>
          </Box>

          <Box sx={{ mt: 3.5, backgroundColor: palette.surface, p: { xs: 2.5, md: 3 } }}>
            <Typography variant="h3" component="h2" gutterBottom sx={{ fontSize: '1.15rem' }}>
              Need a hand?
            </Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              Order questions, sizing advice or a repair, write to us and a person (not a bot) will reply
              within one business day.
            </Typography>
            <Button variant="contained" component={RouterLink} to="/help#contact">
              Contact us
            </Button>
          </Box>
        </Grid>
      </Grid>
    </Container>
  );
};

export default Profile;
