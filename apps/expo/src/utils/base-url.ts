import Constants from "expo-constants";

/**
 * Extend this function when going to production by
 * setting the baseUrl to your production API URL.
 */
export const getBaseUrl = () => {
  const explicitApiUrl = process.env.EXPO_PUBLIC_API_URL;
  if (explicitApiUrl) {
    return explicitApiUrl;
  }

  const webHostname = (globalThis as { location?: { hostname?: string } })
    .location?.hostname;
  if (webHostname) {
    const hostname = webHostname || "localhost";
    return `http://${hostname}:8000`;
  }

  /**
   * Gets the IP address of your host-machine. If it cannot automatically find it,
   * you'll have to manually set it. NOTE: Port 3000 should work for most but confirm
   * you don't have anything else running on it, or you'd have to change it.
   *
   * **NOTE**: This is only for development. In production, you'll want to set the
   * baseUrl to your production API URL.
   */
  const constantsWithExpoGo = Constants as typeof Constants & {
    expoGoConfig?: { debuggerHost?: string };
    manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } };
    manifest?: { debuggerHost?: string };
  };

  const debuggerHost =
    Constants.expoConfig?.hostUri ??
    constantsWithExpoGo.expoGoConfig?.debuggerHost ??
    constantsWithExpoGo.manifest2?.extra?.expoGo?.debuggerHost ??
    constantsWithExpoGo.manifest?.debuggerHost;
  const localhost = debuggerHost?.split(":")[0];

  if (localhost) {
    return `http://${localhost}:8000`;
  }

  throw new Error(
    "Unable to determine API host for Expo Go. Set EXPO_PUBLIC_API_URL to your computer LAN URL (e.g. http://192.168.x.x:8000).",
  );
};
