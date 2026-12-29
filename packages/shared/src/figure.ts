import { EXPLORER_SCRIPT } from "./explorer.ts";
import { type HtmlRenderTheme, injectHtmlRenderBootstrap } from "./htmlRender.ts";

/** A reply's fenced block in this language is an HTML fragment the app draws inline. */
export const FIGURE_FENCE_LANGUAGE = "figure";

const REPLY_MESSAGE_TYPE = "t3-figure-reply";
const REPLY_MAX_LENGTH = 2000;
const PHOTO_LOOKUP_URL = "https://en.wikipedia.org/api/rest_v1/page/summary/";

// The class names here are the ones the model is told to use in `figureGuide.ts` on the server.
// The 1px side gutter keeps the card's border off the frame's edge, where the app can clip it.
const FIGURE_CSS = `
html{padding:2px 1px;--surface:color-mix(in srgb,var(--foreground) 4%,var(--background));--fill:color-mix(in srgb,var(--foreground) 9%,var(--background));--line:color-mix(in srgb,var(--foreground) 22%,var(--background));--ink:color-mix(in srgb,var(--foreground) 50%,var(--background))}
*{box-sizing:border-box}h1,h2,h3,h4,p{margin:0;font-size:inherit}
.card{display:grid;gap:12px;padding:16px;background:var(--surface);border:1px solid var(--line);border-radius:12px}
.title{font:500 11px/1.4 var(--font-mono,monospace);letter-spacing:.04em;color:var(--muted-foreground)}
.title::before{content:"";display:inline-block;width:14px;height:2px;margin-inline-end:8px;vertical-align:middle;background:var(--primary)}
.heading{font-size:14px;font-weight:600}
.caption{font-size:12.5px;color:var(--muted-foreground)}
.divider{width:100%;margin:4px 0;border:0;border-top:1px solid var(--line)}.divider:last-child{display:none}
.blue{--tone:var(--info)}.orange{--tone:var(--warning)}.green{--tone:var(--success)}.red{--tone:var(--destructive)}
.node{display:grid;place-content:center;gap:2px;min-width:0;padding:12px;text-align:center;font-weight:600;background:var(--fill);border:1px solid var(--line);border-radius:8px;overflow-wrap:anywhere}
.node small{font-size:12.5px;font-weight:400;color:var(--muted-foreground)}
.node.outline{background:transparent}
.node:is(.blue,.orange,.green,.red){background:color-mix(in srgb,var(--tone) 9%,var(--surface));border-color:var(--tone)}
.stack{display:grid;gap:8px}
.row{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px;align-items:stretch}
.flow{display:flex;align-items:center;gap:6px}.flow>.node{flex:1}
.arrow,.down{flex:none;text-align:center;color:var(--muted-foreground)}
.arrow::before{content:"\\2192"}.down::before{content:"\\2193"}
.chip{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:4px;min-width:0;padding:10px 4px;text-align:center;background:var(--fill);border:1px solid var(--line);border-radius:8px;overflow-wrap:anywhere}
.chip:is(.blue,.orange,.green,.red){background:color-mix(in srgb,var(--tone) 9%,var(--surface));border-color:var(--tone)}
.chip:is(.green,.red)::before{display:grid;place-items:center;width:14px;height:14px;font-size:9px;font-weight:700;color:var(--background);background:var(--tone);border-radius:4px}
.chip.green::before{content:"\\2713"}.chip.red::before{content:"\\2715"}
.chip.skip{background:transparent;border:1px dashed var(--line);color:var(--muted-foreground)}
.legend{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:12.5px;color:var(--muted-foreground)}
.legend span::before{content:"";display:inline-block;width:8px;height:8px;margin-inline-end:7px;border-radius:3px;background:var(--tone,var(--muted-foreground))}
.bar{display:grid;grid-template-columns:minmax(70px,max-content) 1fr max-content;gap:10px;align-items:center;font-size:12.5px}
.bar i{height:8px;border-radius:4px;background:linear-gradient(90deg,var(--tone,var(--info)) var(--value),var(--fill) var(--value))}
.bar b{min-width:6ch;font:600 12px var(--font-mono,monospace);text-align:end;font-variant-numeric:tabular-nums}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}
.stat{display:grid;gap:2px;align-content:start;min-width:0;padding:10px 12px;background:var(--fill);border:1px solid var(--line);border-radius:8px;overflow-wrap:anywhere}
.stat small{font-size:12.5px;color:var(--muted-foreground)}
.stat b{font-size:24px;font-weight:650;line-height:1.25}
.stat b:is(.blue,.orange,.green,.red){color:color-mix(in srgb,var(--tone) 80%,var(--foreground))}
.stat span{font-size:12px;color:color-mix(in srgb,var(--tone,var(--muted-foreground)) 80%,var(--foreground))}
.panels{display:flex;flex-wrap:wrap;gap:8px}
.panel{flex:1 1 calc(50% - 4px);display:grid;gap:10px;align-content:start;min-width:0;padding:12px;border:1px solid var(--line);border-radius:8px}
.panel:has(>:is(svg,table)){flex-basis:100%}
.controls{display:flex;flex-wrap:wrap;gap:6px}
button,select{font:inherit;font-size:12.5px;padding:5px 12px;color:var(--foreground);background:transparent;border:1px solid var(--line);border-radius:8px;cursor:pointer}
select{background:var(--surface)}
button[aria-pressed="true"]{color:var(--primary-foreground);background:var(--primary);border-color:var(--primary)}
input[type="range"]{width:100%;height:28px;margin:0;appearance:none;background:transparent;cursor:pointer}
input[type="range"]::-webkit-slider-runnable-track{height:8px;background:var(--fill);border:1px solid var(--line);border-radius:4px}
input[type="range"]::-webkit-slider-thumb{width:18px;height:18px;margin-top:-6px;appearance:none;background:var(--primary);border:0;border-radius:50%}
input[type="range"]::-moz-range-track{height:6px;background:var(--fill);border:1px solid var(--line);border-radius:4px}
input[type="range"]::-moz-range-thumb{width:18px;height:18px;background:var(--primary);border:0;border-radius:50%}
.field{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0 12px;font-size:12.5px;color:var(--muted-foreground)}
.field output{font-weight:600;color:var(--foreground);font-variant-numeric:tabular-nums}
.field output:is(.blue,.orange,.green,.red){color:color-mix(in srgb,var(--tone) 80%,var(--foreground))}
.field .heading{font-size:16px;color:var(--foreground)}.field:has(>.heading) output{font-size:16px}
.field>input[type="range"]{flex-basis:100%}
.ticks{display:flex;justify-content:space-between;width:100%;font-size:11px;color:var(--muted-foreground);font-variant-numeric:tabular-nums}
a{color:var(--info)}
.tags{display:flex;flex-wrap:wrap;gap:6px}.tags>*{padding:1px 7px;font:11px/1.6 var(--font-mono,monospace);border:1px solid var(--line);border-radius:5px}
.timeline{display:grid;gap:14px;padding-inline-start:18px;border-inline-start:1px solid var(--line)}
.timeline>*{position:relative;display:grid;gap:3px;min-width:0}
.timeline>*::before{content:"";position:absolute;inset-inline-start:-23px;top:4px;width:9px;height:9px;border-radius:3px;background:var(--tone,var(--info))}
.timeline .caption{font:11.5px var(--font-mono,monospace)}
.list{display:grid}
.list>.item{padding:16px 0;border-top:1px solid var(--line)}.list>.item:first-child{padding-top:4px;border-top:0}
.item,.timeline>.item{display:flex;align-items:flex-start;gap:16px}
.item>div{display:grid;flex:1;gap:5px;min-width:0;overflow-wrap:anywhere}
.item>.photo{flex:none}.photo{display:block}
img[data-wiki]{display:block;width:120px;aspect-ratio:1;object-fit:cover;color:transparent;background:var(--fill);border:1px solid var(--line);border-radius:8px}
.note{font-size:13px;color:color-mix(in srgb,var(--tone,var(--muted-foreground)) 80%,var(--foreground))}
.tags a{color:var(--muted-foreground);text-decoration:none}
.credit{margin-top:8px;font:10.5px var(--font-mono,monospace);color:var(--muted-foreground);text-align:end}
[data-part],[data-set]{cursor:pointer}
math{font-family:"STIX Two Math","Cambria Math",math}
math[display="block"]{max-width:100%;padding:4px 0;overflow:auto hidden}
.detail{padding:7px 10px;font-size:13px;border:1px solid transparent;border-radius:8px}
.detail.on{background:var(--fill);border-color:var(--tone,var(--primary))}
.choices{display:grid;gap:6px}
.choices>:is(label,button){display:flex;gap:10px;align-items:center;width:100%;padding:11px 14px;font-size:14px;text-align:start;background:transparent;border:1px solid var(--line);border-radius:8px;cursor:pointer}
.choices>label:has(:checked){background:color-mix(in srgb,var(--primary) 9%,var(--surface));border-color:var(--primary)}
.choices input{flex:none;width:16px;height:16px;margin:0;accent-color:var(--primary)}
.choices span{display:grid;gap:2px;min-width:0}
.choices small{font-size:12.5px;font-weight:400;color:var(--muted-foreground)}
.choices>button[data-reply]::after{content:"\\2192";margin-inline-start:auto;color:var(--muted-foreground)}
button[data-reply=""]{width:100%;padding:11px;font-size:14px;font-weight:600;color:var(--primary-foreground);background:var(--primary);border-color:transparent}
.card:not(:has(.choices:not(.quiz) :checked)) button[data-reply=""]{opacity:.45;cursor:default}
.quiz:has(:checked)>:has([data-correct]){background:color-mix(in srgb,var(--success) 14%,var(--surface));border-color:var(--success)}
.quiz>:has(:checked:not([data-correct])){background:color-mix(in srgb,var(--destructive) 14%,var(--surface));border-color:var(--destructive)}
.quiz:has(:checked)>:has([data-correct])::after{content:"\\2713";margin-inline-start:auto;color:var(--success)}
.quiz>:has(:checked:not([data-correct]))::after{content:"\\2715";margin-inline-start:auto;color:var(--destructive)}
.why{font-size:13px}.quiz~.why{display:none}.quiz:has(:checked)~.why{display:block}
.steps{display:grid}.steps>*{grid-area:1/1;min-width:0}.steps>:not(.on){visibility:hidden}
.pager{display:flex;justify-content:space-between;align-items:center;gap:12px;font:12px var(--font-mono,monospace);color:var(--muted-foreground);font-variant-numeric:tabular-nums}
.pager button{min-width:52px;min-height:36px;font-size:15px}.pager button:disabled{opacity:.35;cursor:default}
details{padding:10px 14px;border:1px solid var(--line);border-radius:8px}summary{font-weight:600;cursor:pointer}details[open]>summary{margin-bottom:6px}
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{padding:7px 8px;text-align:start;border-bottom:1px solid var(--line)}
th{font:600 11px var(--font-mono,monospace);color:var(--muted-foreground);border-bottom-color:var(--ink)}
svg{display:block;width:100%;height:auto;fill:var(--foreground);font-size:19px;font-weight:600;text-anchor:middle;dominant-baseline:central}
svg text{dominant-baseline:central}
svg .sub{fill:var(--muted-foreground);font-size:16px;font-weight:400}
svg .box{rx:8px;ry:8px;fill:var(--fill);stroke:var(--ink);stroke-width:1.25}
svg .box.outline{fill:none;stroke:var(--line)}
svg .box:is(.blue,.orange,.green,.red){fill:color-mix(in srgb,var(--tone) 10%,var(--surface));stroke:var(--tone)}
svg :is(.wire,.link){fill:none;stroke:var(--tone,var(--ink));stroke-width:1.5}
svg .link{marker-end:url(#figure-arrow)}
svg .link.blue{marker-end:url(#figure-arrow-blue)}svg .link.orange{marker-end:url(#figure-arrow-orange)}
svg .link.green{marker-end:url(#figure-arrow-green)}svg .link.red{marker-end:url(#figure-arrow-red)}
svg.figure-defs{position:absolute;width:0;height:0}
.figure-defs path{fill:var(--tone,var(--ink));stroke:none}
svg text.start{text-anchor:start}svg text.end{text-anchor:end}svg text.big{font-size:24px}
svg text:is(.blue,.orange,.green,.red){fill:color-mix(in srgb,var(--tone) 80%,var(--foreground))}
svg .dashed{stroke-dasharray:6 6}
svg .shape{fill:var(--fill);stroke:var(--ink);stroke-width:2}svg .shape.outline{fill:none;stroke:var(--line)}
svg .shape:is(.blue,.orange,.green,.red){fill:color-mix(in srgb,var(--tone) 10%,var(--surface));stroke:var(--tone)}
svg :is(.shape,.box).on{stroke:var(--primary);stroke-width:3.5}
svg.scene{overflow:hidden;border-radius:10px}
svg :is(.grid,.axis,.leader){fill:none;stroke:var(--line);stroke-width:1}
svg :is(.axis,.leader){stroke:var(--muted-foreground)}
svg .series{fill:none;stroke:var(--tone,var(--info));stroke-width:2.25;stroke-miterlimit:2}
svg .series.dashed{stroke-dasharray:8 8}
svg :is(.grid,.axis).dashed{stroke-dasharray:5 6}svg :is(.grid,.axis):is(.blue,.orange,.green,.red){stroke:var(--tone)}
svg .area{fill:color-mix(in srgb,var(--tone,var(--info)) 10%,transparent);stroke:none}
svg .dot{fill:var(--surface);stroke:var(--tone,var(--info));stroke-width:2.5}
svg .part{fill:none;stroke:var(--tone,color-mix(in srgb,var(--foreground) 55%,var(--background)));stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round}
svg .part.on,svg .part.on :not(text){color:var(--tone,var(--info));stroke:var(--tone,var(--info))}
svg .part text{stroke:none;fill:var(--foreground)}
svg .leader.on{stroke:var(--tone,var(--info));stroke-width:2}
svg text.on{fill:var(--tone,var(--info))}
svg:is(.chart,.drawing){overflow:visible}
svg.drawing text{paint-order:stroke;stroke:var(--surface);stroke-width:7;stroke-linejoin:round}
svg.spark{height:28px;margin-top:4px;overflow:visible}
svg.spark .series{stroke-width:2;vector-effect:non-scaling-stroke}
@media (max-width:520px){
.panel{flex-basis:100%}.stat:last-child:nth-child(odd){grid-column:1/-1}
.item,.timeline>.item{gap:12px}img[data-wiki]{width:76px}
svg .box{stroke-width:2}svg :is(.wire,.link){stroke-width:2.5}svg .series{stroke-width:3}
svg:is(.chart,.drawing,.scene){font-size:26px}svg:is(.chart,.drawing,.scene) .sub{font-size:23px}svg text.big{font-size:32px}
.row:has(>:nth-child(4)){grid-auto-flow:row;grid-template-columns:repeat(3,minmax(0,1fr))}
.row:has(>:nth-child(4):last-child){grid-template-columns:repeat(2,minmax(0,1fr))}
.flow:has(>.node~.node~.node~.node){flex-direction:column;align-items:stretch}
.flow:has(>.node~.node~.node~.node)>.node{flex:none}
.flow:has(>.node~.node~.node~.node)>.arrow::before{content:"\\2193"}
}
`;

