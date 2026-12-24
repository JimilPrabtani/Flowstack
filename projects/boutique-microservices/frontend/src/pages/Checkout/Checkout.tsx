import React, { useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  TextField,
  Button,
  Alert,
  Grid,
  MenuItem,
} from '@mui/material';
import { ArrowBack as BackIcon } from '@mui/icons-material';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import { orderService } from '../../services/orderService';
import { formatPrice } from '../../config/store';
import { palette } from '../../theme';
import { savePromo } from '../../utils/promo';
import ErrorSummary from '../../components/common/ErrorSummary';

const fieldLabels: Record<string, string> = {
  email: 'Email',
  firstName: 'First name',
  lastName: 'Last name',
  street: 'Street address',
  city: 'City',
  state: 'State / province',
  zipCode: 'ZIP code',
};

const countries = ['United States', 'Canada', 'United Kingdom', 'India', 'Australia', 'Germany', 'France'];

const Checkout: React.FC = () => {
  const { items, total, itemCount, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [country, setCountry] = useState('United States');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const [serverError, setServerError] = useState('');
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    if (user) {
      setEmail((e) => e || user.email || '');
      setFirstName((v) => v || user.firstName || '');
      setLastName((v) => v || user.lastName || '');
    }
  }, [user]);

  useEffect(() => {
    if (items.length === 0) navigate('/cart', { replace: true });
  }, [items.length, navigate]);

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address.';
    if (!firstName.trim()) next.firstName = 'Required';
    if (!lastName.trim()) next.lastName = 'Required';
    if (!street.trim()) next.street = 'Required';
    if (!city.trim()) next.city = 'Required';
    if (!state.trim()) next.state = 'Required';
    if (zipCode.trim().length < 3) next.zipCode = 'Enter a valid ZIP / postal code.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) {
      window.setTimeout(() => errorSummaryRef.current?.focus(), 60);
      return;
    }
    setPlacing(true);
    try {
      await orderService.createOrder({
        items: items.map((i) => ({ productId: i.id, quantity: i.quantity })),
        shippingAddress: {
          street: `${firstName} ${lastName}, ${street}`,
          city,
          state,
          zipCode: zipCode.trim(),
          country,
          email,
          phone: phone.trim() || undefined,
        },
      });
      clearCart();
      savePromo(null);
      navigate('/orders?placed=1');
    } catch (err: any) {
      setServerError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          'We could not place your order. Check the details above and try again, if this keeps happening, contact us.',
      );
    } finally {
      setPlacing(false);
    }
  };

  const fieldError = (key: string) => Boolean(errors[key]);
  const helper = (key: string) => errors[key];

  const sectionTitle = (step: string, title: string) => (
    <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5, mb: 2.25 }}>
      <Typography variant="h3" component="h2" sx={{ fontSize: '1.15rem' }}>
        {title}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {step}
      </Typography>
    </Box>
  );

  if (items.length === 0) return null;

  const fieldShell = { '& .MuiFormHelperText-root': { color: palette.sale } } as const;

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3.5, md: 5 } }}>
      <Button
        component={RouterLink}
        to="/cart"
        startIcon={<BackIcon />}
        sx={{ mb: 2, px: 0, minHeight: 40, fontWeight: 600 }}
      >
        Back to bag
      </Button>
      <Typography variant="h1" component="h1" gutterBottom sx={{ fontSize: 'clamp(2.5rem, 6vw, 5rem)' }}>
        Checkout
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
        {itemCount} {itemCount === 1 ? 'item' : 'items'} · demo checkout
      </Typography>

      <Box component="form" id="checkout-form" onSubmit={placeOrder} noValidate>
        <Grid container spacing={{ xs: 3, md: 5 }}>
          <Grid size={{ xs: 12, md: 7 }}>
            <ErrorSummary ref={errorSummaryRef} errors={errors} labels={fieldLabels} />
            {serverError && (
              <Alert severity="error" sx={{ mb: 3 }} role="alert">
                {serverError}
              </Alert>
            )}

            <Box sx={{ mb: 4.5 }}>
              {sectionTitle('Step 1', 'Contact')}
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 8 }}>
                  <TextField
                    fullWidth required type="email" id="email" label="Email" value={email}
                    onChange={(e) => setEmail(e.target.value)} autoComplete="email"
                    error={fieldError('email')} helperText={helper('email')} sx={fieldShell}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField fullWidth label="Phone (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
                </Grid>
              </Grid>
            </Box>

            <Box sx={{ mb: 4.5 }}>
              {sectionTitle('Step 2', 'Shipping address')}
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField fullWidth required id="firstName" label="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" error={fieldError('firstName')} helperText={helper('firstName')} sx={fieldShell} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField fullWidth required id="lastName" label="Last name" value={lastName} onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" error={fieldError('lastName')} helperText={helper('lastName')} sx={fieldShell} />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField fullWidth required id="street" label="Street address" placeholder="123 Main St, Apt 4" value={street} onChange={(e) => setStreet(e.target.value)} autoComplete="street-address" error={fieldError('street')} helperText={helper('street')} sx={fieldShell} />
                </Grid>
                <Grid size={{ xs: 12, sm: 5 }}>
                  <TextField fullWidth required id="city" label="City" value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2" error={fieldError('city')} helperText={helper('city')} sx={fieldShell} />
                </Grid>
                <Grid size={{ xs: 6, sm: 4 }}>
                  <TextField fullWidth required id="state" label="State / province" value={state} onChange={(e) => setState(e.target.value)} autoComplete="address-level1" error={fieldError('state')} helperText={helper('state')} sx={fieldShell} />
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <TextField fullWidth required id="zipCode" label="ZIP code" value={zipCode} onChange={(e) => setZipCode(e.target.value)} autoComplete="postal-code" error={fieldError('zipCode')} helperText={helper('zipCode')} sx={fieldShell} />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField select fullWidth label="Country" value={country} onChange={(e) => setCountry(e.target.value)}>
                    {countries.map((c) => (
                      <MenuItem key={c} value={c}>{c}</MenuItem>
                    ))}
                  </TextField>
                </Grid>
              </Grid>

            </Box>
            <Alert severity="info" sx={{ mb: 4 }}>Demo order. No payment is collected.</Alert>
          </Grid>

          <Grid size={{ xs: 12, md: 5 }}>
            <Box sx={{ position: { md: 'sticky' }, top: { md: 128 }, backgroundColor: palette.surface, p: { xs: 2.5, md: 3 } }}>
              <Typography variant="h3" component="h2" gutterBottom sx={{ fontSize: '1.2rem' }}>
                Your order
              </Typography>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, py: 1.5, borderBottom: `1px solid ${palette.line}` }}>
                {items.map((item) => (
                  <Box key={item.cartKey} sx={{ display: 'flex', gap: 1.75, alignItems: 'center' }}>
                    <Box sx={{ position: 'relative', flexShrink: 0 }}>
                      <Box component="img" src={item.imageUrl} alt={item.name} sx={{ width: 56, height: 68, objectFit: 'cover', backgroundColor: palette.paper }} />
                      <Box
                        sx={{
                          position: 'absolute', top: -8, right: -8, backgroundColor: palette.ink, color: '#fff',
                          minWidth: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '0.8rem', fontWeight: 700, px: 0.5,
                        }}
                      >
                        {item.quantity}
                      </Box>
                    </Box>
                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                      <Typography variant="subtitle2" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {item.selectedSize ? `Size ${item.selectedSize}` : item.category}
                        {item.selectedColor ? ` · ${item.selectedColor}` : ''}
                      </Typography>
                    </Box>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {formatPrice(item.price * item.quantity)}
                    </Typography>
                  </Box>
                ))}
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 2 }}>
                <Typography variant="subtitle1">Order total</Typography>
                <Typography variant="subtitle1">{formatPrice(total)}</Typography>
              </Box>
              <Button type="submit" variant="contained" size="large" fullWidth disabled={placing}>
                {placing ? 'Placing your order…' : 'Place demo order'}
              </Button>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', mt: 1.5 }}>
                The order will appear in your account history.
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </Box>
    </Container>
  );
};

export default Checkout;
