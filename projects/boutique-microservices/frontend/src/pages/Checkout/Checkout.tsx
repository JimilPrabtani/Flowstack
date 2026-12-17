import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  TextField,
  Button,
  Alert,
  Grid,
  Radio,
  RadioGroup,
  FormControlLabel,
  MenuItem,
} from '@mui/material';
import { LockOutlined as LockIcon, ArrowBack as BackIcon } from '@mui/icons-material';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import { orderService } from '../../services/orderService';
import { storeConfig, formatPrice } from '../../config/store';
import { palette } from '../../theme';
import { loadPromo, savePromo } from '../../utils/promo';
import ErrorSummary from '../../components/common/ErrorSummary';

const fieldLabels: Record<string, string> = {
  email: 'Email',
  firstName: 'First name',
  lastName: 'Last name',
  street: 'Street address',
  city: 'City',
  state: 'State / province',
  zipCode: 'ZIP code',
  cardNumber: 'Card number',
  nameOnCard: 'Name on card',
  expiry: 'Expiry',
  cvc: 'CVC',
};

type DeliveryMethod = 'standard' | 'express';

const countries = ['United States', 'Canada', 'United Kingdom', 'India', 'Australia', 'Germany', 'France'];

const formatCardNumber = (v: string) =>
  v.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');

