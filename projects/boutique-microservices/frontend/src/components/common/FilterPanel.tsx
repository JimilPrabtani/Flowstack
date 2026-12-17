import React from 'react';
import {
  Box,
  Typography,
  Checkbox,
  FormControlLabel,
  Slider,
  Button,
  Chip,
} from '@mui/material';
import { palette } from '../../theme';
import { formatPrice } from '../../config/store';

export interface FilterState {
  categories: string[];
  maxPrice: number;
  sizes: string[];
  minRating: number;
  inStockOnly: boolean;
  onSaleOnly: boolean;
}

export const defaultFilters = (maxPrice: number): FilterState => ({
  categories: [],
  maxPrice,
  sizes: [],
  minRating: 0,
  inStockOnly: false,
  onSaleOnly: false,
});

interface FilterPanelProps {
  value: FilterState;
  onChange: (next: FilterState) => void;
  categories: string[];
  sizes: string[];
  maxPrice: number;
}

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Typography variant="subtitle2" component="h3" sx={{ mb: 1.25 }}>
    {children}
  </Typography>
);

const FilterPanel: React.FC<FilterPanelProps> = ({ value, onChange, categories, sizes, maxPrice }) => {
  const toggleInList = (list: string[], item: string) =>
    list.includes(item) ? list.filter((i) => i !== item) : [...list, item];

  const activeCount =
    value.categories.length +
    value.sizes.length +
    (value.maxPrice < maxPrice ? 1 : 0) +
    (value.minRating > 0 ? 1 : 0) +
    (value.inStockOnly ? 1 : 0) +
    (value.onSaleOnly ? 1 : 0);

  const sectionSx = {
    py: 2.25,
    '&:first-of-type': { pt: 0.5 },
  } as const;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <Typography variant="subtitle1" component="h2">
          Filters
          {activeCount > 0 && (
            <Box component="span" sx={{ color: palette.muted, fontWeight: 500, ml: 0.75, fontSize: '0.9rem' }}>
              ({activeCount} active)
            </Box>
          )}
        </Typography>
        {activeCount > 0 && (
          <Button size="small" onClick={() => onChange(defaultFilters(maxPrice))} sx={{ minHeight: 36 }}>
            Clear all
          </Button>
        )}
      </Box>

      <Box component="section" aria-label="Filter by category" sx={sectionSx}>
        <SectionTitle>Category</SectionTitle>
        {categories.map((cat) => (
          <FormControlLabel
            key={cat}
            control={
              <Checkbox
                size="small"
                checked={value.categories.includes(cat)}
                onChange={() => onChange({ ...value, categories: toggleInList(value.categories, cat) })}
              />
            }
            label={<Typography variant="body2">{cat}</Typography>}
            sx={{ display: 'flex', ml: 0, mr: 0 }}
          />
        ))}
      </Box>

      <Box component="section" aria-label="Filter by price" sx={sectionSx}>
        <SectionTitle>Price</SectionTitle>
        <Typography variant="body2" color="text.secondary">
          Up to {formatPrice(value.maxPrice)}
        </Typography>
        <Slider
          value={value.maxPrice}
          onChange={(_, v) => onChange({ ...value, maxPrice: v as number })}
          min={0}
          max={maxPrice}
          step={5}
          aria-label="Maximum price"
          sx={{ color: palette.ink, mt: 1 }}
        />
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Typography variant="caption" color="text.secondary">
            {formatPrice(0)}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {formatPrice(maxPrice)}
          </Typography>
        </Box>
      </Box>

      {sizes.length > 0 && (
        <Box component="section" aria-label="Filter by size" sx={sectionSx}>
          <SectionTitle>Size</SectionTitle>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
            {sizes.map((s) => {
              const active = value.sizes.includes(s);
              return (
                <Chip
                  key={s}
                  label={s}
                  clickable
                  onClick={() => onChange({ ...value, sizes: toggleInList(value.sizes, s) })}
                  variant={active ? 'filled' : 'outlined'}
                  aria-pressed={active}
                  sx={{
                    borderRadius: 2,
                    minHeight: 36,
                    ...(active
                      ? { backgroundColor: palette.ink, color: '#fff', borderColor: palette.ink }
                      : { borderColor: palette.line, color: palette.ink, backgroundColor: palette.paper }),
                  }}
                />
              );
            })}
          </Box>
        </Box>
      )}

      <Box component="section" aria-label="Filter by rating" sx={sectionSx}>
        <SectionTitle>Rating</SectionTitle>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.35 }}>
          {[
            { label: 'Any rating', v: 0 },
            { label: '4.5 & up', v: 4.5 },
            { label: '4.0 & up', v: 4 },
          ].map((opt) => (
            <FormControlLabel
              key={opt.label}
              control={
                <Checkbox
                  size="small"
                  checked={value.minRating === opt.v}
                  onChange={() => onChange({ ...value, minRating: value.minRating === opt.v ? 0 : opt.v })}
                />
              }
              label={<Typography variant="body2">{opt.label}</Typography>}
              sx={{ display: 'flex', ml: 0, mr: 0 }}
            />
          ))}
        </Box>
      </Box>

      <Box component="section" aria-label="Availability and offers" sx={{ ...sectionSx, borderBottom: 'none' }}>
        <SectionTitle>Availability & offers</SectionTitle>
        <FormControlLabel
          control={
            <Checkbox
              size="small"
              checked={value.inStockOnly}
              onChange={(e) => onChange({ ...value, inStockOnly: e.target.checked })}
            />
          }
          label={<Typography variant="body2">In stock only</Typography>}
          sx={{ display: 'flex', ml: 0, mr: 0 }}
        />
        <FormControlLabel
          control={
            <Checkbox
              size="small"
              checked={value.onSaleOnly}
              onChange={(e) => onChange({ ...value, onSaleOnly: e.target.checked })}
            />
          }
          label={<Typography variant="body2">On sale</Typography>}
          sx={{ display: 'flex', ml: 0, mr: 0 }}
        />
      </Box>
    </Box>
  );
};

export default FilterPanel;
