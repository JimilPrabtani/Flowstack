import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Container,
  Box,
  TextField,
  Button,
  Typography,
  Alert,
  Grid,
  IconButton,
  InputAdornment,
} from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { storeConfig } from '../../config/store';
import { palette } from '../../theme';
import Reveal from '../../components/common/Reveal';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldError, setFieldError] = useState('');
  const { login, loading, error, clearError } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFieldError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setFieldError('Enter your password.');
      return;
    }
    setFieldError('');
    try {
      await login(email.trim(), password);
      navigate(redirect.startsWith('/') ? redirect : '/', { replace: true });
    } catch {
      // Error message is shown from auth context state.
    }
  };

  return (
    <Container maxWidth="lg" sx={{ px: 0 }}>
      <Grid container>
        <Grid size={{ xs: 12, md: 6 }}>
          <Box sx={{ position: 'relative', height: { xs: 240, md: '100%' }, minHeight: { md: 560 } }}>
            <Box
              component="img"
              src="https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&w=1100&q=80"
              alt="A calm rail of clothing in the store"
              sx={{
                width: '100%', height: '100%', objectFit: 'cover', backgroundColor: palette.surface,
              }}
            />
            <Box
              component="img"
              src="https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=500&q=80"
              alt="Wearing a checked coat on the street"
              loading="lazy"
              sx={{
                position: 'absolute', right: 20, bottom: 20, width: { xs: '34%', md: 190 },
                aspectRatio: '3 / 4', objectFit: 'cover', backgroundColor: palette.surface,
                display: { xs: 'none', sm: 'block' },
              }}
            />
          </Box>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Box
            sx={{
              display: 'flex', flexDirection: 'column', justifyContent: 'center',
              minHeight: { md: 560 }, px: { xs: 2.5, md: 7 }, py: { xs: 5, md: 7 },
              maxWidth: 520, mx: 'auto', width: '100%', boxSizing: 'border-box',
            }}
          >
            <Reveal>
              <Typography variant="h1" component="h1" gutterBottom sx={{ fontSize: 'clamp(1.9rem, 3.5vw, 2.6rem)' }}>
                Welcome back
              </Typography>
              <Typography variant="body1" color="text.secondary" paragraph sx={{ fontSize: '1.125rem' }}>
                Sign in to track orders, manage your wishlist and check out faster.
              </Typography>
            </Reveal>

            {(error || fieldError) && (
              <Alert severity="error" sx={{ mb: 2.5 }} role="alert">
                {fieldError || error}
              </Alert>
            )}

            <Reveal delay={80}>
            <Box component="form" onSubmit={handleSubmit} noValidate>
              <TextField
                margin="normal" required fullWidth id="email" label="Email address" name="email"
                type="email" autoComplete="email" autoFocus value={email}
                onChange={(e) => setEmail(e.target.value)} error={Boolean(fieldError)}
              />
              <TextField
                margin="normal" required fullWidth name="password" label="Password" id="password"
                type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password}
                onChange={(e) => setPassword(e.target.value)}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword((v) => !v)} edge="end" size="small"
                      >
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
              <Button type="submit" fullWidth variant="contained" size="large" disabled={loading} sx={{ mt: 3, mb: 2 }}>
                {loading ? 'Signing in…' : 'Sign in'}
              </Button>
            </Box>
            </Reveal>

            <Typography variant="body2" color="text.secondary" sx={{ mt: 2.5 }}>
              New to {storeConfig.name}?{' '}
              <Link to="/register" style={{ color: palette.ink, fontWeight: 600 }}>
                Create an account
              </Link>
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
              Forgot your password? Email {storeConfig.email} and we will send a reset link.
            </Typography>

            <Box sx={{ mt: 4 }}>
              <Typography variant="subtitle2" gutterBottom>
                From the new season
              </Typography>
              <Grid container spacing={1.5}>
                {[
                  { src: '1490481651871-ab68de25d43d', alt: 'Clothing hanging in soft light' },
                  { src: '1445205170230-053b83016050', alt: 'Browsing a rail of neutral clothing' },
                ].map((photo, i) => (
                  <Grid size={{ xs: 6 }} key={photo.src}>
                    <Reveal delay={i * 90}>
                      <Box
                        component={Link}
                        to="/products?sort=newest"
                        sx={{ display: 'block', overflow: 'hidden', backgroundColor: palette.surface }}
                      >
                        <Box component="img" src={`https://images.unsplash.com/photo-${photo.src}?auto=format&fit=crop&w=500&q=80`} alt={photo.alt} loading="lazy" sx={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover' }} />
                      </Box>
                    </Reveal>
                  </Grid>
                ))}
              </Grid>
            </Box>
          </Box>
        </Grid>
      </Grid>
    </Container>
  );
};

export default Login;
