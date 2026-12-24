import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Drawer, Box, Typography, IconButton, Chip, Button } from '@mui/material';
import { Close as CloseIcon, ArrowForward as ArrowIcon } from '@mui/icons-material';
import { Product } from '../../types';
import { productService } from '../../services/productService';
import { storeConfig, formatPrice } from '../../config/store';
import { palette } from '../../theme';
import SearchBar from '../common/SearchBar';

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

const SearchOverlay: React.FC<SearchOverlayProps> = ({ open, onClose }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    let cancelled = false;
    productService.getAll().then((all) => {
      if (!cancelled) setProducts(all);
    });
    const t = setTimeout(() => inputRef.current?.focus(), 120);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.brand ?? '').toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [query, products]);

  const goToProduct = (id: string) => {
    onClose();
    navigate(`/products/${id}`);
  };

  const goToResults = () => {
    onClose();
    navigate(query.trim() ? `/products?q=${encodeURIComponent(query.trim())}` : '/products');
  };

  return (
    <Drawer
      anchor="top"
      open={open}
      onClose={onClose}
      PaperProps={{ sx: { maxHeight: '86vh' } }}
      aria-label="Search the store"
    >
      <Box className="slim-scroll" sx={{ overflowY: 'auto', mx: 'auto', width: '100%', maxWidth: 760, px: { xs: 2.5, sm: 3 }, py: { xs: 2.5, sm: 3.5 } }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h4" component="h2" sx={{ fontSize: '1.2rem' }}>
            Search
          </Typography>
          <IconButton onClick={onClose} aria-label="Close search" size="small">
            <CloseIcon />
          </IconButton>
        </Box>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            goToResults();
          }}
        >
          <SearchBar value={query} onChange={setQuery} placeholder="Try “cashmere coat” or “handbag”" inputRef={inputRef} />
        </form>

        {!query.trim() && (
          <Box sx={{ mt: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 1.25 }}>
              Popular right now
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
              {storeConfig.popularSearches.map((term) => (
                <Chip
                  key={term}
                  label={term}
                  clickable
                  variant="outlined"
                  onClick={() => setQuery(term)}
                  sx={{ borderRadius: 2, borderColor: palette.line, minHeight: 36 }}
                />
              ))}
            </Box>
          </Box>
        )}

        {query.trim() && (
          <Box sx={{ mt: 2.5 }}>
            {results.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                Nothing matched “{query.trim()}”. Try a category like Dresses or a fabric like linen.
              </Typography>
            ) : (
              <>
                {results.map((p) => (
                  <Box
                    key={p.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => goToProduct(p.id)}
                    onKeyDown={(e) => e.key === 'Enter' && goToProduct(p.id)}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 2,
                      py: 1.5,
                      cursor: 'pointer',
                      borderBottom: `1px solid ${palette.line}`,
                      '&:hover': { backgroundColor: palette.surface },
                      px: 1,
                      mx: -1,
                    }}
                  >
                    <Box component="img" src={p.imageUrl} alt="" sx={{ width: 52, height: 64, objectFit: 'cover', backgroundColor: palette.surface }} />
                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                      <Typography variant="subtitle2" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {p.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {p.category} · {formatPrice(p.price)}
                      </Typography>
                    </Box>
                    <ArrowIcon sx={{ fontSize: '1.05rem', color: palette.muted }} />
                  </Box>
                ))}
                <Button variant="contained" fullWidth onClick={goToResults} sx={{ mt: 2.5 }}>
                  See all results for “{query.trim()}”
                </Button>
              </>
            )}
          </Box>
        )}
      </Box>
    </Drawer>
  );
};

export default SearchOverlay;
