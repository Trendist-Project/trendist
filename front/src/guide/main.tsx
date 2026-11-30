import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { GuidePage } from './GuidePage';
import '../styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GuidePage />
  </StrictMode>,
);
