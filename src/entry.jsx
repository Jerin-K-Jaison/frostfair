import { createRoot } from 'react-dom/client';
import ElectricLogo from './ElectricLogo';
createRoot(document.getElementById('electric')).render(
  <ElectricLogo src="logo-ring.svg" color="#ecc7ff" glowColor="#ad6dff" scale={0.7} strands={4} bend={0.6} crackle={1.5} arcs={1} speed={2.5} interactive />
);
