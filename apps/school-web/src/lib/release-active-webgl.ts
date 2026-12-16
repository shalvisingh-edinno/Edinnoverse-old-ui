/** Drop live WebGL contexts so a DIY canvas can unmount without deleting every GPU resource one by one. */
export function releaseActiveWebGL(): void {
  if (typeof document === 'undefined') return;

  for (const canvas of document.querySelectorAll('canvas')) {
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
