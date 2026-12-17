import React, { useEffect, useState } from 'react';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  Button,
  Grid,
  TextField,
  Alert,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import { ExpandMore as ExpandIcon, ArrowForward as ArrowIcon } from '@mui/icons-material';
import { storeConfig } from '../../config/store';
import { palette } from '../../theme';
import Reveal from '../../components/common/Reveal';
import SizeGuideDialog from '../../components/common/SizeGuideDialog';

const useHashScroll = () => {
  const location = useLocation();
  useEffect(() => {
    if (!location.hash) return;
    const t = setTimeout(() => {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
    return () => clearTimeout(t);
  }, [location.hash, location.pathname]);
};

const SectionHeading: React.FC<{ id?: string; children: React.ReactNode; hx?: 'h2' }> = ({ id, children }) => (
  <Typography id={id} variant="h2" component="h2" gutterBottom sx={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', scrollMarginTop: 140 }}>
    {children}
  </Typography>
);

const bodySx = { color: 'text.secondary', maxWidth: '68ch' } as const;

export const AboutPage: React.FC = () => {
  useHashScroll();
  return (
    <>
      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 7 } }}>
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: { xs: 3, md: 6 }, alignItems: { md: 'center' } }}>
          <Box sx={{ flex: { md: '1 1 50%' }, minWidth: 0 }}>
            <Reveal>
              <Typography variant="h1" component="h1" gutterBottom sx={{ fontSize: 'clamp(2.5rem, 6vw, 5rem)' }}>
                Fewer, better clothes
              </Typography>
              <Typography variant="body1" color="text.secondary" paragraph sx={{ maxWidth: '50ch', fontSize: '1.125rem' }}>
                {storeConfig.name} began with a simple frustration: wardrobes full of clothes, nothing to wear.
                So we make a small number of pieces, properly, in fabrics that keep their shape and colours
                that go with everything you already own.
              </Typography>
              <Typography variant="body1" color="text.secondary" paragraph sx={{ maxWidth: '50ch' }}>
                This storefront is a template any independent brand can make its own: swap the name, colours and
                catalogue (see <code style={{ fontFamily: 'inherit' }}>src/config/store.ts</code>) and start selling.
                The pieces below are samples to show the layout at full strength.
              </Typography>
              <Button variant="contained" size="large" component={RouterLink} to="/products" endIcon={<ArrowIcon />} sx={{ mt: 1.5 }}>
                Shop the collection
              </Button>
            </Reveal>
          </Box>
          <Box sx={{ flex: { md: '1 1 50%' }, minWidth: 0 }}>
            <Reveal delay={120}>
              <Box
                component="img"
                src="https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1200&q=80"
                alt="A rail of neutral clothing in soft light"
                sx={{ width: '100%', height: { xs: 320, md: 520 }, objectFit: 'cover', backgroundColor: palette.surface }}
              />
            </Reveal>
          </Box>
        </Box>
      </Container>

      <Box sx={{ backgroundColor: palette.surface, py: { xs: 6, md: 9 } }}>
        <Container maxWidth="lg">
          <SectionHeading>How we work</SectionHeading>
          <Grid container spacing={{ xs: 3, md: 5 }} sx={{ mt: 1 }}>
            {[
              {
                title: 'Natural fabrics first',
                body: 'Wool, linen, silk and organic cotton from traceable mills. Every product page lists its exact composition and how to care for it.',
                image: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=800&q=80',
                alt: 'Folded cotton garments',
              },
              {
                title: 'Made to be repaired',
                body: 'Strong seams, spare buttons in every parcel, and free repairs on stitching for the life of the garment. Keeping a piece is the most sustainable choice of all.',
                image: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=800&q=80',
                alt: 'Soft knitwear in neutral tones',
              },
              {
                title: 'Small runs, no waste',
                body: 'We produce in small batches and restock what earns it. Fewer markdowns, fewer discards, and pieces that hold their value.',
                image: 'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&w=800&q=80',
                alt: 'Inside a calm clothing store',
              },
            ].map((card, i) => (
              <Grid size={{ xs: 12, md: 4 }} key={card.title}>
                <Reveal delay={i * 90}>
                  <Box component="img" src={card.image} alt={card.alt} loading="lazy" sx={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', backgroundColor: palette.paper }} />
                  <Typography variant="h3" component="h3" sx={{ fontSize: '1.2rem', mt: 2, mb: 1 }}>
                    {card.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {card.body}
                  </Typography>
                </Reveal>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 9 } }}>
        <Grid container spacing={{ xs: 4, md: 8 }}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Reveal>
            <SectionHeading id="sustainability">Sustainability, honestly</SectionHeading>
            <Typography variant="body1" paragraph sx={bodySx}>
              We publish the fabric of every piece and the factory region it was made in. Where we fall short —
              some synthetics in linings, air freight on urgent restocks, we would rather say so here than hide
              it in a footnote.
            </Typography>
            <Typography variant="body1" sx={bodySx}>
              Replace this section with your own commitments: materials targets, packaging, living-wage policies
              and the date you will report progress next.
            </Typography>
            </Reveal>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Reveal delay={100}>
            <SectionHeading id="careers">Work with us</SectionHeading>
            <Typography variant="body1" paragraph sx={bodySx}>
              We are a small team hiring slowly and deliberately, pattern cutting, customer care and the odd
              warehouse hand. Send a short note about the work you loved doing most.
            </Typography>
            <Button
              variant="contained"
              component="a"
              href={`mailto:${storeConfig.email}?subject=${encodeURIComponent('Working with ' + storeConfig.name)}`}
            >
              Email us about roles
            </Button>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              No suitable role today? Join the newsletter on the home page and hear first when one opens.
            </Typography>
            </Reveal>
          </Grid>
        </Grid>
      </Container>
    </>
  );
};

