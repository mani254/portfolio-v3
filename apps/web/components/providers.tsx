'use client';

import * as React from 'react';
import { SdkProvider } from '@org/internal-sdk';
import { Toaster as UiToaster } from '@org/ui';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SdkProvider>
      {children}
      <UiToaster position="top-right" />
    </SdkProvider>
  );
}
