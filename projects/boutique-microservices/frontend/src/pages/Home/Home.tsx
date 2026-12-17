import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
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
import {
  ArrowForward as ArrowIcon,
  ExpandMore as ExpandIcon,
  Check as CheckIcon,
  NorthEast as DiagonalArrowIcon,
} from '@mui/icons-material';
import { Product } from '../../types';
import { productService } from '../../services/productService';
import { storeConfig } from '../../config/store';
import { displayFont, palette } from '../../theme';
import ProductCard from '../../components/common/ProductCard';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import Reveal from '../../components/common/Reveal';

const faqs = [
  {
    q: 'How fast is delivery?',
    a: `Orders ship within 24 hours. Standard delivery takes 3–5 business days and is free over ${storeConfig.freeShippingThreshold} dollars; express arrives in 1–2 business days.`,
  },
  {
    q: 'What if it does not fit?',
    a: `You have ${storeConfig.returnDays} days to return or exchange anything unworn, with free return labels on every order. Refunds land 3–5 days after we receive your parcel.`,
  },
  {
    q: 'How do sizes run?',
    a: 'Our cuts are relaxed and true to size. Between sizes in tailoring or knitwear, size down; in shirts, size up. Every product page links a full size guide.',
  },
  {
    q: 'Is checkout secure?',
    a: 'Yes. All traffic is encrypted over HTTPS (TLS 1.3), guarded by AWS WAF, and processed with strict PCI-aligned security.',
  },
];

const marqueeItems = [
  'Traceable Merino Wool',
  'European Flax Linen',
  'Sandwashed Mulberry Silk',
  'Lifetime Seam Repairs',
  `Free Shipping Over $${storeConfig.freeShippingThreshold}`,
  `${storeConfig.returnDays}-Day Easy Returns`,
];