const ARROW_MARKERS = ["", "blue", "orange", "green", "red"]
  .map(
    (tone) =>
      `<marker id="figure-arrow${tone && `-${tone}`}" class="${tone}" viewBox="0 0 12 14" refX="10" refY="7" markerWidth="12" markerHeight="14" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 3 10 7 0 11Z"/></marker>`,
  )
  .join("");

// Replies can carry text a model copied from elsewhere, so a figure may only read Wikipedia page
// summaries and show Wikimedia images. Widening this lets figure code send data to other hosts.
const FIGURE_CONTENT_SECURITY_POLICY = `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: https://thumb.wikimedia.org https://upload.wikimedia.org; connect-src ${PHOTO_LOOKUP_URL}; font-src data:; form-action 'none'; base-uri 'none'`;

// A model cannot know image addresses, so it names a Wikipedia article and gets that article's lead
// photo. Only Commons files are shown: other Wikipedia images, such as logos, are not freely licensed.
// SVG files are logos, flags and maps, not photos. A photo links to its Commons file page, which
// names the author and licence.
const PHOTOS_SCRIPT = `<script>(function(){var pages={},credited=false;function load(title){return pages[title]||(pages[title]=fetch("${PHOTO_LOOKUP_URL}"+encodeURIComponent(title),{credentials:"omit"}).then(function(response){return response.ok?response.json():null;}));}document.querySelectorAll("img").forEach(function(img){var title=(img.getAttribute("data-wiki")||"").trim().replace(/ /g,"_");if(!title){if((img.getAttribute("src")||"").indexOf("data:")!==0)img.remove();return;}img.removeAttribute("src");img.removeAttribute("srcset");load(title).then(function(page){var source=page&&page.type==="standard"&&page.thumbnail&&page.thumbnail.source;var path=source&&source.split("?")[0].split("/wikipedia/commons/")[1],file=path&&path.replace("thumb/","").split("/")[2];if(!file||file.toLowerCase().endsWith(".svg"))return img.remove();var link=document.createElement("a");link.className="photo";link.href="https://commons.wikimedia.org/wiki/File:"+file;link.title=page.title+" \\u00b7 Wikimedia Commons";img.replaceWith(link);link.append(img);img.onerror=function(){link.remove();};img.onload=function(){if(credited)return;credited=true;var credit=document.createElement("div");credit.className="credit";credit.textContent="Wikimedia Commons";document.body.append(credit);};img.src=source;}).catch(function(){img.remove();});});})();</script>`;

