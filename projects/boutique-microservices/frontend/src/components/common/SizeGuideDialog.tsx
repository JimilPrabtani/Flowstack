import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Typography,
  IconButton,
  Box,
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';

interface SizeGuideDialogProps {
  open: boolean;
  onClose: () => void;
}

const rows = [
  { size: 'XS', eu: '34', bust: '82 cm', waist: '64 cm', hip: '90 cm' },
  { size: 'S', eu: '36', bust: '86 cm', waist: '68 cm', hip: '94 cm' },
  { size: 'M', eu: '38', bust: '92 cm', waist: '74 cm', hip: '100 cm' },
  { size: 'L', eu: '40', bust: '98 cm', waist: '80 cm', hip: '106 cm' },
  { size: 'XL', eu: '42', bust: '104 cm', waist: '86 cm', hip: '112 cm' },
  { size: 'XXL', eu: '44', bust: '110 cm', waist: '92 cm', hip: '118 cm' },
];

const SizeGuideDialog: React.FC<SizeGuideDialogProps> = ({ open, onClose }) => (
  <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth aria-labelledby="size-guide-title">
    <DialogTitle id="size-guide-title" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pr: 1 }}>
      Size guide
      <IconButton onClick={onClose} aria-label="Close size guide" size="small">
        <CloseIcon />
      </IconButton>
    </DialogTitle>
    <DialogContent>
      <Box sx={{ mb: 2 }}>
        <Typography variant="body2" color="text.secondary">
          Between sizes? Size down in tailoring and knitwear, up in shirts. Garments are cut relaxed, when in
          doubt, take your usual size.
        </Typography>
      </Box>
      <Table size="small" aria-label="Clothing size chart">
        <TableHead>
          <TableRow>
            <TableCell>Size</TableCell>
            <TableCell>EU</TableCell>
            <TableCell>Bust</TableCell>
            <TableCell>Waist</TableCell>
            <TableCell>Hip</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.size} hover>
              <TableCell sx={{ fontWeight: 600 }}>{r.size}</TableCell>
              <TableCell>{r.eu}</TableCell>
              <TableCell>{r.bust}</TableCell>
              <TableCell>{r.waist}</TableCell>
              <TableCell>{r.hip}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
        Shoes: EU 36 = 23 cm foot length, adding roughly 0.7 cm per size up to EU 45.
      </Typography>
    </DialogContent>
    <DialogActions sx={{ px: 3, pb: 2.5 }}>
      <Button variant="contained" onClick={onClose} fullWidth>
        Got it
      </Button>
    </DialogActions>
  </Dialog>
);

export default SizeGuideDialog;
