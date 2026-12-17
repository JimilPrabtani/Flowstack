import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dialog,
  DialogContent,
  IconButton,
  Box,
  Typography,
  Button,
  Grid,
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { Product } from '../../types';
import { useCart } from '../../contexts/CartContext';
import { formatPrice } from '../../config/store';
import { palette } from '../../theme';
import RatingStars from './RatingStars';
import SizeGuideDialog from './SizeGuideDialog';

interface QuickViewDialogProps {
  product: Product | null;
  onClose: () => void;
}

/** One quick-view dialog for the whole page: pass the product to show. */
const QuickViewDialog: React.FC<QuickViewDialogProps> = ({ product, onClose }) => {
  const navigate = useNavigate();
  const { addItem, openCart } = useCart();
  const [size, setSize] = useState<string | undefined>(undefined);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [sizeError, setSizeError] = useState(false);

  useEffect(() => {
    if (product) {
      setSize(product.sizes && product.sizes.length === 1 ? product.sizes[0] : undefined);
      setSizeError(false);
    }
  }, [product]);

  if (!product) return null;

  const sizes = product.sizes ?? [];
  const needsSize = sizes.length > 1;
  const stock = product.inventory_quantity ?? product.inventory ?? 0;

  const handleAdd = () => {
    if (needsSize && !size) {
      setSizeError(true);
      return;
    }
    addItem(product, size ? { size } : undefined);
    onClose();
    openCart();
  };

  return (
    <>
      <Dialog open onClose={onClose} maxWidth="md" fullWidth aria-label={`Quick view of ${product.name}`}>
        <IconButton
          onClick={onClose}
          aria-label="Close quick view"
          size="small"
          sx={{ position: 'absolute', top: 10, right: 10, zIndex: 2, backgroundColor: palette.paper }}
        >
          <CloseIcon />
        </IconButton>
        <DialogContent sx={{ p: 0 }}>
          <Grid container>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Box
                component="img"
                src={product.imageUrl}
                alt={product.name}
                sx={{ width: '100%', height: '100%', minHeight: 280, maxHeight: 520, objectFit: 'cover' }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Box sx={{ p: { xs: 2.5, sm: 3.5 }, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                <Typography variant="caption" sx={{ color: palette.muted }}>
                  {product.category}
                </Typography>
                <Typography variant="h3" component="h2" sx={{ fontSize: '1.4rem' }}>
                  {product.name}
                </Typography>
                <RatingStars rating={product.rating} reviewCount={product.reviewCount} />
                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.25 }}>
                  <Typography variant="h4" sx={{ fontWeight: 700 }}>
                    {formatPrice(product.price)}
                  </Typography>
                  {product.originalPrice && product.originalPrice > product.price && (
                    <Typography variant="body1" sx={{ color: palette.muted, textDecoration: 'line-through' }}>
                      {formatPrice(product.originalPrice)}
                    </Typography>
                  )}
                </Box>
                <Typography variant="body2" color="text.secondary">
                  {product.description}
                </Typography>

                {needsSize && (
                  <Box sx={{ mt: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <Typography variant="subtitle2">Size</Typography>
                      <Button size="small" onClick={() => setSizeGuideOpen(true)} sx={{ minHeight: 44, px: 0.5 }}>
                        Size guide
                      </Button>
                    </Box>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mt: 0.5 }}>
                      {sizes.map((s) => (
                        <Button
                          key={s}
                          variant={size === s ? 'contained' : 'outlined'}
                          size="small"
                          onClick={() => {
                            setSize(s);
                            setSizeError(false);
                          }}
                          aria-pressed={size === s}
                          sx={{ minWidth: 48, minHeight: 42 }}
                        >
                          {s}
                        </Button>
                      ))}
                    </Box>
                    {sizeError && (
                      <Typography variant="caption" sx={{ color: palette.sale, display: 'block', mt: 0.75 }}>
                        Please choose a size first
                      </Typography>
                    )}
                  </Box>
                )}

                <Button
                  variant="contained"
                  size="large"
                  onClick={handleAdd}
                  disabled={stock <= 0}
                  fullWidth
                  sx={{ mt: 1.5 }}
                >
                  {stock <= 0 ? 'Sold out' : `Add to bag, ${formatPrice(product.price)}`}
                </Button>
                <Button
                  variant="text"
                  onClick={() => {
                    onClose();
                    navigate(`/products/${product.id}`);
                  }}
                  sx={{ alignSelf: 'flex-start', px: 0 }}
                >
                  View full details
                </Button>
              </Box>
            </Grid>
          </Grid>
        </DialogContent>
      </Dialog>
      <SizeGuideDialog open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />
    </>
  );
};

export default QuickViewDialog;
