/** Local Web export. Files live in `public/unity-builds/<gameId>/` and stay out of git. */
export function localUnityBuildUrl(gameId: string): string {
  return `/unity-builds/${gameId}/index.html`;
}

/**
 * One Unity lab. `src` must read its `NEXT_PUBLIC_*` env var as a static property
 * so Next can inline it: `process.env.NEXT_PUBLIC_EXAMPLE_UNITY_URL || localUnityBuildUrl(gameId)`.
 */
export type UnityPlayerConfig = {
  /** Must match the sim id the Unity build sends with `missionComplete`. */
  gameId: string;
  title: string;
  src: string;
  loadingLabel?: string;
};
