'use client';

import { createContext, useContext, type ReactNode } from 'react';

interface DiyJourneyContextValue {
  /** When true, assembly labs skip their built-in modal and the shell shows the achievement overlay */
  externalCelebrations: boolean;
}

const DiyJourneyContext = createContext<DiyJourneyContextValue>({
  externalCelebrations: false,
});

export function DiyJourneyProvider({
  children,
  externalCelebrations = true,
}: {
  children: ReactNode;
  externalCelebrations?: boolean;
}) {
  return (
    <DiyJourneyContext.Provider value={{ externalCelebrations }}>
      {children}
    </DiyJourneyContext.Provider>
  );
}

export function useDiyJourney() {
  return useContext(DiyJourneyContext);
}