// Tapping anything tagged with a part highlights that part's drawing, label and detail together.
const SELECT_PARTS_SCRIPT = `<script>addEventListener("click",function(e){var hit=e.target.closest&&e.target.closest("[data-part]");if(!hit)return;var id=hit.getAttribute("data-part"),off=hit.classList.contains("on");(hit.closest(".card")||document.body).querySelectorAll("[data-part]").forEach(function(el){var on=!off&&el.getAttribute("data-part")===id;el.classList.toggle("on",on);if(el.tagName==="BUTTON")el.setAttribute("aria-pressed",on);});});</script>`;

// A model cannot measure text: a drawing's labels move above its lines, and a label wider than the
// box around it shrinks to fit.
const FIT_LABELS_SCRIPT = `<script>addEventListener("DOMContentLoaded",function(){document.fonts.ready.then(function(){document.querySelectorAll("svg").forEach(function(svg){if(svg.classList.contains("drawing"))svg.querySelectorAll(":scope>text").forEach(function(text){svg.appendChild(text);});var boxes=Array.from(svg.querySelectorAll("rect.box"),function(r){return r.getBBox();});svg.querySelectorAll("text").forEach(function(text){var t=text.getBBox(),x=t.x+t.width/2,y=t.y+t.height/2,room=Infinity;boxes.forEach(function(b){if(x>b.x&&x<b.x+b.width&&y>b.y&&y<b.y+b.height)room=Math.min(room,b.width-12);});if(room>0&&t.width>room)text.style.fontSize=parseFloat(getComputedStyle(text).fontSize)*room/t.width+"px";});});});});</script>`;