const helpFaqs = [
  {
    q: 'How do I track my order?',
    a: 'Sign in and open My orders, every order shows its status and estimated delivery date. We also email tracking the moment your parcel leaves us.',
  },
  {
    q: 'Can I change or cancel an order?',
    a: `Orders can be changed within 2 hours of placement, email ${storeConfig.email} with your order number. After that, our ${storeConfig.returnDays}-day free returns are the fastest route to a different size.`,
  },
  {
    q: 'Do you ship internationally?',
    a: 'We currently ship within the country of our store address, with duties included, no surprise fees at the door. International shipping is on our roadmap.',
  },
  {
    q: 'How does sizing run?',
    a: 'Relaxed and true to size. Between sizes in tailoring and knitwear, size down; in shirts, size up. The size guide (below) has garment measurements in centimetres.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'Visa, Mastercard, American Express, PayPal and Apple Pay, all processed over encrypted, PCI-compliant checkout. We never store card numbers.',
  },
  {
    q: 'How do repairs work?',
    a: 'Email us with your order number and a photo of the issue. Seams and buttons are repaired free for the life of the garment; postage is on us within the first year.',
  },
];

export const HelpPage: React.FC = () => {
  useHashScroll();
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [formError, setFormError] = useState('');
  const [sent, setSent] = useState(false);

  const submitContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) || form.message.trim().length < 10) {
      setFormError('Add your name, a valid email and a short message (10+ characters) so we can help properly.');
      return;
    }
    setFormError('');
    try {
      const existing = JSON.parse(localStorage.getItem('atelier-contact') || '[]');
      localStorage.setItem('atelier-contact', JSON.stringify([...existing, { ...form, at: new Date().toISOString() }]));
    } catch {
      // the mailto fallback below remains available
    }
    setSent(true);
  };

  const mailtoHref = `mailto:${storeConfig.email}?subject=${encodeURIComponent('A question for ' + storeConfig.name)}&body=${encodeURIComponent(
    `${form.message}\n\n— ${form.name} (${form.email})`,
  )}`;

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3.5, md: 5 } }}>
      <Typography variant="h1" component="h1" gutterBottom sx={{ fontSize: 'clamp(2.5rem, 6vw, 5rem)' }}>
        Help & contact
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 5, maxWidth: '62ch', fontSize: '1.125rem' }}>
        Shipping, returns and sizing, the details, in plain language. Anything else, write to us below.
      </Typography>

      <Grid container spacing={{ xs: 4, md: 6 }}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Reveal>
          <Box component="section" aria-labelledby="help-shipping" sx={{ mb: 5.5 }}>
            <SectionHeading id="shipping">Shipping & delivery</SectionHeading>
            <Typography variant="body1" paragraph sx={bodySx}>
              Orders placed before 2pm ship the same day from our store at {storeConfig.address}. Standard
              delivery takes 3–5 business days and costs {storeConfig.currencySymbol}
              {storeConfig.standardShipping.toFixed(2)}, free on orders over {storeConfig.currencySymbol}
              {storeConfig.freeShippingThreshold}. Express (1–2 business days) is {storeConfig.currencySymbol}
              {storeConfig.expressShipping.toFixed(2)}.
            </Typography>
            <Typography variant="body1" sx={bodySx}>
              Every parcel is tracked door to door, and delivery needs a signature only for orders over $500.
              Remote postcodes may add a day.
            </Typography>
          </Box>

          </Reveal>
          <Reveal>
          <Box component="section" aria-labelledby="help-returns" sx={{ mb: 5.5 }}>
            <SectionHeading id="returns">Returns & exchanges</SectionHeading>
            <Typography variant="body1" paragraph sx={bodySx}>
              You have {storeConfig.returnDays} days from delivery to return or exchange anything unworn with
              tags attached. Start from My orders, or email {storeConfig.email} with your order number, a
              prepaid label lands in your inbox within a day.
            </Typography>
            <Typography variant="body1" sx={bodySx}>
              Exchanges ship the day your parcel reaches us; refunds follow within 3–5 business days of arrival.
              Swimwear, pierced jewellery and personalised pieces are final sale.
            </Typography>
          </Box>

          </Reveal>
          <Reveal>
          <Box component="section" aria-labelledby="help-sizing" sx={{ mb: 5.5 }}>
            <SectionHeading id="sizing">Size guide</SectionHeading>
            <Typography variant="body1" paragraph sx={bodySx}>
              Our garments are cut relaxed and run true to size. Between sizes? Size down in tailoring and
              knitwear, up in shirts. Measure around the fullest point, keeping the tape level.
            </Typography>
            <Button variant="outlined" onClick={() => setSizeGuideOpen(true)}>
              Open the size chart
            </Button>
            <SizeGuideDialog open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />
          </Box>

          </Reveal>
          <Reveal>
          <Box component="section" aria-labelledby="help-faq">
            <SectionHeading id="faq">Frequently asked questions</SectionHeading>
            <Box>
              {helpFaqs.map((f, i) => (
                <Accordion
                  key={f.q}
                  elevation={0}
                  defaultExpanded={i === 0}
                  sx={{
                    backgroundColor: 'transparent', boxShadow: 'none', mb: 1.25,
                    '& .MuiAccordionSummary-root': { px: 0, minHeight: 56 },
                    '& .MuiAccordionDetails-root': { px: 0, pb: 2.5 },
                  }}
                >
                  <AccordionSummary expandIcon={<ExpandIcon />} id={`help-faq-${i}`} aria-controls={`help-faq-p-${i}`}>
                    <Typography variant="subtitle1">{f.q}</Typography>
                  </AccordionSummary>
                  <AccordionDetails id={`help-faq-p-${i}`}>
                    <Typography variant="body1" color="text.secondary" sx={{ maxWidth: '64ch' }}>
                      {f.a}
                    </Typography>
                  </AccordionDetails>
                </Accordion>
              ))}
            </Box>
          </Box>
          </Reveal>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <Box sx={{ position: { md: 'sticky' }, top: { md: 128 } }}>
            <Reveal>
            <Box component="section" aria-labelledby="help-contact" sx={{ backgroundColor: palette.surface, p: { xs: 2.5, md: 3 } }}>
              <Box
                component="img"
                src="https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&w=900&q=80"
                alt="Inside the store, clothes on a rail"
                loading="lazy"
                sx={{ width: '100%', height: 180, objectFit: 'cover', backgroundColor: palette.paper, mb: 2.5 }}
              />
              <SectionHeading id="contact">Contact us</SectionHeading>
              <Typography variant="body2" color="text.secondary" paragraph>
                {storeConfig.email} · {storeConfig.phone}
                <br />
                {storeConfig.address}
                <br />
                Mon–Fri, 9am–5pm. A person replies within one business day.
              </Typography>

              {sent ? (
                <>
                  <Alert severity="success" sx={{ mb: 2 }}>
                    Message noted, thank you, {form.name.split(' ')[0]}. Prefer to send it from your own email?
                  </Alert>
                  <Button variant="contained" component="a" href={mailtoHref} fullWidth>
                    Open in your email app
                  </Button>
                </>
              ) : (
                <Box component="form" onSubmit={submitContact} noValidate>
                  {formError && (
                    <Alert severity="error" sx={{ mb: 2 }} role="alert">
                      {formError}
                    </Alert>
                  )}
                  <TextField fullWidth label="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} sx={{ mb: 2 }} autoComplete="name" />
                  <TextField fullWidth label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} sx={{ mb: 2 }} autoComplete="email" />
                  <TextField fullWidth label="How can we help?" multiline rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} sx={{ mb: 2.5 }} />
                  <Button type="submit" variant="contained" size="large" fullWidth>
                    Send message
                  </Button>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5, textAlign: 'center' }}>
                    Or email {storeConfig.email} directly.
                  </Typography>
                </Box>
              )}
            </Box>
            </Reveal>

            <Reveal delay={100}>
            <Box sx={{ mt: 3.5, backgroundColor: palette.surfaceStrong, p: { xs: 2.5, md: 3 } }}>
              <Typography variant="h3" component="h2" id="terms" sx={{ fontSize: '1.05rem', mb: 1, scrollMarginTop: 140 }}>
                Terms, in short
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                Prices include tax estimates shown at checkout; your provider confirms the final charge. We may
                cancel orders placed with obvious pricing errors and refund you in full.
              </Typography>
              <Typography variant="h3" component="h2" id="privacy" sx={{ fontSize: '1.05rem', mb: 1, mt: 3, scrollMarginTop: 140 }}>
                Privacy, in short
              </Typography>
              <Typography variant="body2" color="text.secondary">
                We use your details to fulfil orders and (only with permission) send email. Card data goes
                straight to the payment provider. Ask us any time to export or delete your data.
              </Typography>
            </Box>
            </Reveal>
          </Box>
        </Grid>
      </Grid>

      <Box sx={{ mt: { xs: 7, md: 10 } }}>
        <Reveal>
          <Typography variant="h2" component="h2" gutterBottom sx={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)' }}>
            Visit the store
          </Typography>
          <Typography variant="body1" color="text.secondary" paragraph sx={{ maxWidth: '62ch' }}>
            Pop in at {storeConfig.address}, Monday to Saturday. Coffee is on us while you browse the rails.
          </Typography>
        </Reveal>
        <Grid container spacing={{ xs: 2, md: 3 }} sx={{ mt: 2 }}>
          {[
            { src: '1445205170230-053b83016050', alt: 'Browsing a rail of neutral clothing', caption: 'The main rail, restocked weekly' },
            { src: '1490481651871-ab68de25d43d', alt: 'Clothing hanging in soft light', caption: 'New pieces land every Thursday' },
            { src: '1485968579580-b6d095142e6e', alt: 'Wearing a checked coat on the street', caption: 'Styling advice, always free' },
          ].map((photo, i) => (
            <Grid size={{ xs: 12, sm: 4 }} key={photo.src}>
              <Reveal delay={i * 90}>
                <Box
                  component="img"
                  src={`https://images.unsplash.com/photo-${photo.src}?auto=format&fit=crop&w=800&q=80`}
                  alt={photo.alt}
                  loading="lazy"
                  sx={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', backgroundColor: palette.surface }}
                />
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1.25 }}>
                  {photo.caption}
                </Typography>
              </Reveal>
            </Grid>
          ))}
        </Grid>
      </Box>
    </Container>
  );
};