const Home: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('All');
  const [heroIndex, setHeroIndex] = useState(0);
  const heroTouchX = useRef<number | null>(null);
  const [email, setEmail] = useState('');
  const [newsletterState, setNewsletterState] = useState<'idle' | 'done' | 'error'>('idle');

  useEffect(() => {
    let cancelled = false;
    productService
      .getAll()
      .then((all) => {
        if (!cancelled) setProducts(all);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const t = setInterval(() => setHeroIndex((i) => (i + 1) % storeConfig.heroImages.length), 5500);
    return () => clearInterval(t);
  }, []);

  const tabs = useMemo(() => {
    const cats = Array.from(new Set(products.map((p) => p.category)));
    return ['All', ...cats].slice(0, 6);
  }, [products]);

  const featured = useMemo(() => {
    const pool = tab === 'All' ? products : products.filter((p) => p.category === tab);
    return pool.slice(0, 8);
  }, [products, tab]);

  const subscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setNewsletterState('error');
      return;
    }
    try {
      localStorage.setItem('atelier-newsletter', email.trim());
    } catch {
      // storage unavailable, the confirmation below still stands
    }
    setNewsletterState('done');
  };

  return (
    <>
      {/* Hero — Editorial split stage with sticky photography & atelier typography */}
      <Box sx={{ borderBottom: `1px solid ${palette.line}` }}>
        <Container maxWidth="lg" disableGutters sx={{ px: { xs: 2.5, md: 4 } }}>
          <Grid container spacing={{ xs: 0, md: 5 }} alignItems="stretch">
            <Grid size={{ xs: 12, md: 6 }} sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <Box sx={{ py: { xs: 5, md: 8 }, pr: { md: 2 }, maxWidth: 560 }}>
                <Box
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 1,
                    px: 1.5,
                    py: 0.55,
                    mb: 2.5,
                    backgroundColor: palette.accentSoft,
                    border: `1px solid rgba(161, 98, 7, 0.25)`,
                  }}
                >
                  <Box sx={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: palette.accent }} />
                  <Typography
                    variant="caption"
                    sx={{ color: palette.accent, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: '0.72rem' }}
                  >
                    Collection 04 · New Season Edit
                  </Typography>
                </Box>

                <Typography variant="h1" component="h1" sx={{ mb: 2.5 }}>
                  Considered silhouettes,{' '}
                  <Box component="em" sx={{ fontStyle: 'italic', color: palette.accent, fontWeight: 500 }}>
                    crafted
                  </Box>{' '}
                  to endure.
                </Typography>

                <Typography variant="body1" color="text.secondary" sx={{ maxWidth: '45ch', mb: 4 }}>
                  Natural fabrics, honest proportions, and quiet tailoring designed to live on repeat.
                  Enjoy complimentary standard delivery over ${storeConfig.freeShippingThreshold}.
                </Typography>

                <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
                  <Button
                    variant="contained"
                    size="large"
                    component={RouterLink}
                    to="/products?sort=newest"
                    endIcon={<ArrowIcon />}
                  >
                    Explore the edit
                  </Button>
                  <Button
                    variant="outlined"
                    size="large"
                    component={RouterLink}
                    to="/products?onSale=true"
                    sx={{ borderColor: palette.line, '&:hover': { borderColor: palette.ink } }}
                  >
                    Archive &amp; sale
                  </Button>
                </Box>

                <Box
                  sx={{
                    mt: { xs: 5, md: 7 },
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
                    gap: 2.5,
                    backgroundColor: palette.surface,
                    border: `1px solid ${palette.line}`,
                    p: { xs: 2.5, md: 2.75 },
                  }}
                >
                  {[
                    [`Free shipping $${storeConfig.freeShippingThreshold}+`, '3–5 business days'],
                    [`${storeConfig.returnDays}-day returns`, 'Prepaid labels included'],
                    ['Natural fibres', 'Traceable wool & linen'],
                  ].map(([title, body]) => (
                    <Box key={title} sx={{ display: 'flex', gap: 1.25, alignItems: 'flex-start' }}>
                      <CheckIcon sx={{ mt: 0.25, fontSize: '1rem', color: palette.accent, flexShrink: 0 }} />
                      <Box>
                        <Typography variant="subtitle2" sx={{ fontSize: '0.82rem' }}>{title}</Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
                          {body}
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Box>
              </Box>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Box
                sx={{
                  position: { xs: 'relative', md: 'sticky' },
                  top: { md: 104 },
                  height: { xs: 360, md: 'calc(100svh - 104px)' },
                  minHeight: { md: 520 },
                  overflow: 'hidden',
                  backgroundColor: palette.surface,
                  mt: { xs: 2, md: 0 },
                  mb: { xs: 4, md: 0 },
                  touchAction: 'pan-y',
                }}
                onTouchStart={(e) => {
                  heroTouchX.current = e.touches[0].clientX;
                }}
                onTouchEnd={(e) => {
                  if (heroTouchX.current === null) return;
                  const dx = e.changedTouches[0].clientX - heroTouchX.current;
                  heroTouchX.current = null;
                  if (Math.abs(dx) > 40) {
                    setHeroIndex((i) => (i + (dx < 0 ? 1 : -1) + storeConfig.heroImages.length) % storeConfig.heroImages.length);
                  }
                }}
              >
                {storeConfig.heroImages.map((src, i) => (
                  <img
                    key={src}
                    src={src}
                    alt={`Atelier seasonal lookbook ${i + 1}`}
                    className={`hero-crossfade${i === heroIndex ? ' is-active' : ''}`}
                    loading={i === 0 ? 'eager' : 'lazy'}
                  />
                ))}
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(to top, rgba(28,25,23,0.45) 0%, rgba(28,25,23,0) 45%)',
                    pointerEvents: 'none',
                  }}
                />
                <Box
                  sx={{
                    position: 'absolute',
                    left: 20,
                    right: 20,
                    bottom: 20,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    zIndex: 2,
                  }}
                >
                  <Box sx={{ display: 'flex', gap: 0.75, alignItems: 'center' }}>
                    {storeConfig.heroImages.map((_, i) => (
                      <Box
                        key={i}
                        component="button"
                        type="button"
                        aria-label={`Show lookbook photo ${i + 1}`}
                        aria-current={i === heroIndex ? 'true' : undefined}
                        onClick={() => setHeroIndex(i)}
                        sx={{
                          width: i === heroIndex ? 32 : 12,
                          height: 4,
                          border: 'none',
                          backgroundColor: i === heroIndex ? '#FFFFFF' : 'rgba(255,255,255,0.48)',
                          cursor: 'pointer',
                          p: 0,
                          transition: 'width 320ms ease, background-color 320ms ease',
                        }}
                      />
                    ))}
                  </Box>
                  <Typography
                    className="tabular-nums"
                    variant="caption"
                    sx={{ color: '#FFFFFF', fontWeight: 600, letterSpacing: '0.12em' }}
                  >
                    0{heroIndex + 1} / 0{storeConfig.heroImages.length}
                  </Typography>
                </Box>
              </Box>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Kinetic editorial marquee */}
      <Box className="atelier-marquee" aria-hidden="true">
        <Box className="atelier-marquee-track" sx={{ py: 1.5 }}>
          {[...marqueeItems, ...marqueeItems].map((item, idx) => (
            <Box key={idx} sx={{ display: 'inline-flex', alignItems: 'center', gap: 3, px: 3 }}>
              <Typography
                variant="caption"
                sx={{ color: palette.ink, fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}
              >
                {item}
              </Typography>
              <Box sx={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: palette.accent }} />
            </Box>
          ))}
        </Box>
      </Box>

      {/* Categories — Numbered Lookbook Bento */}
      <Container maxWidth="lg" sx={{ py: { xs: 7, md: 11 } }}>
        <Reveal>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 2, mb: 4.5, flexWrap: 'wrap' }}>
            <Box>
              <Typography variant="caption" sx={{ color: palette.accent, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.14em', display: 'block', mb: 0.75 }}>
                Curated Departments
              </Typography>
              <Typography variant="h2" component="h2">
                Shop by silhouette
              </Typography>
            </Box>
            <Button component={RouterLink} to="/products" endIcon={<ArrowIcon />} sx={{ fontWeight: 600 }}>
              View full archive
            </Button>
          </Box>
        </Reveal>

        <Grid container spacing={{ xs: 2, md: 3 }}>
          {storeConfig.categoryTiles.map((cat, i) => (
            <Grid size={{ xs: 6, md: 3 }} key={cat.name}>
              <Reveal delay={i * 80}>
                <Box
                  component={RouterLink}
                  to={`/products?category=${encodeURIComponent(cat.name)}`}
                  sx={{
                    display: 'block',
                    textDecoration: 'none',
                    color: palette.ink,
                    '&:hover .cat-arrow': { transform: 'translate(3px, -3px)', color: palette.accent },
                  }}
                >
                  <Box
                    className="product-media"
                    sx={{
                      position: 'relative',
                      overflow: 'hidden',
                      backgroundColor: palette.surface,
                      border: `1px solid ${palette.line}`,
                      aspectRatio: '3 / 4',
                    }}
                  >
                    <Box
                      component="img"
                      src={cat.image}
                      alt={`${cat.name}, ${cat.blurb}`}
                      loading="lazy"
                      sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <Box
                      sx={{
                        position: 'absolute',
                        top: 12,
                        left: 12,
                        backgroundColor: 'rgba(250, 250, 249, 0.88)',
                        backdropFilter: 'blur(8px)',
                        px: 1,
                        py: 0.3,
                      }}
                    >
                      <Typography className="tabular-nums" variant="caption" sx={{ fontWeight: 700, letterSpacing: '0.1em' }}>
                        0{i + 1}
                      </Typography>
                    </Box>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1.5 }}>
                    <Typography sx={{ fontFamily: displayFont, fontSize: '1.35rem', fontWeight: 600 }}>
                      {cat.name}
                    </Typography>
                    <DiagonalArrowIcon className="cat-arrow" sx={{ fontSize: '1rem', color: palette.muted, transition: 'transform 200ms ease, color 200ms ease' }} />
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    {cat.blurb}
                  </Typography>
                </Box>
              </Reveal>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* Featured products with live category tabs */}
      <Box sx={{ backgroundColor: palette.surface, borderTop: `1px solid ${palette.line}`, borderBottom: `1px solid ${palette.line}`, py: { xs: 7, md: 11 } }}>
        <Container maxWidth="lg">
          <Reveal>
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'flex-start', md: 'flex-end' }, gap: 2.5, mb: 4.5 }}>
              <Box>
                <Typography variant="caption" sx={{ color: palette.accent, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.14em', display: 'block', mb: 0.75 }}>
                  The Seasonal Edit
                </Typography>
                <Typography variant="h2" component="h2" sx={{ mb: 0.5 }}>
                  Featured pieces
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  This season's foundational garments. Filter by department below.
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }} role="tablist" aria-label="Featured categories">
                {tabs.map((t) => {
                  const active = tab === t;
                  return (
                    <Button
                      key={t}
                      role="tab"
                      aria-selected={active}
                      variant={active ? 'contained' : 'outlined'}
                      size="small"
                      onClick={() => setTab(t)}
                      sx={{
                        minHeight: 40,
                        ...(active
                          ? {}
                          : { borderColor: palette.line, backgroundColor: palette.card, color: palette.ink, '&:hover': { borderColor: palette.ink, backgroundColor: palette.card } }),
                      }}
                    >
                      {t}
                    </Button>
                  );
                })}
              </Box>
            </Box>
          </Reveal>

          {loading ? (
            <LoadingSkeleton count={8} />
          ) : featured.length === 0 ? (
            <Typography variant="body1" color="text.secondary">
              Nothing in {tab} right now. Try another category above.
            </Typography>
          ) : (
            <Grid container spacing={{ xs: 2, md: 3 }}>
              {featured.map((product, i) => (
                <Grid size={{ xs: 6, sm: 4, md: 3 }} key={product.id}>
                  <Reveal delay={(i % 4) * 70}>
                    <ProductCard product={product} />
                  </Reveal>
                </Grid>
              ))}
            </Grid>
          )}

          <Box sx={{ textAlign: 'center', mt: 6 }}>
            <Button variant="outlined" size="large" component={RouterLink} to="/products" endIcon={<ArrowIcon />}>
              Shop all {products.length} pieces
            </Button>
          </Box>
        </Container>
      </Box>

      {/* Editorial split */}
      <Container maxWidth="lg" sx={{ py: { xs: 7, md: 11 } }}>
        <Grid container spacing={{ xs: 4, md: 7 }} alignItems="center">
          <Grid size={{ xs: 12, md: 6 }}>
            <Reveal>
              <Box className="product-media" sx={{ overflow: 'hidden', backgroundColor: palette.surface, border: `1px solid ${palette.line}`, aspectRatio: '4 / 3' }}>
                <Box
                  component="img"
                  src="https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&w=1200&q=80"
                  alt="A calm clothing rail with neutral pieces"
                  loading="lazy"
                  sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </Box>
            </Reveal>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Reveal delay={100}>
              <Typography variant="caption" sx={{ color: palette.accent, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.14em', display: 'block', mb: 1 }}>
                Material Philosophy
              </Typography>
              <Typography variant="h2" component="h2" gutterBottom>
                Fewer, better garments
              </Typography>
              <Typography variant="body1" color="text.secondary" paragraph sx={{ maxWidth: '52ch' }}>
                We produce small runs in fabrics that patina gracefully — traceable merino wool, European flax,
                and sandwashed silk. No loud logos, no seasonal disposability: garments designed to be worn on
                repeat and repaired rather than replaced.
              </Typography>
              <Typography variant="body1" color="text.secondary" paragraph sx={{ maxWidth: '52ch' }}>
                Every product page lists exact fabric composition and care instructions, backed by complimentary
                seam and button repairs for life.
              </Typography>
              <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mt: 3.5 }}>
                <Button variant="contained" size="large" component={RouterLink} to="/about">
                  Our story
                </Button>
                <Button variant="outlined" size="large" component={RouterLink} to="/help#sizing">
                  Size guide
                </Button>
              </Box>
            </Reveal>
          </Grid>
        </Grid>
      </Container>

      {/* Service rows — Dark Atelier Obsidian band */}
      <Box sx={{ backgroundColor: palette.ink, color: '#FFFFFF', py: { xs: 7, md: 11 } }}>
        <Container maxWidth="lg">
          <Grid container spacing={{ xs: 4, md: 8 }}>
            <Grid size={{ xs: 12, md: 4 }}>
              <Box sx={{ position: { md: 'sticky' }, top: { md: 132 } }}>
                <Typography variant="caption" sx={{ color: '#FCD34D', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.14em', display: 'block', mb: 1 }}>
                  Atelier Standards
                </Typography>
                <Typography variant="h2" component="h2" sx={{ color: '#FFFFFF' }}>
                  Buying, made effortless
                </Typography>
                <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.74)', mt: 2, maxWidth: '36ch' }}>
                  Transparent shipping, no-friction returns, and clear care notes before you add anything to your bag.
                </Typography>
                <Button
                  variant="outlined"
                  component={RouterLink}
                  to="/help"
                  sx={{
                    mt: 3.5,
                    borderColor: 'rgba(255,255,255,0.55)',
                    color: '#FFFFFF',
                    '&:hover': { backgroundColor: '#FFFFFF', color: palette.ink, borderColor: '#FFFFFF' },
                  }}
                >
                  Visit help centre
                </Button>
              </Box>
            </Grid>
            <Grid size={{ xs: 12, md: 8 }}>
              {[
                {
                  title: 'Shipping & delivery',
                  lines: [
                    `Free standard shipping over $${storeConfig.freeShippingThreshold} (3–5 business days)`,
                    `Express delivery in 1–2 business days for $${storeConfig.expressShipping}`,
                    'Tracked door-to-door with automated status notifications',
                  ],
                  image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=700&q=80',
                  alt: 'Clothes being prepared for delivery',
                  flip: false,
                },
                {
                  title: 'Returns & exchanges',
                  lines: [
                    `${storeConfig.returnDays} days to decide, prepaid return label included`,
                    'Instant size exchanges dispatched the day your parcel arrives',
                    'Refunds issued back to your original payment method in 3–5 days',
                  ],
                  image: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=700&q=80',
                  alt: 'Folded garments ready to return or exchange',
                  flip: true,
                },
                {
                  title: 'Fit, fabric & lifetime care',
                  lines: [
                    'Relaxed true-to-size tailoring with detailed measurements',
                    'Full fibre provenance and garment care notes on every page',
                    'Complimentary repairs on seams, hems, and buttons',
                  ],
                  image: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=700&q=80',
                  alt: 'Knitwear in soft neutral tones',
                  flip: false,
                },
              ].map((block, i) => (
                <Box
                  key={block.title}
                  sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: block.flip ? 'row-reverse' : 'row' },
                    gap: { xs: 2.5, sm: 4 },
                    py: { xs: 4, md: 5 },
                    borderTop: i === 0 ? 'none' : '1px solid rgba(255,255,255,0.14)',
                    pt: i === 0 ? 0 : { xs: 4, md: 5 },
                  }}
                >
                  <Box
                    component="img"
                    src={block.image}
                    alt={block.alt}
                    loading="lazy"
                    sx={{
                      width: { xs: '100%', sm: 230 },
                      height: { xs: 190, sm: 205 },
                      objectFit: 'cover',
                      flexShrink: 0,
                      backgroundColor: 'rgba(255,255,255,0.06)',
                    }}
                  />
                  <Box>
                    <Typography variant="h3" component="h3" sx={{ color: '#FFFFFF', fontSize: '1.65rem', mb: 1.5 }}>
                      {block.title}
                    </Typography>
                    <Box component="ul" sx={{ m: 0, pl: 2.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
                      {block.lines.map((line) => (
                        <Typography component="li" variant="body2" key={line} sx={{ color: 'rgba(255,255,255,0.82)', fontSize: '0.95rem' }}>
                          {line}
                        </Typography>
                      ))}
                    </Box>
                  </Box>
                </Box>
              ))}
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* FAQ beside layered editorial photography */}
      <Container maxWidth="lg" sx={{ py: { xs: 7, md: 11 } }}>
        <Grid container spacing={{ xs: 4, md: 7 }} alignItems="center">
          <Grid size={{ xs: 12, md: 6 }}>
            <Reveal>
              <Typography variant="caption" sx={{ color: palette.accent, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.14em', display: 'block', mb: 1 }}>
                Client Concierge
              </Typography>
              <Typography variant="h2" component="h2" gutterBottom>
                Questions, answered
              </Typography>
              <Typography variant="body1" color="text.secondary" paragraph>
                Still unsure? Write to us at{' '}
                <Box component="a" href={`mailto:${storeConfig.email}`} sx={{ color: palette.ink, fontWeight: 600 }}>
                  {storeConfig.email}
                </Box>{' '}
                — a specialist replies within one business day.
              </Typography>
              <Box sx={{ mt: 3 }}>
                {faqs.map((f, i) => (
                  <Accordion
                    key={f.q}
                    elevation={0}
                    defaultExpanded={i === 0}
                    sx={{
                      backgroundColor: 'transparent',
                      boxShadow: 'none',
                      borderBottom: `1px solid ${palette.line}`,
                      mb: 0.5,
                      '&:before': { display: 'none' },
                      '& .MuiAccordionSummary-root': { px: 0, minHeight: 58 },
                      '& .MuiAccordionDetails-root': { px: 0, pb: 2.5 },
                    }}
                  >
                    <AccordionSummary expandIcon={<ExpandIcon />} aria-controls={`home-faq-${i}`} id={`home-faq-h-${i}`}>
                      <Typography variant="subtitle1">{f.q}</Typography>
                    </AccordionSummary>
                    <AccordionDetails id={`home-faq-${i}`}>
                      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: '58ch', lineHeight: 1.7 }}>
                        {f.a}
                      </Typography>
                    </AccordionDetails>
                  </Accordion>
                ))}
              </Box>
              <Button variant="contained" component={RouterLink} to="/help#faq" sx={{ mt: 4 }}>
                Read all help topics
              </Button>
            </Reveal>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Reveal delay={120}>
              <Box sx={{ position: 'relative', height: '100%' }}>
                <Box
                  component="img"
                  src="https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=1000&q=80"
                  alt="Wearing a tailored coat on a city street"
                  loading="lazy"
                  sx={{ width: '100%', height: { xs: 360, md: 540 }, objectFit: 'cover', backgroundColor: palette.surface, border: `1px solid ${palette.line}` }}
                />
                <Box
                  component="img"
                  src="https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=600&q=80"
                  alt="Atelier packaging and shopping bags"
                  loading="lazy"
                  sx={{
                    position: 'absolute',
                    left: { xs: 12, md: -32 },
                    bottom: { xs: 12, md: 32 },
                    width: { xs: '40%', md: 220 },
                    aspectRatio: '4 / 3',
                    objectFit: 'cover',
                    backgroundColor: palette.surface,
                    border: `4px solid ${palette.paper}`,
                    boxShadow: '0 16px 40px rgba(28, 25, 23, 0.14)',
                  }}
                />
              </Box>
            </Reveal>
          </Grid>
        </Grid>
      </Container>

      {/* Newsletter — Editorial Private Invitation */}
      <Container maxWidth="md" sx={{ pb: { xs: 2, md: 4 } }}>
        <Reveal>
          <Box
            sx={{
              backgroundColor: palette.surface,
              border: `1px solid ${palette.line}`,
              px: { xs: 3, md: 8 },
              py: { xs: 5, md: 7 },
              textAlign: 'center',
            }}
          >
            <Typography variant="caption" sx={{ color: palette.accent, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.14em', display: 'block', mb: 1 }}>
              Private Dispatch
            </Typography>
            <Typography variant="h2" component="h2" gutterBottom>
              First looks, twice a month
            </Typography>
            <Typography variant="body1" color="text.secondary" paragraph sx={{ maxWidth: '48ch', mx: 'auto' }}>
              Early access to small-batch drops, restocks, and care notes — plus{' '}
              <strong>{storeConfig.promoCodes.WELCOME10?.percent ?? 10}% off</strong> your first order when you join.
            </Typography>
            {newsletterState === 'done' ? (
              <Alert severity="success" sx={{ textAlign: 'left', mt: 2.5, maxWidth: 520, mx: 'auto' }}>
                Welcome in. Your code <strong>{Object.keys(storeConfig.promoCodes)[0]}</strong> works at checkout.
              </Alert>
            ) : (
              <Box component="form" onSubmit={subscribe} sx={{ mt: 3, maxWidth: 520, mx: 'auto' }}>
                <Box sx={{ display: 'flex', gap: 1, flexDirection: { xs: 'column', sm: 'row' } }}>
                  <TextField
                    fullWidth
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setNewsletterState('idle');
                    }}
                    placeholder="you@example.com"
                    aria-label="Email address for newsletter"
                    error={newsletterState === 'error'}
                    helperText={newsletterState === 'error' ? 'Please enter a valid email address.' : undefined}
                  />
                  <Button type="submit" variant="contained" size="large" sx={{ whiteSpace: 'nowrap', px: 4 }}>
                    Join list
                  </Button>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
                  Sent twice monthly. Unsubscribe in a single click.
                </Typography>
              </Box>
            )}
          </Box>
        </Reveal>
      </Container>
    </>
  );
};

export default Home;
