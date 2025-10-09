import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { ConvexProvider, ConvexReactClient } from 'convex/react';
import { BrowserRouter, Route, Routes } from 'react-router';
import App from './app.tsx';

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL);

// biome-ignore lint/style/noNonNullAssertion: React create root exception
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConvexProvider client={convex}>
      <BrowserRouter>
        <Routes>
          <Route path="/*" element={<App />} />
        </Routes>
      </BrowserRouter>
    </ConvexProvider>
  </StrictMode>
);
