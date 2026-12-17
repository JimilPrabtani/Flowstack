import React from 'react';
import { Alert, Box, Typography } from '@mui/material';

interface ErrorSummaryProps {
  errors: Record<string, string>;
  labels: Record<string, string>;
}

/**
 * Focusable summary of field errors. Rendered above the form on a failed
 * submit; the parent moves focus here and each line links to its field.
 * Inline field errors stay in place underneath.
 */
const ErrorSummary = React.forwardRef<HTMLDivElement, ErrorSummaryProps>(({ errors, labels }, ref) => {
  const entries = Object.entries(errors);
  if (entries.length === 0) return null;

  return (
    <Alert
      ref={ref}
      tabIndex={-1}
      severity="error"
      sx={{ mb: 3, outline: 'none', '&:focus-visible': { outline: '2px solid #161613', outlineOffset: 2 } }}
      aria-labelledby="error-summary-title"
    >
      <Typography id="error-summary-title" variant="subtitle1" gutterBottom sx={{ mb: 0.75 }}>
        There is a problem
      </Typography>
      <Box component="ul" sx={{ m: 0, pl: 2.5, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        {entries.map(([field, message]) => (
          <Box component="li" key={field}>
            <Box
              component="a"
              href={`#${field}`}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(field)?.focus();
                document.getElementById(field)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              sx={{ color: 'inherit', fontWeight: 500 }}
            >
              {labels[field] ?? field}: {message}
            </Box>
          </Box>
        ))}
      </Box>
    </Alert>
  );
});

ErrorSummary.displayName = 'ErrorSummary';

export default ErrorSummary;