// One step shows at a time. All keep their place, so the pager does not move between steps.
// Leaving a step closes its answers, so a flashcard asks its question again.
const STEPS_SCRIPT = `<script>document.querySelectorAll(".steps").forEach(function(steps){var items=Array.from(steps.children),index=0,pager=document.createElement("div"),count=document.createElement("span"),back=document.createElement("button"),next=document.createElement("button");function show(to){index=to;items.forEach(function(item,i){item.classList.toggle("on",i===to);if(i!==to)item.querySelectorAll("details").forEach(function(answer){answer.open=false;});});count.textContent=to+1+" / "+items.length;back.disabled=to===0;next.disabled=to===items.length-1;}show(0);if(items.length<2)return;pager.className="pager";back.type=next.type="button";back.textContent="\\u2190";next.textContent="\\u2192";back.onclick=function(){show(index-1);};next.onclick=function(){show(index+1);};pager.append(back,count,next);steps.after(pager);});</script>`;

// A reply button asks the app to put its text, or else the card's checked options, in the message box.
const REPLY_SCRIPT = `<script>addEventListener("click",function(e){var hit=e.target.closest&&e.target.closest("button[data-reply]");if(!hit)return;var text=hit.getAttribute("data-reply")||Array.from((hit.closest(".card")||document.body).querySelectorAll(".choices:not(.quiz) input:checked"),function(input){return input.getAttribute("value")||input.parentElement.textContent.trim();}).join("\\n");if(!text)return;var message={type:"${REPLY_MESSAGE_TYPE}",text:text};if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify(message));else parent.postMessage(message,"*");});</script>`;

