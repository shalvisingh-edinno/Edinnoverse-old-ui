import { localUnityBuildUrl, type UnityPlayerConfig } from '@/features/diy/shared/unity/unityBuild';

/** Must match CWHost.SimId in the Unity project. */
export const SMART_WIPER_GAME_ID = 'class10-smart-car-wiper';

export const smartWiperUnity: UnityPlayerConfig = {
  gameId: SMART_WIPER_GAME_ID,
  title: 'Smart Car Wiper System',
  src:
    process.env.NEXT_PUBLIC_SMART_WIPER_UNITY_URL ||
    localUnityBuildUrl(SMART_WIPER_GAME_ID),
  loadingLabel: 'Opening the wiper simulation…',
};
