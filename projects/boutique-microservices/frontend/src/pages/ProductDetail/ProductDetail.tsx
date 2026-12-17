import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  Button,
  Grid,
  IconButton,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Breadcrumbs,
  Link,
} from '@mui/material';
import {
  Add as AddIcon,
  Remove as RemoveIcon,
  ExpandMore as ExpandIcon,
  FavoriteBorder as WishlistIcon,
  Favorite as WishlistedIcon,
  LocalShippingOutlined as ShippingIcon,
  Refresh as ReturnsIcon,
  ShieldOutlined as SecureIcon,
} from '@mui/icons-material';
import { Product } from '../../types';
import { productService } from '../../services/productService';
import { useCart } from '../../contexts/CartContext';
import { useWishlist } from '../../contexts/WishlistContext';
import { storeConfig, formatPrice } from '../../config/store';
import { palette } from '../../theme';
import ProductCard from '../../components/common/ProductCard';
import RatingStars from '../../components/common/RatingStars';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import SizeGuideDialog from '../../components/common/SizeGuideDialog';
import Reveal from '../../components/common/Reveal';

const ProductDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addItem, openCart } = useCart();
  const { isWishlisted, toggle } = useWishlist();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [size, setSize] = useState<string | undefined>(undefined);
  const [color, setColor] = useState<string | undefined>(undefined);
  const [sizeError, setSizeError] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [showBuyBar, setShowBuyBar] = useState(false);
  const buyBlockRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = buyBlockRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => setShowBuyBar(!entry.isIntersecting && entry.boundingClientRect.top < 0)),
      { threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [product]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    (async () => {
      if (!id) return;
      try {
        const found = await productService.getById(id);
        if (cancelled) return;
        setProduct(found);
        setSize(found.sizes && found.sizes.length === 1 ? found.sizes[0] : undefined);
        setColor(found.colors?.[0]?.name);
        setQuantity(1);
        setActiveImage(0);
        const all = await productService.getAll();
        if (cancelled) return;
        const sameCat = all.filter((p) => p.id !== found.id && p.category === found.category);
        const rest = all.filter((p) => p.id !== found.id && p.category !== found.category);
        setRelated([...sameCat, ...rest].slice(0, 4));
      } catch {
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const stock = product ? product.inventory_quantity ?? product.inventory ?? 0 : 0;
  const sizes = product?.sizes ?? [];
  const needsSize = sizes.length > 1;

  const gallery = useMemo(() => {
    if (!product) return [];
    const fromApi = (product.images ?? []).map((i) => i.url).filter(Boolean);
    return fromApi.length > 0 ? fromApi : [product.imageUrl];
  }, [product]);

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 5 }}>
        <LoadingSkeleton variant="detail" />
      </Container>
    );
  }

  if (notFound || !product) {
    return (
      <Container maxWidth="sm" sx={{ py: 10, textAlign: 'center' }}>
        <Typography variant="h1" component="h1" gutterBottom sx={{ fontSize: '2rem' }}>
          We could not find that piece
        </Typography>
        <Typography variant="body1" color="text.secondary" paragraph>
          It may have sold out or moved. Browse the full collection instead.
        </Typography>
        <Button variant="contained" component={RouterLink} to="/products" size="large">
          Shop all products
        </Button>
      </Container>
    );
  }

  const discount =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round((1 - product.price / product.originalPrice) * 100)
      : product.discountPercentage ?? 0;

  const tryAdd = (): boolean => {
    if (needsSize && !size) {
      setSizeError(true);
      return false;
    }
    addItem(product, { quantity, size, color });
    return true;
  };

  const handleAddToBag = () => {
    if (tryAdd()) openCart();
  };

  const handleBuyNow = () => {
    if (tryAdd()) navigate('/checkout');
  };

  const changeQty = (delta: number) => {
    setQuantity((q) => Math.min(Math.max(1, q + delta), Math.max(1, stock)));
  };

  const wishlisted = isWishlisted(product.id);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <Breadcrumbs aria-label="Breadcrumb" sx={{ mb: 3, '& .MuiBreadcrumbs-separator': { color: palette.faint } }}>
        <Link component={RouterLink} to="/" underline="hover" color="inherit" variant="body2">
          Home
        </Link>
        <Link component={RouterLink} to="/products" underline="hover" color="inherit" variant="body2">
          Shop
        </Link>
        <Link
          component={RouterLink}
          to={`/products?category=${encodeURIComponent(product.category)}`}
          underline="hover"
          color="inherit"
          variant="body2"
        >
          {product.category}
        </Link>
        <Typography variant="body2" sx={{ fontWeight: 600, color: palette.ink }}>
          {product.name}
        </Typography>
      </Breadcrumbs>

      <Grid container spacing={{ xs: 3, md: 6 }}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Reveal delay={60}>
          <Box sx={{ position: { md: 'sticky' }, top: { md: 128 } }}>
            <Box sx={{ backgroundColor: palette.surface, aspectRatio: { xs: 'auto', md: '4 / 5' }, height: { xs: 340, md: 'auto' }, overflow: 'hidden', position: 'relative' }}>
              <Box
                component="img"
                src={gallery[Math.min(activeImage, gallery.length - 1)]}
                alt={product.name}
                sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              {discount > 0 && (
                <Box sx={{ position: 'absolute', top: 12, left: 12, backgroundColor: palette.paper, color: palette.sale, px: 1.25, py: 0.5, fontWeight: 700, fontSize: '0.9rem' }}>
                  Save {discount}%
                </Box>
              )}
              {product.isNew && (
                <Box sx={{ position: 'absolute', top: 12, left: discount > 0 ? 104 : 12, backgroundColor: palette.ink, color: '#fff', px: 1.25, py: 0.5, fontWeight: 600, fontSize: '0.9rem' }}>
                  New
                </Box>
              )}
            </Box>
            {gallery.length > 1 && (
              <Box sx={{ display: 'flex', gap: 1, mt: 1.25 }}>
                {gallery.map((src, i) => (
                  <Box
                    key={`${src}-${i}`}
                    component="button"
                    type="button"
                    aria-label={`View photo ${i + 1} of ${product.name}`}
                    aria-pressed={i === activeImage}
                    onClick={() => setActiveImage(i)}
                    sx={{
                      p: 0,
                      border: `2px solid ${i === activeImage ? palette.ink : palette.line}`,
                      backgroundColor: palette.surface,
                      cursor: 'pointer',
                      width: 72,
                      height: 72,
                      overflow: 'hidden',
                    }}
                  >
                    <Box component="img" src={src} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </Box>
                ))}
              </Box>
            )}
          </Box>
          </Reveal>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <Reveal>
            <Typography variant="h1" component="h1" gutterBottom sx={{ fontSize: 'clamp(2.5rem, 5.5vw, 4.25rem)' }}>
              {product.name}
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ fontSize: '1.125rem', maxWidth: '46ch', mb: 2 }}>
              {product.description.split('. ')[0]}
              {product.description.includes('.') ? '.' : ''}
            </Typography>
          </Reveal>

          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5, mt: 2, flexWrap: 'wrap' }}>
            <Typography variant="body1" component="p" sx={{ fontSize: '1.7rem', fontWeight: 700 }}>
              {formatPrice(product.price)}
            </Typography>
            {product.originalPrice && product.originalPrice > product.price && (
              <Typography variant="body1" color="text.secondary" sx={{ textDecoration: 'line-through' }}>
                {formatPrice(product.originalPrice)}
              </Typography>
            )}
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
            Tax included. Free shipping over {formatPrice(storeConfig.freeShippingThreshold)}.
          </Typography>
          <Box sx={{ mt: 1.25 }}>
            <RatingStars rating={product.rating} reviewCount={product.reviewCount} />
          </Box>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 2.5 }}>
            {product.category}
            {product.brand ? ` · ${product.brand}` : ''}
          </Typography>

          {product.colors && product.colors.length > 0 && (
            <Box sx={{ mt: 3 }}>
              <Typography variant="subtitle2" gutterBottom>
                Colour: <Box component="span" sx={{ fontWeight: 400, color: palette.muted }}>{color}</Box>
              </Typography>
              <Box sx={{ display: 'flex', gap: 1 }}>
                {product.colors.map((c) => (
                  <Box
                    key={c.name}
                    component="button"
                    type="button"
                    aria-label={`Colour ${c.name}`}
                    aria-pressed={color === c.name}
                    title={c.name}
                    onClick={() => setColor(c.name)}
                    sx={{
                      width: 38,
                      height: 38,
                      borderRadius: '50%',
                      border: `2px solid ${color === c.name ? palette.ink : palette.line}`,
                      backgroundColor: c.hex,
                      cursor: 'pointer',
                      p: 0,
                    }}
                  />
                ))}
              </Box>
            </Box>
          )}

          {sizes.length > 0 && (
            <Box sx={{ mt: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="subtitle2" component="h2">
                  Size{size ? `, ${size}` : ''}
                </Typography>
                <Button size="small" onClick={() => setSizeGuideOpen(true)} sx={{ minHeight: 44 }}>
                  Size guide
                </Button>
              </Box>
              <Box id="product-size-options" sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.85, mt: 0.75, scrollMarginTop: 120 }} role="group" aria-label="Choose a size">
                {sizes.map((s) => {
                  const active = size === s;
                  return (
                    <Button
                      key={s}
                      variant={active ? 'contained' : 'outlined'}
                      onClick={() => {
                        setSize(s);
                        setSizeError(false);
                      }}
                      aria-pressed={active}
                      sx={{
                        minWidth: 56,
                        minHeight: 46,
                        px: 1.5,
                        ...(active ? {} : { borderColor: palette.line, color: palette.ink, '&:hover': { borderColor: palette.ink, backgroundColor: palette.paper } }),
                      }}
                    >
                      {s}
                    </Button>
                  );
                })}
              </Box>
              {sizeError && (
                <Typography variant="body2" role="alert" sx={{ color: palette.sale, mt: 1, fontWeight: 600 }}>
                  Please choose a size first
                </Typography>
              )}
            </Box>
          )}

          <Reveal delay={90}>
          <Box ref={buyBlockRef} sx={{ mt: 3.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Quantity
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', border: `1px solid ${palette.line}`, width: 'fit-content' }}>
                  <IconButton aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => changeQty(-1)}>
                    <RemoveIcon />
                  </IconButton>
                  <Typography aria-live="polite" sx={{ minWidth: 36, textAlign: 'center', fontWeight: 700 }}>
                    {quantity}
                  </Typography>
                  <IconButton aria-label="Increase quantity" disabled={quantity >= Math.max(1, stock)} onClick={() => changeQty(1)}>
                    <AddIcon />
                  </IconButton>
                </Box>
              </Box>
              <Typography variant="body2" color={stock <= 5 && stock > 0 ? palette.sale : 'text.secondary'} sx={{ fontWeight: stock > 0 && stock <= 5 ? 600 : 400 }}>
                {stock <= 0 ? 'Out of stock' : stock <= 5 ? `Only ${stock} left, order soon` : 'In stock, ships within 24 hours'}
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', gap: 1.25, mt: 3, flexWrap: 'wrap' }}>
              <Button variant="contained" size="large" onClick={handleAddToBag} disabled={stock <= 0} sx={{ flexGrow: 1, minWidth: 180 }}>
                {stock <= 0 ? 'Sold out' : `Add to bag, ${formatPrice(product.price * quantity)}`}
              </Button>
              <IconButton
                aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
                aria-pressed={wishlisted}
                onClick={() => toggle(product)}
                sx={{
                  border: `1px solid ${wishlisted ? palette.sale : palette.line}`,
                  borderRadius: 2,
                  width: 52,
                  height: 52,
                  color: wishlisted ? palette.sale : palette.ink,
                  '&:hover': { borderColor: palette.ink, backgroundColor: palette.paper },
                }}
              >
                {wishlisted ? <WishlistedIcon /> : <WishlistIcon />}
              </IconButton>
            </Box>
            <Button variant="outlined" size="large" onClick={handleBuyNow} disabled={stock <= 0} fullWidth sx={{ mt: 1.25 }}>
              Buy it now
            </Button>
          </Box>
          </Reveal>

          <Reveal delay={120}>
          <Box sx={{ mt: 3.5, display: 'flex', flexDirection: 'column', gap: 1.1 }}>
            {[
              { icon: <ShippingIcon sx={{ fontSize: '1.1rem' }} />, text: `Free shipping over ${formatPrice(storeConfig.freeShippingThreshold)} · arrives in 3–5 business days` },
              { icon: <ReturnsIcon sx={{ fontSize: '1.1rem' }} />, text: `${storeConfig.returnDays}-day free returns and exchanges` },
              { icon: <SecureIcon sx={{ fontSize: '1.1rem' }} />, text: 'Secure, encrypted checkout' },
            ].map((row) => (
              <Box key={row.text} sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                <Box sx={{ display: 'flex', color: palette.ink }}>{row.icon}</Box>
                <Typography variant="body2" color="text.secondary">
                  {row.text}
                </Typography>
              </Box>
            ))}
          </Box>
          </Reveal>

          <Reveal delay={160}>
          <Box sx={{ mt: 3 }}>
            {[
              {
                title: 'Details & fabric',
                body: (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
                    <Typography variant="body2" color="text.secondary">{product.description}</Typography>
                    {product.fabric && <Typography variant="body2" color="text.secondary">Fabric: {product.fabric}</Typography>}
                    {product.care && <Typography variant="body2" color="text.secondary">Care: {product.care}</Typography>}
                    <Typography variant="body2" color="text.secondary">Category: {product.category}</Typography>
                    <Typography variant="body2" color="text.secondary">SKU: {product.id}</Typography>
                  </Box>
                ),
              },
              {
                title: 'Shipping & returns',
                body: (
                  <Typography variant="body2" color="text.secondary">
                    Orders placed before 2pm ship the same day. Standard delivery 3–5 business days
                    ({formatPrice(storeConfig.standardShipping)}, free over {formatPrice(storeConfig.freeShippingThreshold)});
                    express 1–2 business days ({formatPrice(storeConfig.expressShipping)}). Changed your mind? Return
                    or exchange within {storeConfig.returnDays} days with a free label.
                  </Typography>
                ),
              },
              {
                title: `Reviews (${product.reviewCount ?? 0})`,
                body: product.rating ? (
                  <Box>
                    <RatingStars rating={product.rating} reviewCount={product.reviewCount} />
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1.25 }}>
                      Average rating from verified buyers. Written reviews appear here after delivery —
                      we invite every customer to share theirs.
                    </Typography>
                  </Box>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    No reviews yet, be the first to share how it fits.
                  </Typography>
                ),
              },
            ].map((section, i) => (
              <Accordion
                key={section.title}
                elevation={0}
                defaultExpanded={i === 0}
                sx={{
                  backgroundColor: 'transparent',
                  boxShadow: 'none',
                  mb: 1,
                  '& .MuiAccordionSummary-root': { px: 0, minHeight: 54 },
                  '& .MuiAccordionDetails-root': { px: 0, pb: 2.5 },
                }}
              >
                <AccordionSummary expandIcon={<ExpandIcon />} id={`detail-acc-${i}`} aria-controls={`detail-acc-p-${i}`}>
                  <Typography variant="subtitle1">{section.title}</Typography>
                </AccordionSummary>
                <AccordionDetails id={`detail-acc-p-${i}`}>{section.body}</AccordionDetails>
              </Accordion>
            ))}
          </Box>
          </Reveal>
        </Grid>
      </Grid>

      {related.length > 0 && (
        <Box sx={{ mt: { xs: 7, md: 10 } }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 2, mb: 3, flexWrap: 'wrap' }}>
            <Typography variant="h2" component="h2" sx={{ fontSize: 'clamp(1.5rem, 2.5vw, 2rem)' }}>
              You may also like
            </Typography>
            <Button component={RouterLink} to={`/products?category=${encodeURIComponent(product.category)}`} sx={{ fontWeight: 600 }}>
              More in {product.category}
            </Button>
          </Box>
          <Grid container spacing={{ xs: 2, md: 3 }}>
            {related.map((p, i) => (
              <Grid size={{ xs: 6, md: 3 }} key={p.id}>
                <Reveal delay={i * 70}>
                  <ProductCard product={p} />
                </Reveal>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      <SizeGuideDialog open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />

      <Box
        aria-hidden={!showBuyBar}
        sx={{
          position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 1200,
          display: { xs: 'block', md: 'none' },
          backgroundColor: palette.paper,
          borderTop: `2px solid ${palette.ink}`,
          px: 2, pt: 1.25, pb: 'max(14px, env(safe-area-inset-bottom))',
          transform: showBuyBar ? 'translateY(0)' : 'translateY(110%)',
          transition: 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)',
          visibility: showBuyBar ? 'visible' : 'hidden',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography variant="subtitle2" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {product.name}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {formatPrice(product.price * quantity)}
              {needsSize && !size ? ' · pick a size' : size ? ` · Size ${size}` : ''}
            </Typography>
          </Box>
          <Button
            variant="contained"
            onClick={() => {
              if (needsSize && !size) {
                setSizeError(true);
                document.getElementById('product-size-options')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                return;
              }
              handleAddToBag();
            }}
            disabled={stock <= 0}
            tabIndex={showBuyBar ? 0 : -1}
            sx={{ minHeight: 48, px: 2.5, whiteSpace: 'nowrap' }}
          >
            {stock <= 0 ? 'Sold out' : 'Add to bag'}
          </Button>
        </Box>
      </Box>
    </Container>
  );
};

export default ProductDetail;
