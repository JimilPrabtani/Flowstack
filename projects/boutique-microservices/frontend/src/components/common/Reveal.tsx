import React, { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';

interface RevealProps {
  children: React.ReactNode;
  /** stagger in ms */
  delay?: number;
  sx?: React.ComponentProps<typeof Box>['sx'];
}

/** Fades/rises content in once when it enters the viewport. */
const Reveal: React.FC<RevealProps> = ({ children, delay = 0, sx }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Box
      ref={ref}
      className={`reveal${visible ? ' is-visible' : ''}`}
      sx={{ transitionDelay: `${delay}ms`, ...sx }}
    >
      {children}
    </Box>
  );
};

export default Reveal;
