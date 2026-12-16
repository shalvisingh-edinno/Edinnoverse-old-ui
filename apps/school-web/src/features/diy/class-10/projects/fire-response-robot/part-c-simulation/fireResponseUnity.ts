import { localUnityBuildUrl, type UnityPlayerConfig } from '@/features/diy/shared/unity/unityBuild';

/** Must match FRHost.SimId in the Unity project. */
export const FIRE_RESPONSE_GAME_ID = 'class10-fire-response-robot';

export const fireResponseUnity: UnityPlayerConfig = {
  gameId: FIRE_RESPONSE_GAME_ID,
  title: 'Autonomous Fire Response Robot',
  src:
    process.env.NEXT_PUBLIC_FIRE_RESPONSE_UNITY_URL ||
    localUnityBuildUrl(FIRE_RESPONSE_GAME_ID),
  loadingLabel: 'Opening the rescue simulation…',
};
