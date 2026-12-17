import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Container,
  Box,
  TextField,
  Button,
  Typography,
  Alert,
  Grid,
  Checkbox,
  FormControlLabel,
  IconButton,
  InputAdornment,
  LinearProgress,
} from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { palette } from '../../theme';
import Reveal from '../../components/common/Reveal';
import ErrorSummary from '../../components/common/ErrorSummary';

const fieldLabels: Record<string, string> = {
  firstName: 'First name',
  lastName: 'Last name',
  email: 'Email address',
  password: 'Password',
  confirmPassword: 'Confirm password',
  agreeToTerms: 'Terms',
};

const Register: React.FC = () => {
  const { register, clearError } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    agreeToTerms: false,
    subscribeNewsletter: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const passwordStrength = (() => {
    const p = formData.password;
    if (!p) return 0;
    let score = 0;
    if (p.length >= 12) score += 40;
    else if (p.length >= 8) score += 20;
    if (/[A-Z]/.test(p) && /[a-z]/.test(p)) score += 20;
    if (/\d/.test(p)) score += 20;
    if (/[^A-Za-z0-9]/.test(p)) score += 20;
    return score;
  })();

  const strengthLabel =
    passwordStrength >= 80 ? 'Strong' : passwordStrength >= 60 ? 'Good' : passwordStrength >= 40 ? 'Fair' : 'Too short, 12+ characters';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    clearError();

    const next: Record<string, string> = {};
    if (!formData.firstName.trim()) next.firstName = 'Enter your first name.';
    if (!formData.lastName.trim()) next.lastName = 'Enter your last name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) next.email = 'Enter a valid email address.';
    if (formData.password.length < 12) next.password = 'Password must be at least 12 characters long.';
    if (!formData.confirmPassword) next.confirmPassword = 'Confirm your password.';
    else if (formData.password !== formData.confirmPassword) next.confirmPassword = 'Passwords do not match.';
    if (!formData.agreeToTerms) next.agreeToTerms = 'Please agree to the terms so we can create your account.';

    if (Object.keys(next).length > 0) {
      setFieldErrors(next);
      window.setTimeout(() => errorSummaryRef.current?.focus(), 60);
      return;
    }

    setLoading(true);
    try {
      await register(formData.email.trim(), formData.password, formData.firstName.trim(), formData.lastName.trim());
      if (formData.subscribeNewsletter) {
        try {
          localStorage.setItem('atelier-newsletter', formData.email.trim());
        } catch {
          // confirmation below is what matters
        }
      }
      navigate('/', { replace: true });
    } catch (err: any) {
      const data = err?.response?.data;
      const fieldErrors = data?.fields ? Object.values(data.fields).join(' ') : null;
      setError(fieldErrors || data?.error || data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const eyeButton = (show: boolean, toggle: () => void, label: string) => (
    <InputAdornment position="end">
      <IconButton aria-label={label} onClick={toggle} edge="end" size="small">
        {show ? <VisibilityOff /> : <Visibility />}
      </IconButton>
    </InputAdornment>
  );

  return (
    <Container maxWidth="lg" sx={{ px: 0 }}>
      <Grid container>
        <Grid size={{ xs: 12, md: 6 }} sx={{ order: { xs: 2, md: 1 } }}>
          <Box
            sx={{
              display: 'flex', flexDirection: 'column', justifyContent: 'center',
              minHeight: { md: 640 }, px: { xs: 2.5, md: 7 }, py: { xs: 5, md: 7 },
              maxWidth: 560, mx: 'auto', width: '100%', boxSizing: 'border-box',
            }}
          >
            <Reveal>
              <Typography variant="h1" component="h1" gutterBottom sx={{ fontSize: 'clamp(1.9rem, 3.5vw, 2.6rem)' }}>
                Create your account
              </Typography>
              <Typography variant="body1" color="text.secondary" paragraph sx={{ fontSize: '1.125rem' }}>
                Faster checkout, order tracking, wishlist sync and early access to new pieces.
              </Typography>
            </Reveal>

            <ErrorSummary ref={errorSummaryRef} errors={fieldErrors} labels={fieldLabels} />
            {error && (
              <Alert severity="error" sx={{ mb: 2.5 }} role="alert">
                {error}
              </Alert>
            )}

            <Reveal delay={80}>
            <Box component="form" onSubmit={handleSubmit} noValidate>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField required fullWidth id="firstName" label="First name" name="firstName" autoComplete="given-name" autoFocus value={formData.firstName} onChange={handleChange} error={Boolean(fieldErrors.firstName)} helperText={fieldErrors.firstName} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField required fullWidth id="lastName" label="Last name" name="lastName" autoComplete="family-name" value={formData.lastName} onChange={handleChange} error={Boolean(fieldErrors.lastName)} helperText={fieldErrors.lastName} />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField required fullWidth id="email" label="Email address" name="email" type="email" autoComplete="email" value={formData.email} onChange={handleChange} error={Boolean(fieldErrors.email)} helperText={fieldErrors.email} />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    required fullWidth name="password" label="Password (12+ characters)" id="password"
                    type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={formData.password}
                    onChange={handleChange}
                    error={Boolean(fieldErrors.password)} helperText={fieldErrors.password}
                    InputProps={{ endAdornment: eyeButton(showPassword, () => setShowPassword((v) => !v), showPassword ? 'Hide password' : 'Show password') }}
                  />
                  {formData.password && (
                    <Box sx={{ mt: 1.25 }}>
                      <LinearProgress
                        variant="determinate" value={passwordStrength}
                        sx={{ height: 4, backgroundColor: palette.surfaceStrong, '& .MuiLinearProgress-bar': { backgroundColor: palette.ink } }}
                        aria-label={`Password strength: ${strengthLabel}`}
                      />
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.6 }}>
                        {strengthLabel}
                      </Typography>
                    </Box>
                  )}
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    required fullWidth name="confirmPassword" label="Confirm password" id="confirmPassword"
                    type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={formData.confirmPassword}
                    onChange={handleChange}
                    error={Boolean(fieldErrors.confirmPassword)} helperText={fieldErrors.confirmPassword}
                    InputProps={{ endAdornment: eyeButton(showPassword, () => setShowPassword((v) => !v), showPassword ? 'Hide confirm password' : 'Show confirm password') }}
                  />
                </Grid>
              </Grid>

              <Box sx={{ mt: 2 }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      id="agreeToTerms"
                      checked={formData.agreeToTerms}
                      onChange={(e) => setFormData({ ...formData, agreeToTerms: e.target.checked })}
                      name="agreeToTerms" size="small"
                    />
                  }
                  label={
                    <Typography variant="body2" color="text.secondary">
                      I agree to the{' '}
                      <Link to="/help#terms" style={{ color: palette.ink, fontWeight: 600 }}>terms</Link>{' '}
                      and{' '}
                      <Link to="/help#privacy" style={{ color: palette.ink, fontWeight: 600 }}>privacy policy</Link>.
                    </Typography>
                  }
                  sx={{ alignItems: 'flex-start', ml: 0 }}
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={formData.subscribeNewsletter}
                      onChange={(e) => setFormData({ ...formData, subscribeNewsletter: e.target.checked })}
                      name="subscribeNewsletter" size="small"
                    />
                  }
                  label={<Typography variant="body2" color="text.secondary">Email me first looks and twice-monthly letters (optional).</Typography>}
                  sx={{ alignItems: 'flex-start', ml: 0 }}
                />
              </Box>

              <Button type="submit" variant="contained" size="large" fullWidth disabled={loading} sx={{ mt: 2.5, mb: 2 }}>
                {loading ? 'Creating your account…' : 'Create account'}
              </Button>
            </Box>
            </Reveal>

            <Typography variant="body2" color="text.secondary" sx={{ mt: 2.5 }}>
              Already have an account?{' '}
              <Link to="/login" style={{ color: palette.ink, fontWeight: 600 }}>
                Sign in
              </Link>
            </Typography>

            <Box sx={{ mt: 4 }}>
              <Typography variant="subtitle2" gutterBottom>
                New in this week
              </Typography>
              <Grid container spacing={1.5}>
                {[
                  { src: '1591369822096-ffd140ec948f', alt: 'Denim shirt dress' },
                  { src: '1496747611176-843222e1e57c', alt: 'Floral wrap dress by the sea' },
                ].map((photo, i) => (
                  <Grid size={{ xs: 6 }} key={photo.src}>
                    <Reveal delay={i * 90}>
                      <Box component={Link} to="/products?sort=newest" sx={{ display: 'block', overflow: 'hidden', backgroundColor: palette.surface }}>
                        <Box component="img" src={`https://images.unsplash.com/photo-${photo.src}?auto=format&fit=crop&w=500&q=80`} alt={photo.alt} loading="lazy" sx={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover' }} />
                      </Box>
                    </Reveal>
                  </Grid>
                ))}
              </Grid>
            </Box>
          </Box>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }} sx={{ order: { xs: 1, md: 2 } }}>
          <Box sx={{ position: 'relative', height: { xs: 240, md: '100%' }, minHeight: { md: 640 } }}>
            <Box
              component="img"
              src="https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=1100&q=80"
              alt="Wearing a checked coat on the street"
              sx={{
                width: '100%', height: '100%', objectFit: 'cover', backgroundColor: palette.surface,
              }}
            />
            <Box
              component="img"
              src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=500&q=80"
              alt="Clothing hanging in soft light"
              loading="lazy"
              sx={{
                position: 'absolute', left: 20, bottom: 20, width: { xs: '34%', md: 190 },
                aspectRatio: '3 / 4', objectFit: 'cover', backgroundColor: palette.surface,
                display: { xs: 'none', sm: 'block' },
              }}
            />
          </Box>
        </Grid>
      </Grid>
    </Container>
  );
};

export default Register;
