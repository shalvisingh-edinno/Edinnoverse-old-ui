'use client';

import { SoilMoisturePreview } from '../../../../shared/block-programming/SoilMoisturePreview';
import type { BlockPreviewProps } from '../../../../shared/block-programming/types';

export function SoilDrynessPreview(props: BlockPreviewProps) {
  return <SoilMoisturePreview {...props} ledPin="D7" showOled showBuzzer={false} />;
}
