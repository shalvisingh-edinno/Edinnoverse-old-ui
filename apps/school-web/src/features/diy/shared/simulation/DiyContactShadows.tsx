'use client';

import type { ComponentProps } from 'react';
import { ContactShadows } from '@react-three/drei';
import { getDiyContactShadowResolution } from './devicePerformanceTier';
import { useDiyLoadingCoverVisible } from './shaderWarmupStore';

export type DiyContactShadowsProps = ComponentProps<typeof ContactShadows>;

/** Frames of live updating after the scene is revealed, then it bakes. */
const SETTLE_FRAMES = 40;

/**
 * ContactShadows renders the scene from below into an offscreen buffer and then
 * blurs it — every frame, by default. That is a second full scene pass on top
 * of the main one, for ground contact shading under scenery that does not move.
 *
 * So we bake it instead of re-rendering it forever. While the loading cover is
 * up the scene is still filling, so it keeps updating; once the scene is
 * revealed the component remounts and renders a short burst before freezing on
 * the finished scene.
 *
 * Baking used to be limited to the lowest device tier. That made the saving
 * depend on tier detection, which falls back to `high` whenever it cannot
 * identify the GPU — so the weakest unrecognised machines paid the full
 * per-frame cost, which is the opposite of what was intended. The project's own
 * note on the low-tier path was that it "looks the same", so it now applies
 * everywhere; only the buffer resolution still scales with the device.
 *
 * Pass `frames` explicitly to override, e.g. for a scene where something moves
 * across the shadow plane and the contact shadow has to follow it.
 */
export function DiyContactShadows({ resolution, frames, ...props }: DiyContactShadowsProps) {
  const covered = useDiyLoadingCoverVisible();

  return (
    <ContactShadows
      {...props}
      // Remount when the cover drops so the bake captures the finished scene
      // rather than whatever had loaded when this first mounted.
      key={covered ? 'filling' : 'settled'}
      resolution={resolution ?? getDiyContactShadowResolution()}
      frames={frames ?? (covered ? Infinity : SETTLE_FRAMES)}
    />
  );
}
