// The production icon, as GitHub shows the np-code app, whatever this build's channel.
import appIconUrl from "../../../../assets/prod/np-black-web-apple-touch-180.png";

export function NpAppIcon(props: { readonly className?: string }) {
  return <img src={appIconUrl} alt="" className={props.className} />;
}
