'use client';

import { MotionConfig } from 'motion/react';
import { LanguageProvider } from './i18n';
import { Shell } from './shell';

export function Providers({ children }) {
  return (
    <LanguageProvider>
      <MotionConfig reducedMotion="user">
        <Shell>{children}</Shell>
      </MotionConfig>
    </LanguageProvider>
  );
}
