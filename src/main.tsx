import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/ibm-plex-sans-arabic/700.css';
import './design/base.css';
import { LearnerApp } from './app/App';
import { PresentationShell } from './presentation/PresentationShell';
import { useApplySettings } from './app/useApplySettings';
import { isEmbedded, startStorageSync } from './state/sync';

startStorageSync();

const WIDE = '(min-width: 900px)';

/**
 * On a laptop the product is shown inside a device frame with presentation controls beside it.
 * On a phone or tablet — or inside that frame — the learner app is the whole page.
 */
function Root() {
  useApplySettings();
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return wide && !isEmbedded() ? <PresentationShell /> : <LearnerApp />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
