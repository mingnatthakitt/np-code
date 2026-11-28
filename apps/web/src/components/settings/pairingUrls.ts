import { buildHostedPairingUrl, configuredHostedAppUrl } from "../../hostedPairing";
import { setPairingTokenOnUrl } from "@t3tools/shared/remote";

export function resolveDesktopPairingUrl(endpointUrl: string, credential: string): string {
  const url = new URL(endpointUrl);
  url.pathname = "/pair";
  return setPairingTokenOnUrl(url, credential).toString();
}

export function resolveHostedPairingUrl(endpointUrl: string, credential: string): string | null {
  const url = new URL(endpointUrl);
  // `.invalid` is the placeholder of a build with no hosted app: a link there opens nothing.
  if (
    url.protocol !== "https:" ||
    new URL(configuredHostedAppUrl()).hostname.endsWith(".invalid")
  ) {
    return null;
  }

  return buildHostedPairingUrl({
    host: endpointUrl,
    token: credential,
  });
}
