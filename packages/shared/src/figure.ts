import { type HtmlRenderTheme, injectHtmlRenderBootstrap } from "./htmlRender.ts";

/** A reply's fenced block in this language is an HTML fragment the app draws inline. */
export const FIGURE_FENCE_LANGUAGE = "figure";

// The class names here are the ones the model is told to use in `figureGuide.ts` on the server.
const FIGURE_CSS = `
html{padding:2px 0;--surface:color-mix(in srgb,var(--foreground) 9%,var(--background));--fill:color-mix(in srgb,var(--foreground) 15%,var(--background));--line:color-mix(in srgb,var(--foreground) 18%,var(--background))}
*{box-sizing:border-box}h1,h2,h3,h4,p{margin:0;font-size:inherit}
.card{display:grid;gap:12px;padding:16px;background:var(--surface);border:1px solid var(--line);border-radius:16px}
.title{font-size:13px;color:var(--muted-foreground)}
.heading{font-size:14px;font-weight:600}
.caption{font-size:12.5px;color:var(--muted-foreground)}
.divider{width:100%;margin:4px 0;border:0;border-top:1px solid var(--line)}
.blue{--tone:var(--info)}.orange{--tone:var(--warning)}.green{--tone:var(--success)}.red{--tone:var(--destructive)}
.node{display:grid;place-content:center;gap:2px;min-width:0;padding:14px 12px;text-align:center;font-weight:600;background:var(--fill);border:1px solid transparent;border-radius:var(--radius);overflow-wrap:anywhere}
.node small{font-size:12.5px;font-weight:400;color:var(--muted-foreground)}
.node.outline{background:transparent;border-color:var(--line)}
.node:is(.blue,.orange,.green,.red){background:color-mix(in srgb,var(--tone) 16%,var(--surface));border-color:color-mix(in srgb,var(--tone) 75%,transparent)}
.stack{display:grid;gap:8px}
.row{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px;align-items:stretch}
.flow{display:flex;align-items:center;gap:6px}.flow>.node{flex:1}
.arrow,.down{flex:none;text-align:center;color:var(--muted-foreground)}
.arrow::before{content:"\\2192"}.down::before{content:"\\2193"}
.chip{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:4px;min-width:0;padding:10px 4px;text-align:center;background:var(--fill);border-radius:8px;overflow-wrap:anywhere}
.chip:is(.blue,.orange,.green,.red){background:color-mix(in srgb,var(--tone) 14%,var(--surface))}
.chip:is(.green,.red)::before{display:grid;place-items:center;width:15px;height:15px;font-size:9px;color:var(--tone);border:1.5px solid var(--tone);border-radius:50%}
.chip.green::before{content:"\\2713"}.chip.red::before{content:"\\2715"}
.chip.skip{background:transparent;border:1px dashed var(--line);color:var(--muted-foreground)}
.legend{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:12.5px;color:var(--muted-foreground)}
.legend span::before{content:"";display:inline-block;width:9px;height:9px;margin-inline-end:7px;border-radius:50%;background:var(--tone,var(--muted-foreground))}
.bar{display:grid;grid-template-columns:minmax(70px,max-content) 1fr max-content;gap:10px;align-items:center;font-size:12.5px}
.bar i{height:10px;border-radius:5px;background:linear-gradient(90deg,var(--tone,var(--info)) var(--value),var(--fill) var(--value))}
.bar b{text-align:end;font-variant-numeric:tabular-nums}
.controls{display:flex;flex-wrap:wrap;gap:6px}
button,select{font:inherit;font-size:12.5px;padding:5px 12px;color:var(--foreground);background:var(--fill);border:1px solid var(--line);border-radius:999px;cursor:pointer}
button[aria-pressed="true"]{color:var(--background);background:var(--foreground)}
input[type="range"]{width:100%;accent-color:var(--info)}
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{padding:7px 8px;text-align:start;border-bottom:1px solid var(--line)}
svg{display:block;width:100%;height:auto;fill:var(--foreground);font-size:19px;font-weight:600;text-anchor:middle;dominant-baseline:central}
svg .sub{fill:var(--muted-foreground);font-size:16px;font-weight:400}
svg .box{fill:var(--fill);stroke:color-mix(in srgb,var(--foreground) 40%,var(--background));stroke-width:2}
svg .box.outline{fill:none;stroke:var(--line)}
svg .box:is(.blue,.orange,.green,.red){fill:color-mix(in srgb,var(--tone) 18%,var(--surface));stroke:var(--tone)}
svg :is(.wire,.link){fill:none;stroke:var(--tone,color-mix(in srgb,var(--foreground) 45%,var(--background)));stroke-width:2.5}
svg .link{marker-end:url(#figure-arrow)}
svg .link.blue{marker-end:url(#figure-arrow-blue)}svg .link.orange{marker-end:url(#figure-arrow-orange)}
svg .link.green{marker-end:url(#figure-arrow-green)}svg .link.red{marker-end:url(#figure-arrow-red)}
svg.figure-defs{position:absolute;width:0;height:0}
.figure-defs path{fill:none;stroke:var(--tone,color-mix(in srgb,var(--foreground) 45%,var(--background)));stroke-width:2.5}
`;

const ARROW_MARKERS = ["", "blue", "orange", "green", "red"]
  .map(
    (tone) =>
      `<marker id="figure-arrow${tone && `-${tone}`}" class="${tone}" viewBox="0 0 12 14" refX="10" refY="7" markerWidth="12" markerHeight="14" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M2 2 10 7 2 12"/></marker>`,
  )
  .join("");

// Replies can carry text a model copied from elsewhere, so a figure loads nothing from the network.
const FIGURE_CONTENT_SECURITY_POLICY =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; form-action 'none'; base-uri 'none'";

// A model cannot measure text, so a label wider than the box around it shrinks to fit.
const FIT_LABELS_SCRIPT = `<script>addEventListener("DOMContentLoaded",function(){document.fonts.ready.then(function(){document.querySelectorAll("svg").forEach(function(svg){var boxes=Array.from(svg.querySelectorAll("rect"),function(r){return r.getBBox();});svg.querySelectorAll("text").forEach(function(text){var t=text.getBBox(),x=t.x+t.width/2,y=t.y+t.height/2,room=Infinity;boxes.forEach(function(b){if(x>b.x&&x<b.x+b.width&&y>b.y&&y<b.y+b.height)room=Math.min(room,b.width-12);});if(room>0&&t.width>room)text.style.fontSize=parseFloat(getComputedStyle(text).fontSize)*room/t.width+"px";});});});});</script>`;

/** The full page for one figure fragment, themed and height-reporting like an `html_render` page. */
export function buildFigureDocument(fragment: string, theme?: HtmlRenderTheme): string {
  return injectHtmlRenderBootstrap(
    `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="${FIGURE_CONTENT_SECURITY_POLICY}"><style>${FIGURE_CSS}</style></head><body><svg class="figure-defs" aria-hidden="true"><defs>${ARROW_MARKERS}</defs></svg>${fragment}${FIT_LABELS_SCRIPT}</body></html>`,
    theme,
  );
}
