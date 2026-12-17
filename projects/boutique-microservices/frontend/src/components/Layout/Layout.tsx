import React from 'react';
import { Outlet } from 'react-router-dom';
import { Box, Link } from '@mui/material';
import Header from './Header';
import Footer from './Footer';
import CartDrawer from './CartDrawer';

const Layout: React.FC = () => (
  <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
    <Link
      href="#main-content"
      sx={{
        position: 'fixed', top: -64, left: 16, zIndex: 1400,
        backgroundColor: '#161613', color: '#ffffff', px: 2, py: 1.25,
        fontWeight: 600, textDecoration: 'none', borderRadius: 2,
        transition: 'top 160ms ease',
        '&:focus': { top: 8 },
      }}
    >
      Skip to content
    </Link>
    <Header />
    <Box component="main" id="main-content" tabIndex={-1} sx={{ flexGrow: 1, pt: '104px', outline: 'none' }}>
      <Outlet />
    </Box>
    <Footer />
    <CartDrawer />
  </Box>
);

export default Layout;