const formatExpiry = (v: string) => {
  const digits = v.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
};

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
  const [delivery, setDelivery] = useState<DeliveryMethod>('standard');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [nameOnCard, setNameOnCard] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const [serverError, setServerError] = useState('');
  const [placing, setPlacing] = useState(false);
  const [promo, setPromo] = useState(() => loadPromo());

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

  const discount = promo ? (total * promo.percent) / 100 : 0;
  const afterDiscount = total - discount;
  const standardFree = afterDiscount >= storeConfig.freeShippingThreshold;
  const shipping =
    delivery === 'express' ? storeConfig.expressShipping : standardFree ? 0 : storeConfig.standardShipping;
  const tax = afterDiscount * storeConfig.taxRate;
  const grandTotal = afterDiscount + shipping + tax;

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address.';
    if (!firstName.trim()) next.firstName = 'Required';
    if (!lastName.trim()) next.lastName = 'Required';
    if (!street.trim()) next.street = 'Required';
    if (!city.trim()) next.city = 'Required';
    if (!state.trim()) next.state = 'Required';
    if (zipCode.trim().length < 3) next.zipCode = 'Enter a valid ZIP / postal code.';
    const digits = cardNumber.replace(/\D/g, '');
    if (digits.length < 15 || digits.length > 16) next.cardNumber = 'Enter the 16-digit card number.';
    const [mm, yy] = expiry.split('/').map(Number);
    const now = new Date();
    if (
      !mm || mm < 1 || mm > 12 || !yy ||
      new Date(2000 + yy, mm, 0) < now
    ) {
      next.expiry = 'Enter a future expiry date (MM/YY).';
    }
    if (!/^\d{3,4}$/.test(cvc.trim())) next.cvc = '3–4 digits.';
    if (!nameOnCard.trim()) next.nameOnCard = 'Required';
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
          deliveryMethod: delivery,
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

  const summaryRows = useMemo(
    () => [
      { label: 'Subtotal', value: formatPrice(total) },
      ...(promo ? [{ label: `Discount (${promo.code})`, value: `−${formatPrice(discount)}` }] : []),
      {
        label: delivery === 'express' ? 'Express shipping' : standardFree ? 'Standard shipping' : 'Standard shipping',
        value: shipping === 0 ? 'Free' : formatPrice(shipping),
      },
      { label: `Estimated tax (${Math.round(storeConfig.taxRate * 100)}%)`, value: formatPrice(tax) },
    ],
    [total, promo, discount, delivery, standardFree, shipping, tax],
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
        {itemCount} {itemCount === 1 ? 'item' : 'items'} · secure, encrypted payment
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
              {sectionTitle('Step 1 of 3', 'Contact')}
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
              {sectionTitle('Step 2 of 3', 'Shipping address')}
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

              <Typography variant="subtitle2" sx={{ mt: 3.5, mb: 1 }}>
                Delivery method
              </Typography>
              <RadioGroup
                value={delivery}
                onChange={(e) => setDelivery(e.target.value as DeliveryMethod)}
                aria-label="Delivery method"
              >
                <Box
                  sx={{
                    border: `1px solid ${delivery === 'standard' ? palette.ink : palette.line}`,
                    px: 2, py: 1.25, mb: 1.25, backgroundColor: palette.paper,
                  }}
                >
                  <FormControlLabel
                    value="standard"
                    control={<Radio size="small" />}
                    sx={{ m: 0, width: '100%' }}
                    label={
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: 2 }}>
                        <Box>
                          <Typography variant="subtitle2">Standard</Typography>
                          <Typography variant="caption" color="text.secondary">3–5 business days</Typography>
                        </Box>
                        <Typography variant="subtitle2">{standardFree ? 'Free' : formatPrice(storeConfig.standardShipping)}</Typography>
                      </Box>
                    }
                  />
                </Box>
                <Box
                  sx={{
                    border: `1px solid ${delivery === 'express' ? palette.ink : palette.line}`,
                    px: 2, py: 1.25, backgroundColor: palette.paper,
                  }}
                >
                  <FormControlLabel
                    value="express"
                    control={<Radio size="small" />}
                    sx={{ m: 0, width: '100%' }}
                    label={
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: 2 }}>
                        <Box>
                          <Typography variant="subtitle2">Express</Typography>
                          <Typography variant="caption" color="text.secondary">1–2 business days, order by 2pm</Typography>
                        </Box>
                        <Typography variant="subtitle2">{formatPrice(storeConfig.expressShipping)}</Typography>
                      </Box>
                    }
                  />
                </Box>
              </RadioGroup>
            </Box>

            <Box sx={{ mb: 4 }}>
              {sectionTitle('Step 3 of 3', 'Payment')}
              <Grid container spacing={2}>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth required id="cardNumber" label="Card number" placeholder="1234 5678 9012 3456" inputMode="numeric" autoComplete="cc-number"
                    value={cardNumber} onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                    error={fieldError('cardNumber')} helperText={helper('cardNumber')} sx={fieldShell}
                    InputProps={{
                      endAdornment: <LockIcon sx={{ fontSize: '1.1rem', color: palette.faint }} />,
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField fullWidth required id="nameOnCard" label="Name on card" autoComplete="cc-name" value={nameOnCard} onChange={(e) => setNameOnCard(e.target.value)} error={fieldError('nameOnCard')} helperText={helper('nameOnCard')} sx={fieldShell} />
                </Grid>
                <Grid size={{ xs: 6, sm: 6 }}>
                  <TextField fullWidth required id="expiry" label="Expiry (MM/YY)" placeholder="12/28" inputMode="numeric" autoComplete="cc-exp" value={expiry} onChange={(e) => setExpiry(formatExpiry(e.target.value))} error={fieldError('expiry')} helperText={helper('expiry')} sx={fieldShell} />
                </Grid>
                <Grid size={{ xs: 6, sm: 6 }}>
                  <TextField fullWidth required id="cvc" label="CVC" placeholder="123" inputMode="numeric" autoComplete="cc-csc" value={cvc} onChange={(e) => setCvc(e.target.value.replace(/\D/g, '').slice(0, 4))} error={fieldError('cvc')} helperText={helper('cvc')} sx={fieldShell} />
                </Grid>
              </Grid>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.75 }}>
                Card details are encrypted and processed by your payment provider, they are never stored on this
                server. Connect Stripe, PayPal or your provider before taking live payments.
              </Typography>
            </Box>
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

              {promo && (
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1.75 }}>
                  <Typography variant="body2">
                    <strong>{promo.code}</strong> · {promo.percent}% off
                  </Typography>
                  <Button
                    size="small"
                    onClick={() => {
                      setPromo(null);
                      savePromo(null);
                    }}
                    sx={{ minHeight: 44 }}
                  >
                    Remove
                  </Button>
                </Box>
              )}

              <Box sx={{ py: 1.5 }}>
                {summaryRows.map((row) => (
                  <Box key={row.label} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5 }}>
                    <Typography variant="body2" color="text.secondary">{row.label}</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>{row.value}</Typography>
                  </Box>
                ))}
                <Box sx={{ display: 'flex', justifyContent: 'space-between', pt: 1.5, mt: 1, borderTop: `1px solid ${palette.line}` }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Total</Typography>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{formatPrice(grandTotal)}</Typography>
                </Box>
              </Box>

              <Button type="submit" variant="contained" size="large" fullWidth disabled={placing} startIcon={<LockIcon />}>
                {placing ? 'Placing your order…' : `Place order · ${formatPrice(grandTotal)}`}
              </Button>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', mt: 1.5 }}>
                By placing this order you agree to our terms. {storeConfig.returnDays}-day free returns on everything.
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </Box>
    </Container>
  );
};

export default Checkout;
