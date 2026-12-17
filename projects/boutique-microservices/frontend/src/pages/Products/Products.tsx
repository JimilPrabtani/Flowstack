import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  Button,
  Grid,
  InputLabel,
  MenuItem,
  FormControl,
  Select,
  Drawer,
  IconButton,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import {
  FilterList as FilterIcon,
  Close as CloseIcon,
  ViewModule as GridIcon,
  ViewList as ListIcon,
} from '@mui/icons-material';
import { Product } from '../../types';
import { productService } from '../../services/productService';
import { palette } from '../../theme';
import ProductCard from '../../components/common/ProductCard';
import SearchBar from '../../components/common/SearchBar';
import FilterPanel, { FilterState, defaultFilters } from '../../components/common/FilterPanel';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import Reveal from '../../components/common/Reveal';
import { formatPrice } from '../../config/store';

type SortKey = 'featured' | 'newest' | 'price-low' | 'price-high' | 'rating' | 'name';

const Products: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('featured');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [filters, setFilters] = useState<FilterState>(defaultFilters(1000));
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const appliedParams = useRef<string>('');

  useEffect(() => {
    let cancelled = false;
    productService
      .getAll()
      .then((all) => {
        if (!cancelled) {
          setProducts(all);
          const max = Math.ceil(Math.max(...all.map((p) => p.price), 100) / 10) * 10;
          setFilters((prev) => (prev.maxPrice >= max ? prev : { ...prev, maxPrice: max }));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const maxPrice = useMemo(
    () => Math.ceil(Math.max(...products.map((p) => p.price), 100) / 10) * 10,
    [products],
  );

  // URL is the source of truth for links from the header, home and search.
  useEffect(() => {
    const raw = location.search;
    if (appliedParams.current === raw) return;
    const params = new URLSearchParams(raw);
    const hasAny = ['category', 'q', 'sort', 'onSale'].some((k) => params.has(k));
    if (!hasAny && appliedParams.current !== '') return;
    appliedParams.current = raw;

    setQuery(params.get('q') ?? '');
    const s = params.get('sort') as SortKey | null;
    if (s && ['featured', 'newest', 'price-low', 'price-high', 'rating', 'name'].includes(s)) setSort(s);
    else setSort('featured');

    const cat = params.get('category');
    setFilters((prev) => ({
      ...prev,
      categories: cat ? [cat] : [],
      onSaleOnly: params.get('onSale') === 'true',
    }));
  }, [location.search]);

  const syncUrl = (nextQuery: string, nextSort: SortKey, nextFilters: FilterState) => {
    const params = new URLSearchParams();
    if (nextQuery.trim()) params.set('q', nextQuery.trim());
    if (nextSort !== 'featured') params.set('sort', nextSort);
    if (nextFilters.categories.length === 1) params.set('category', nextFilters.categories[0]);
    if (nextFilters.onSaleOnly) params.set('onSale', 'true');
    const qs = params.toString();
    appliedParams.current = qs ? `?${qs}` : '';
    setSearchParams(qs ? params : {}, { replace: true });
  };

  const handleQuery = (v: string) => {
    setQuery(v);
    syncUrl(v, sort, filters);
  };

  const handleSort = (v: SortKey) => {
    setSort(v);
    syncUrl(query, v, filters);
  };

  const handleFilters = (next: FilterState) => {
    setFilters(next);
    syncUrl(query, sort, next);
  };

  const categories = useMemo(() => Array.from(new Set(products.map((p) => p.category))).sort(), [products]);
  const sizeOptions = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.sizes?.forEach((s) => set.add(s)));
    const order = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'One Size'];
    const rest = Array.from(set).filter((s) => !order.includes(s)).sort((a, b) => Number(a) - Number(b) || a.localeCompare(b));
    return [...order.filter((s) => set.has(s)), ...rest];
  }, [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = products.filter((p) => {
      if (q && !(p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || (p.brand ?? '').toLowerCase().includes(q))) return false;
      if (filters.categories.length && !filters.categories.includes(p.category)) return false;
      if (p.price > filters.maxPrice) return false;
      if (filters.sizes.length && !(p.sizes ?? []).some((s) => filters.sizes.includes(s))) return false;
      if (filters.minRating > 0 && (p.rating ?? 0) < filters.minRating) return false;
      if (filters.inStockOnly && (p.inventory_quantity ?? p.inventory ?? 0) <= 0) return false;
      if (filters.onSaleOnly) {
        const onSale = (p.originalPrice && p.originalPrice > p.price) || (p.discountPercentage ?? 0) > 0;
        if (!onSale) return false;
      }
      return true;
    });

    list = [...list].sort((a, b) => {
      switch (sort) {
        case 'price-low': return a.price - b.price;
        case 'price-high': return b.price - a.price;
        case 'name': return a.name.localeCompare(b.name);
        case 'rating': return (b.rating ?? 0) - (a.rating ?? 0);
        case 'newest': return new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime();
        default: return 0;
      }
    });
    return list;
  }, [products, query, sort, filters]);

  const clearEverything = () => {
    setQuery('');
    setSort('featured');
    const cleared = defaultFilters(maxPrice);
    setFilters(cleared);
    syncUrl('', 'featured', cleared);
  };

  const filterPanel = (
    <FilterPanel value={filters} onChange={handleFilters} categories={categories} sizes={sizeOptions} maxPrice={maxPrice} />
  );

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <LoadingSkeleton count={9} />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3.5, md: 5 } }}>
      <Reveal>
        <Box sx={{ mb: 3 }}>
          <Typography variant="h1" component="h1" gutterBottom sx={{ fontSize: 'clamp(2.5rem, 6vw, 5rem)' }}>
            {filters.categories.length === 1 ? filters.categories[0] : 'All products'}
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ fontSize: '1.125rem', maxWidth: '52ch', mb: 1.25 }}>
            Everyday clothing in natural fabrics, from {formatPrice(Math.min(...products.map((p) => p.price), 0))}.
            Free shipping over $75, 30-day returns.
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {filtered.length} of {products.length} products
            {query.trim() ? ` matching “${query.trim()}”` : ''}
          </Typography>
        </Box>
      </Reveal>

      <Box sx={{ display: 'flex', gap: 1.25, flexWrap: 'wrap', alignItems: 'center', mb: 3.5 }}>
        <Box sx={{ flexGrow: 1, minWidth: { xs: '100%', sm: 240 }, maxWidth: { sm: 380 } }}>
          <SearchBar value={query} onChange={handleQuery} placeholder="Search dresses, coats, fabrics…" />
        </Box>
        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel id="sort-label">Sort by</InputLabel>
          <Select
            labelId="sort-label"
            label="Sort by"
            value={sort}
            onChange={(e) => handleSort(e.target.value as SortKey)}
            sx={{ borderRadius: 2, backgroundColor: palette.paper }}
          >
            <MenuItem value="featured">Featured</MenuItem>
            <MenuItem value="newest">Newest</MenuItem>
            <MenuItem value="price-low">Price: low to high</MenuItem>
            <MenuItem value="price-high">Price: high to low</MenuItem>
            <MenuItem value="rating">Top rated</MenuItem>
            <MenuItem value="name">Name: A–Z</MenuItem>
          </Select>
        </FormControl>
        <ToggleButtonGroup
          value={view}
          exclusive
          onChange={(_, v) => v && setView(v)}
          aria-label="Product layout"
          size="small"
          sx={{ '& .MuiToggleButton-root': { borderRadius: 2, px: 1.25, minHeight: 40 } }}
        >
          <ToggleButton value="grid" aria-label="Grid view">
            <GridIcon sx={{ fontSize: '1.1rem' }} />
          </ToggleButton>
          <ToggleButton value="list" aria-label="List view">
            <ListIcon sx={{ fontSize: '1.1rem' }} />
          </ToggleButton>
        </ToggleButtonGroup>
        <Button
          variant="outlined"
          startIcon={<FilterIcon />}
          onClick={() => setFilterDrawerOpen(true)}
          sx={{ display: { md: 'none' }, minHeight: 40 }}
        >
          Filters
        </Button>
      </Box>

      <Grid container spacing={{ xs: 0, md: 5 }}>
        <Grid size={{ xs: 12, md: 3 }} sx={{ display: { xs: 'none', md: 'block' } }}>
          <Box sx={{ position: 'sticky', top: 128 }}>
            <Reveal>{filterPanel}</Reveal>
          </Box>
        </Grid>

        <Grid size={{ xs: 12, md: 9 }}>
          {filtered.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 9, px: 2 }}>
              <Typography variant="h2" component="h2" gutterBottom sx={{ fontSize: '1.6rem' }}>
                Nothing matches those filters
              </Typography>
              <Typography variant="body1" color="text.secondary" paragraph>
                Try widening the price range or clearing a category or two.
              </Typography>
              <Button variant="contained" onClick={clearEverything}>
                Clear search & filters
              </Button>
              <Box sx={{ mt: 2 }}>
                <Button variant="text" onClick={() => navigate('/')}>
                  Back to the home page
                </Button>
              </Box>
            </Box>
          ) : view === 'list' ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5 }}>
              {filtered.map((p, i) => (
                <Reveal key={p.id} delay={Math.min(i, 3) * 70}>
                  <ProductCard product={p} variant="list" />
                </Reveal>
              ))}
            </Box>
          ) : (
            <Grid container spacing={{ xs: 2, md: 3 }}>
              {filtered.map((p, i) => (
                <Grid size={{ xs: 6, sm: 4, lg: 4 }} key={p.id}>
                  <Reveal delay={(i % 4) * 70}>
                    <ProductCard product={p} />
                  </Reveal>
                </Grid>
              ))}
            </Grid>
          )}
        </Grid>
      </Grid>

      <Drawer
        anchor="left"
        open={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        aria-label="Filters"
      >
        <Box sx={{ width: 320, maxWidth: '88vw', px: 2.5, py: 2, overflowY: 'auto' }} className="slim-scroll">
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h4" sx={{ fontSize: '1.15rem' }}>
              Filters
            </Typography>
            <IconButton onClick={() => setFilterDrawerOpen(false)} aria-label="Close filters" size="small">
              <CloseIcon />
            </IconButton>
          </Box>
          {filterPanel}
          <Button variant="contained" fullWidth onClick={() => setFilterDrawerOpen(false)} sx={{ mt: 2 }}>
            Show {filtered.length} {filtered.length === 1 ? 'product' : 'products'}
          </Button>
        </Box>
      </Drawer>
    </Container>
  );
};

export default Products;