/** The text a figure page's message asks to add to the user's draft, if it is such a request. */
export function readFigureReply(message: unknown): string | null {
  if (
    typeof message !== "object" ||
    message === null ||
    !("type" in message) ||
    message.type !== REPLY_MESSAGE_TYPE ||
    !("text" in message) ||
    typeof message.text !== "string"
  ) {
    return null;
  }
  const text = message.text.trim();
  return text.length > 0 && text.length <= REPLY_MAX_LENGTH ? text : null;
}

/** The full page for one figure fragment, themed and height-reporting like an `html_render` page. */
// A refresh tag navigates the frame even where scripts cannot run, so a fragment gets no meta tags.
export function buildFigureDocument(fragment: string, theme?: HtmlRenderTheme): string {
  return injectHtmlRenderBootstrap(
    `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="${FIGURE_CONTENT_SECURITY_POLICY}"><style>${FIGURE_CSS}</style></head><body><svg class="figure-defs" aria-hidden="true"><defs>${ARROW_MARKERS}</defs></svg>${fragment.replace(/<meta/gi, "&lt;meta")}${EXPLORER_SCRIPT}${SELECT_PARTS_SCRIPT}${PHOTOS_SCRIPT}${STEPS_SCRIPT}${REPLY_SCRIPT}${FIT_LABELS_SCRIPT}</body></html>`,
    theme,
  );
}
