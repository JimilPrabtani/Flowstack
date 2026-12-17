import React, { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { Box, Button, IconButton, Typography } from '@mui/material';
import {
  FavoriteBorder as WishlistIcon,
  Favorite as WishlistedIcon,
  Add as AddIcon,
  VisibilityOutlined as QuickViewIcon,
} from '@mui/icons-material';
import { Product } from '../../types';
import { useCart } from '../../contexts/CartContext';
import { useWishlist } from '../../contexts/WishlistContext';
import { formatPrice } from '../../config/store';
import { displayFont, palette } from '../../theme';
import RatingStars from './RatingStars';
import QuickViewDialog from './QuickViewDialog';

interface ProductCardProps {
  product: Product;
  variant?: 'grid' | 'list';
  onQuickView?: (product: Product) => void;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, variant = 'grid', onQuickView }) => {
  const navigate = useNavigate();
  const { addItem, openCart } = useCart();
  const { isWishlisted, toggle } = useWishlist();
  const [showSizes, setShowSizes] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);

  const stock = product.inventory_quantity ?? product.inventory ?? 0;
  const isOutOfStock = stock <= 0;
  const sizes = product.sizes && product.sizes.length > 0 ? product.sizes : undefined;
  const wishlisted = isWishlisted(product.id);

  const discount =
    product.discountPercentage && product.discountPercentage > 0
      ? product.discountPercentage
      : product.originalPrice && product.originalPrice > product.price
        ? Math.round((1 - product.price / product.originalPrice) * 100)
        : 0;

  const handleQuickAddSize = (size: string) => {
    addItem(product, { size });
    setShowSizes(false);
    openCart();
  };

  const handleAdd = () => {
    if (sizes && sizes.length > 1) {
      setShowSizes((v) => !v);
      return;
    }
    addItem(product, sizes ? { size: sizes[0] } : undefined);
    openCart();
  };

  const openQuickView = () =>
    onQuickView ? onQuickView(product) : setQuickViewOpen(true);

  const imageBlock = (
    <Box
      className="product-media"
      sx={{
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: palette.surface,
        border: `1px solid ${palette.line}`,
        aspectRatio: variant === 'list' ? '4 / 3' : '4 / 5',
        width: variant === 'list' ? { xs: '100%', sm: 260 } : '100%',
        flexShrink: 0,
      }}
    >
      <Box
        component="img"
        src={product.imageUrl}
        alt={product.name}
        loading="lazy"
        onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
          const t = e.currentTarget;
          t.onerror = null;
          t.src = 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=900&q=80';
        }}
        sx={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer' }}
        onClick={() => navigate(`/products/${product.id}`)}
      />

      <Box sx={{ position: 'absolute', top: 12, left: 12, display: 'flex', flexDirection: 'column', gap: 0.75, alignItems: 'flex-start' }}>
        {product.isNew && (
          <Box
            sx={{
              backgroundColor: palette.ink,
              color: '#FFFFFF',
              px: 1.1,
              py: 0.35,
              fontSize: '0.7rem',
              fontWeight: 600,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            New Edit
          </Box>
        )}
        {discount > 0 && (
          <Box
            sx={{
              backgroundColor: palette.accent,
              color: '#FFFFFF',
              px: 1.1,
              py: 0.35,
              fontSize: '0.7rem',
              fontWeight: 600,
              letterSpacing: '0.06em',
            }}
          >
            −{discount}%
          </Box>
        )}
      </Box>

      <IconButton
        aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
        aria-pressed={wishlisted}
        onClick={() => toggle(product)}
        size="small"
        sx={{
          position: 'absolute',
          top: 8,
          right: 8,
          backgroundColor: 'rgba(255,255,255,0.9)',
          backdropFilter: 'blur(8px)',
          color: wishlisted ? palette.sale : palette.ink,
          '&:hover': { backgroundColor: '#FFFFFF' },
        }}
      >
        {wishlisted ? <WishlistedIcon sx={{ fontSize: '1.05rem' }} /> : <WishlistIcon sx={{ fontSize: '1.05rem' }} />}
      </IconButton>

      {!isOutOfStock && !showSizes && (
        <Box
          className="product-card-actions"
          sx={{
            position: 'absolute',
            left: 12,
            right: 12,
            bottom: 12,
            display: 'flex',
            gap: 0.75,
          }}
        >
          <Button
            variant="contained"
            size="small"
            startIcon={<AddIcon />}
            onClick={handleAdd}
            sx={{
              flexGrow: 1,
              minHeight: 40,
              backgroundColor: 'rgba(28, 25, 23, 0.92)',
              backdropFilter: 'blur(8px)',
              fontSize: '0.78rem',
              '&:hover': { backgroundColor: palette.ink },
            }}
          >
            {sizes && sizes.length > 1 ? 'Quick add' : 'Add to bag'}
          </Button>
          <IconButton
            aria-label={`Quick view ${product.name}`}
            onClick={openQuickView}
            sx={{
              backgroundColor: 'rgba(255, 255, 255, 0.92)',
              backdropFilter: 'blur(8px)',
              color: palette.ink,
              minWidth: 40,
              minHeight: 40,
              '&:hover': { backgroundColor: '#FFFFFF' },
            }}
          >
            <QuickViewIcon sx={{ fontSize: '1.05rem' }} />
          </IconButton>
        </Box>
      )}

      {isOutOfStock && (
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(250, 250, 249, 0.76)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Typography
            variant="subtitle2"
            sx={{
              backgroundColor: palette.card,
              border: `1px solid ${palette.line}`,
              px: 1.75,
              py: 0.75,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              fontSize: '0.75rem',
            }}
          >
            Sold out
          </Typography>
        </Box>
      )}

      {showSizes && !isOutOfStock && (
        <Box
          sx={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(255, 255, 255, 0.96)',
            backdropFilter: 'blur(12px)',
            borderTop: `1px solid ${palette.line}`,
            p: 1.25,
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
            <Typography variant="caption" sx={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Select size
            </Typography>
            <Button
              size="small"
              variant="text"
              onClick={() => setShowSizes(false)}
              sx={{ minHeight: 28, px: 1, py: 0, fontSize: '0.75rem', color: palette.muted }}
            >
              Close
            </Button>
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.6 }}>
            {sizes?.map((s) => (
              <Button
                key={s}
                variant="outlined"
                size="small"
                onClick={() => handleQuickAddSize(s)}
                sx={{ minWidth: 40, px: 1, py: 0.4, minHeight: 36, fontSize: '0.82rem' }}
              >
                {s}
              </Button>
            ))}
          </Box>
        </Box>
      )}
    </Box>
  );

  const body = (
    <Box sx={{ pt: 1.75, display: 'flex', flexDirection: 'column', gap: 0.45, flexGrow: 1 }}>
      <Typography
        variant="caption"
        sx={{ color: palette.muted, textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: '0.72rem' }}
      >
        {product.category}
      </Typography>
      <Typography
        component={RouterLink}
        to={`/products/${product.id}`}
        sx={{
          fontFamily: displayFont,
          fontSize: '1.22rem',
          fontWeight: 600,
          lineHeight: 1.25,
          color: palette.ink,
          textDecoration: 'none',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          '&:hover': { textDecoration: 'underline', textUnderlineOffset: 3 },
        }}
      >
        {product.name}
      </Typography>
      <RatingStars rating={product.rating} reviewCount={product.reviewCount} />
      <Box className="tabular-nums" sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mt: 0.35, flexWrap: 'wrap' }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600, color: palette.ink }}>
          {formatPrice(product.price)}
        </Typography>
        {product.originalPrice && product.originalPrice > product.price && (
          <Typography variant="body2" sx={{ color: palette.faint, textDecoration: 'line-through' }}>
            {formatPrice(product.originalPrice)}
          </Typography>
        )}
        {stock > 0 && stock <= 5 && (
          <Typography variant="caption" sx={{ color: palette.accent, fontWeight: 600 }}>
            Only {stock} left
          </Typography>
        )}
      </Box>
    </Box>
  );

  return (
    <>
      <Box
        sx={
          variant === 'list'
            ? { display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2.5, height: '100%' }
            : { display: 'flex', flexDirection: 'column', height: '100%' }
        }
      >
        {imageBlock}
        {body}
      </Box>
      {!onQuickView && (
        <QuickViewDialog product={quickViewOpen ? product : null} onClose={() => setQuickViewOpen(false)} />
      )}
    </>
  );
};

export default ProductCard;
