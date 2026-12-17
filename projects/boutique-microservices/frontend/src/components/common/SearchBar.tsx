import React from 'react';
import { TextField, InputAdornment, IconButton } from '@mui/material';
import { Search as SearchIcon, Close as CloseIcon } from '@mui/icons-material';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  inputRef?: React.Ref<HTMLInputElement>;
}

const SearchBar: React.FC<SearchBarProps> = ({ value, onChange, placeholder = 'Search products', autoFocus, inputRef }) => (
  <TextField
    fullWidth
    size="small"
    inputRef={inputRef}
    autoFocus={autoFocus}
    value={value}
    onChange={(e) => onChange(e.target.value)}
    placeholder={placeholder}
    aria-label="Search products"
    InputProps={{
      startAdornment: (
        <InputAdornment position="start">
          <SearchIcon sx={{ fontSize: '1.15rem', color: 'text.secondary' }} />
        </InputAdornment>
      ),
      endAdornment: value ? (
        <InputAdornment position="end">
          <IconButton size="small" aria-label="Clear search" onClick={() => onChange('')}>
            <CloseIcon sx={{ fontSize: '1rem' }} />
          </IconButton>
        </InputAdornment>
      ) : undefined,
    }}
  />
);

export default SearchBar;
