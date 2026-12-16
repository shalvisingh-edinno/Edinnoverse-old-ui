import type { PlacedBlock } from '../../shared/block-programming/types';

export const TIMING_BLOCKS = [
  { type: 'DELAY_200', label: 'Wait 200 ms', sub: 'delay(200)', color: '#38bdf8', icon: '⏱' },
  { type: 'DELAY_500', label: 'Wait 500 ms', sub: 'delay(500)', color: '#38bdf8', icon: '⏱' },
  { type: 'DELAY_1000', label: 'Wait 1 s', sub: 'delay(1000)', color: '#38bdf8', icon: '⏱' },
] as const;

export function emitDelay(type: string, pad: string): string | null {
  if (!type.startsWith('DELAY_')) return null;
  const ms = parseInt(type.split('_')[1], 10);
  return `${pad}delay(${ms});`;
}

export function validateSequence(
  setupBlocks: PlacedBlock[],
  loopBlocks: PlacedBlock[],
  correctSetup: string[],
  correctLoop: string[],
  variableBlocks?: PlacedBlock[],
  correctVariables?: string[],
) {
  const setupTypes = setupBlocks.map((b) => b.type).sort();
  const loopTypes = loopBlocks.map((b) => b.type);
  const setupOk = correctSetup.every((t) => setupTypes.includes(t));
  const loopOk = loopTypes.join(',') === correctLoop.join(',');

  if (!correctVariables?.length) {
    return { setupOk, loopOk, perfect: setupOk && loopOk };
  }

  const variableTypes = (variableBlocks ?? []).map((b) => b.type);
  const variablesOk = variableTypes.join(',') === correctVariables.join(',');
  return {
    setupOk,
    loopOk,
    variablesOk,
    perfect: setupOk && loopOk && variablesOk,
  };
}
