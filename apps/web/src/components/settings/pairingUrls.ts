import { DEFAULT_HOSTED_APP_URL } from "@np-code/shared/connectAuth";

import { buildHostedPairingUrl, configuredHostedAppUrl } from "../../hostedPairing";
import { setPairingTokenOnUrl } from "@np-code/shared/remote";

export function resolveDesktopPairingUrl(endpointUrl: string, credential: string): string {
  const url = new URL(endpointUrl);
  url.pathname = "/pair";
  return setPairingTokenOnUrl(url, credential).toString();
}

export function resolveHostedPairingUrl(endpointUrl: string, credential: string): string | null {
  const url = new URL(endpointUrl);
  // The default hosted app address is a placeholder that never resolves.
  if (url.protocol !== "https:" || configuredHostedAppUrl() === DEFAULT_HOSTED_APP_URL) {
    return null;
  }

  return buildHostedPairingUrl({
    host: endpointUrl,
    token: credential,
  });
}
