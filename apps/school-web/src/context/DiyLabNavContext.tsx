'use client';

import { createContext, useContext, type ReactNode } from 'react';

interface DiyLabNavContextValue {
  onBack?: () => void;
}

const DiyLabNavContext = createContext<DiyLabNavContextValue>({});

export function DiyLabNavProvider({
  onBack,
  children,
}: {
  onBack: () => void;
  children: ReactNode;
}) {
  return (
    <DiyLabNavContext.Provider value={{ onBack }}>{children}</DiyLabNavContext.Provider>
  );
}

export function useDiyLabNav() {
  return useContext(DiyLabNavContext);
}
