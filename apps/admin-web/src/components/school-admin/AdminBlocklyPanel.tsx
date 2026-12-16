'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';

const BlockyCodeApp = dynamic(
  () => import('../../../../school-web/src/features/blockycode/BlockyCodeApp.jsx'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center bg-white text-sm font-semibold text-[#6B8299]">
        Opening Blockly…
      </div>
    ),
  },
);

type AdminBlocklyPanelProps = {
  grade: number;
  onBack: () => void;
};

/** Student Blockly workspace, shown over the courses page in this same tab. */
export function AdminBlocklyPanel({ onBack }: AdminBlocklyPanelProps) {
  useEffect(() => {
    return () => {
      document.body.classList.remove('dark');
      document.documentElement.style.colorScheme = '';
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[80] bg-white">
      <BlockyCodeApp onBack={onBack} />
    </div>
  );
}
