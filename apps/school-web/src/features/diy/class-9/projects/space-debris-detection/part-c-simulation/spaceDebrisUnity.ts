import { localUnityBuildUrl, type UnityPlayerConfig } from '@/features/diy/shared/unity/unityBuild';

/** Must match SDHost.SimId in the Unity project. */
export const SPACE_DEBRIS_GAME_ID = 'class9-space-debris-detection';

export const spaceDebrisUnity: UnityPlayerConfig = {
  gameId: SPACE_DEBRIS_GAME_ID,
  title: 'Space Debris Detection System',
  src:
    process.env.NEXT_PUBLIC_SPACE_DEBRIS_UNITY_URL ||
    localUnityBuildUrl(SPACE_DEBRIS_GAME_ID),
  loadingLabel: 'Opening the space debris simulation…',
};
