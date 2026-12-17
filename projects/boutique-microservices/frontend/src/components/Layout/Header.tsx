import React, { useEffect, useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  IconButton,
  Badge,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Menu,
  MenuItem,
  Divider,
  Fade,
} from '@mui/material';
import {
  Search as SearchIcon,
  ShoppingBagOutlined as BagIcon,
  FavoriteBorder as WishlistIcon,
  PersonOutline as AccountIcon,
  Menu as MenuIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { useWishlist } from '../../contexts/WishlistContext';
import { storeConfig } from '../../config/store';
import { displayFont, palette } from '../../theme';
import SearchOverlay from './SearchOverlay';

const Header: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, logout } = useAuth();
  const { itemCount, openCart } = useCart();
  const { count: wishlistCount } = useWishlist();

  const [announcementIndex, setAnnouncementIndex] = useState(0);
  const [announcementPaused, setAnnouncementPaused] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountAnchor, setAccountAnchor] = useState<null | HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (announcementPaused) return;
    const t = setInterval(() => {
      setAnnouncementIndex((i) => (i + 1) % storeConfig.announcements.length);
    }, 4200);
    return () => clearInterval(t);
  }, [announcementPaused]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  const handleLogout = async () => {
    setAccountAnchor(null);
    await logout();
    navigate('/');
  };

  const isActive = (href: string) => {
    const [path, query] = href.split('?');
    if (location.pathname !== path) return false;
    if (!query) return location.search === '';
    const params = new URLSearchParams(location.search);
    return Array.from(new URLSearchParams(query).entries()).every(([k, v]) => params.get(k) === v);
  };

  const iconSpeed = {
    sx: { position: 'relative', color: palette.ink, p: 1 },
  } as const;

  return (
    <Box
      className={`glass-header${scrolled ? ' is-scrolled' : ''}`}
      sx={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1100 }}
    >
      {/* Announcement bar */}
      <Box
        onMouseEnter={() => setAnnouncementPaused(true)}
        onMouseLeave={() => setAnnouncementPaused(false)}
        onFocus={() => setAnnouncementPaused(true)}
        onBlur={() => setAnnouncementPaused(false)}
        sx={{
          backgroundColor: palette.ink,
          color: '#FFFFFF',
          height: 34,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: 2,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
        }}
      >
        <Fade in key={announcementIndex} timeout={500}>
          <Typography
            variant="caption"
            sx={{ color: '#FFFFFF', fontWeight: 500, fontSize: '0.72rem', textAlign: 'center', letterSpacing: '0.08em' }}
          >
            {storeConfig.announcements[announcementIndex]}
          </Typography>
        </Fade>
      </Box>

      {/* Main optical-glass bar */}
      <Box
        sx={{
          height: 70,
          display: 'flex',
          alignItems: 'center',
          px: { xs: 1.5, md: 4 },
          gap: { xs: 0.5, md: 2 },
          maxWidth: '1440px',
          mx: 'auto',
        }}
      >
        <IconButton
          aria-label="Open menu"
          onClick={() => setMobileOpen(true)}
          sx={{ ...iconSpeed.sx, display: { md: 'none' } }}
        >
          <MenuIcon />
        </IconButton>

        <Typography
          component={RouterLink}
          to="/"
          sx={{
            fontFamily: displayFont,
            fontSize: { xs: '1.65rem', md: '1.9rem' },
            fontWeight: 600,
            letterSpacing: '0.04em',
            textDecoration: 'none',
            color: palette.ink,
            mr: { md: 4 },
            whiteSpace: 'nowrap',
            lineHeight: 1,
          }}
        >
          {storeConfig.name}
        </Typography>

        <Box
          component="nav"
          aria-label="Shop"
          sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 0.75, flexGrow: 1 }}
        >
          {storeConfig.nav.map((item) => {
            const active = isActive(item.href);
            return (
              <Typography
                key={item.label}
                component={RouterLink}
                to={item.href}
                aria-current={active ? 'page' : undefined}
                variant="body2"
                sx={{
                  position: 'relative',
                  textDecoration: 'none',
                  color: active ? palette.ink : palette.muted,
                  fontWeight: active ? 600 : 500,
                  fontSize: '0.84rem',
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  px: 1.5,
                  py: 1,
                  borderRadius: 2,
                  transition: 'color 180ms ease, background-color 180ms ease',
                  '&::after': {
                    content: '""',
                    position: 'absolute',
                    left: 12,
                    right: 12,
                    bottom: 6,
                    height: '1.5px',
                    backgroundColor: palette.accent,
                    transform: active ? 'scaleX(1)' : 'scaleX(0)',
                    transformOrigin: 'left',
                    transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                  },
                  '&:hover': {
                    color: palette.ink,
                    backgroundColor: 'rgba(28, 25, 23, 0.04)',
                    '&::after': { transform: 'scaleX(1)' },
                  },
                }}
              >
                {item.label}
              </Typography>
            );
          })}
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', ml: 'auto', gap: 0.25 }}>
          <IconButton {...iconSpeed} aria-label="Search" onClick={() => setSearchOpen(true)}>
            <SearchIcon />
          </IconButton>
          <IconButton {...iconSpeed} aria-label={`Wishlist, ${wishlistCount} items`} onClick={() => navigate('/wishlist')}>
            <Badge
              badgeContent={wishlistCount}
              color="secondary"
              invisible={wishlistCount === 0}
              sx={{ '& .MuiBadge-badge': { fontSize: '0.68rem', minWidth: 18, height: 18, fontWeight: 600 } }}
            >
              <WishlistIcon />
            </Badge>
          </IconButton>
          <IconButton
            {...iconSpeed}
            aria-label={isAuthenticated ? 'Account menu' : 'Sign in'}
            onClick={(e) => (isAuthenticated ? setAccountAnchor(e.currentTarget) : navigate('/login'))}
          >
            <AccountIcon />
          </IconButton>
          <IconButton {...iconSpeed} aria-label={`Shopping bag, ${itemCount} items`} onClick={openCart}>
            <Badge
              badgeContent={itemCount}
              color="primary"
              invisible={itemCount === 0}
              sx={{ '& .MuiBadge-badge': { fontSize: '0.68rem', minWidth: 18, height: 18, fontWeight: 600 } }}
            >
              <BagIcon />
            </Badge>
          </IconButton>
        </Box>
      </Box>

      {/* Account menu */}
      <Menu anchorEl={accountAnchor} open={Boolean(accountAnchor)} onClose={() => setAccountAnchor(null)}>
        <Box sx={{ px: 2, py: 1.25, minWidth: 210 }}>
          <Typography variant="subtitle2">{user ? `${user.firstName} ${user.lastName}` : ''}</Typography>
          <Typography variant="caption" color="text.secondary">
            {user?.email}
          </Typography>
        </Box>
        <Divider />
        <MenuItem onClick={() => { setAccountAnchor(null); navigate('/profile'); }}>Profile</MenuItem>
        <MenuItem onClick={() => { setAccountAnchor(null); navigate('/orders'); }}>My orders</MenuItem>
        <MenuItem onClick={() => { setAccountAnchor(null); navigate('/wishlist'); }}>Wishlist</MenuItem>
        <MenuItem onClick={handleLogout}>Sign out</MenuItem>
      </Menu>

      {/* Mobile menu */}
      <Drawer anchor="left" open={mobileOpen} onClose={() => setMobileOpen(false)} aria-label="Menu">
        <Box sx={{ width: 310, maxWidth: '86vw', display: 'flex', flexDirection: 'column', height: '100%' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2.5, py: 2 }}>
            <Typography sx={{ fontFamily: displayFont, fontSize: '1.65rem', fontWeight: 600, letterSpacing: '0.04em' }}>
              {storeConfig.name}
            </Typography>
            <IconButton onClick={() => setMobileOpen(false)} aria-label="Close menu" size="small">
              <CloseIcon />
            </IconButton>
          </Box>
          <Divider sx={{ borderColor: palette.line }} />
          <List sx={{ px: 1.25, py: 1.5 }}>
            {storeConfig.nav.map((item) => (
              <ListItem key={item.label} disablePadding>
                <ListItemButton
                  component={RouterLink}
                  to={item.href}
                  selected={isActive(item.href)}
                  sx={{ borderRadius: 2, py: 1.25 }}
                >
                  <ListItemText
                    primary={
                      <Typography variant="subtitle1" sx={{ fontWeight: isActive(item.href) ? 700 : 500 }}>
                        {item.label}
                      </Typography>
                    }
                  />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
          <Divider sx={{ borderColor: palette.line }} />
          <List sx={{ px: 1.25, py: 1.5 }}>
            <ListItem disablePadding>
              <ListItemButton component={RouterLink} to="/wishlist" sx={{ borderRadius: 2, py: 1.25 }}>
                <ListItemText primary={`Wishlist${wishlistCount ? ` (${wishlistCount})` : ''}`} />
              </ListItemButton>
            </ListItem>
            {isAuthenticated ? (
              <>
                <ListItem disablePadding>
                  <ListItemButton component={RouterLink} to="/orders" sx={{ borderRadius: 2, py: 1.25 }}>
                    <ListItemText primary="My orders" />
                  </ListItemButton>
                </ListItem>
                <ListItem disablePadding>
                  <ListItemButton component={RouterLink} to="/profile" sx={{ borderRadius: 2, py: 1.25 }}>
                    <ListItemText primary="Profile" />
                  </ListItemButton>
                </ListItem>
                <ListItem disablePadding>
                  <ListItemButton onClick={handleLogout} sx={{ borderRadius: 2, py: 1.25 }}>
                    <ListItemText primary="Sign out" />
                  </ListItemButton>
                </ListItem>
              </>
            ) : (
              <ListItem disablePadding>
                <ListItemButton component={RouterLink} to="/login" sx={{ borderRadius: 2, py: 1.25 }}>
                  <ListItemText primary="Sign in" />
                </ListItemButton>
              </ListItem>
            )}
            <ListItem disablePadding>
              <ListItemButton component={RouterLink} to="/help" sx={{ borderRadius: 2, py: 1.25 }}>
                <ListItemText primary="Help & contact" />
              </ListItemButton>
            </ListItem>
          </List>
          <Box sx={{ mt: 'auto', px: 2.5, py: 2, borderTop: `1px solid ${palette.line}` }}>
            <Typography variant="caption" color="text.secondary">
              {storeConfig.announcements[0]} · {storeConfig.returnDays}-day returns
            </Typography>
          </Box>
        </Box>
      </Drawer>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </Box>
  );
};

export default Header;
