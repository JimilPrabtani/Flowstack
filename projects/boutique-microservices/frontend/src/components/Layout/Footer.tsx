import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Container, Grid, Typography } from '@mui/material';
import { storeConfig } from '../../config/store';
import { displayFont, palette } from '../../theme';

const columns: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: 'Shop',
    links: [
      { label: 'New in', href: '/products?sort=newest' },
      { label: 'All products', href: '/products' },
      { label: 'Sale', href: '/products?onSale=true' },
      { label: 'Wishlist', href: '/wishlist' },
      { label: 'Your bag', href: '/cart' },
    ],
  },
  {
    title: 'Help',
    links: [
      { label: 'Shipping & delivery', href: '/help#shipping' },
      { label: 'Returns & exchanges', href: '/help#returns' },
      { label: 'Size guide', href: '/help#sizing' },
      { label: 'FAQ', href: '/help#faq' },
      { label: 'Contact us', href: '/help#contact' },
    ],
  },
  {
    title: 'Account',
    links: [
      { label: 'Sign in', href: '/login' },
      { label: 'Create account', href: '/register' },
      { label: 'My orders', href: '/orders' },
      { label: 'Profile', href: '/profile' },
    ],
  },
  {
    title: 'House',
    links: [
      { label: 'About us', href: '/about' },
      { label: 'Sustainability', href: '/about#sustainability' },
      { label: 'Careers', href: '/about#careers' },
    ],
  },
];

const Footer: React.FC = () => {
  const year = new Date().getFullYear();
  return (
    <Box
      component="footer"
      sx={{
        backgroundColor: palette.surface,
        borderTop: `1px solid ${palette.line}`,
        mt: { xs: 8, md: 12 },
      }}
    >
      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 8 } }}>
        <Grid container spacing={{ xs: 4, md: 6 }}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Typography
              component={RouterLink}
              to="/"
              sx={{
                fontFamily: displayFont,
                fontSize: 'clamp(2.75rem, 5.5vw, 4.25rem)',
                fontWeight: 500,
                letterSpacing: '-0.02em',
                textDecoration: 'none',
                color: palette.ink,
                lineHeight: 0.96,
                display: 'inline-block',
              }}
            >
              {storeConfig.name}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2, maxWidth: '34ch' }}>
              {storeConfig.tagline}. Designed to be worn on repeat, made to be kept.
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2.5 }}>
              {storeConfig.address}
            </Typography>
            <Typography variant="body2" sx={{ mt: 0.75 }}>
              <Box
                component="a"
                href={`mailto:${storeConfig.email}`}
                sx={{ color: palette.ink, fontWeight: 500, textDecoration: 'underline', textUnderlineOffset: 3 }}
              >
                {storeConfig.email}
              </Box>
            </Typography>
          </Grid>

          {columns.map((col) => (
            <Grid size={{ xs: 6, sm: 4, md: 2 }} key={col.title}>
              <Typography
                variant="caption"
                component="h3"
                sx={{
                  mb: 1.75,
                  display: 'block',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  color: palette.ink,
                }}
              >
                {col.title}
              </Typography>
              <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexDirection: 'column', gap: 1.1 }}>
                {col.links.map((link) => (
                  <Box component="li" key={link.label}>
                    <Typography
                      component={RouterLink}
                      to={link.href}
                      variant="body2"
                      sx={{
                        color: palette.muted,
                        textDecoration: 'none',
                        transition: 'color 160ms ease',
                        '&:hover': { color: palette.ink, textDecoration: 'underline', textUnderlineOffset: 3 },
                      }}
                    >
                      {link.label}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Grid>
          ))}
        </Grid>

        <Box
          sx={{
            mt: { xs: 5, md: 7 },
            pt: 3,
            borderTop: `1px solid ${palette.line}`,
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            justifyContent: 'space-between',
            gap: 1.5,
          }}
        >
          <Typography variant="caption" color="text.secondary">
            © {year} {storeConfig.name}. All rights reserved.
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Visa · Mastercard · American Express · PayPal · Apple Pay
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Protected by AWS WAF &amp; TLS 1.3
          </Typography>
        </Box>
      </Container>
    </Box>
  );
};

export default Footer;
