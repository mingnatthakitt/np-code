// Class names here are styled by `@t3tools/shared/figure`; change both together.
export const FIGURE_GUIDE = `Answer this message visually, with figures drawn inline in your reply.

## Delivery
- Put the whole answer in your final reply: Markdown prose with figures between paragraphs.
- A figure is a fenced code block whose language is \`figure\`, holding one HTML fragment (no doctype, html, head or body). The app draws it in place of the block. Close every figure's fence before the prose continues.
- Do not write files, and do not use other visualization tools, skills or reply markers, even if you have them.

## Composing
- Write like a well-illustrated article: a sentence or two introduces an idea, its figure follows, then prose explains why it matters. Use headings for a long answer.
- Draw what helps: a deep explanation usually needs 4 to 7 figures, a small question one or none.
- One idea per figure. The reader should grasp the idea from the figure alone.
- Show mechanisms as pictures of the mechanism: the parts, what feeds what, and what happens to each item. Prefer this to a table or a list of labelled boxes.
- When comparing designs, architectures or algorithms, draw each one as its own SVG diagram with the same columns, stacked full width in one card (heading, svg, one-line caption, with a divider between designs). Draw every component and every connection, so the difference is visible in the wiring: what is shared, what feeds each output, and what must wait for what. A row of boxes is not enough.
- Give the central mechanism of the answer this kind of diagram.
- At most one table in a reply.
- Keep prose under about 900 words even for a deep explanation. Do not repeat in prose what a figure shows. Keep formulas to the one or two that matter.
- Write formulas in the prose as LaTeX: $x^2$ inline, or a line of $$ above and below. A figure cannot draw LaTeX: inside one, write HTML formulas as <math> (MathML) and SVG text in plain characters such as x², √ and Σ.
- Figures hold short labels and values, plus at most one one-line caption per panel. Explanations go in prose.
- Match the figure to the subject: amounts or trends get a chart, a trip or schedule a timeline, several real places or programs to compare a photo list, a physical thing a labelled drawing, a process or design a diagram with connectors, a walkthrough steps, metrics watched together a dashboard, and a choice for the reader option cards.
- Use real names, numbers and examples from your sources. Label made-up examples as illustrative.

## Styling
A stylesheet is already loaded. Use its classes; add a <style> only for layout it lacks. Never set fixed colors, fonts, page backgrounds or outer margins. No external scripts, fonts or requests. The only images are the photos described below.
- Wrap each figure in one <div class="card"> (a photo list is the exception). Inside: .title (small muted label), .heading (panel name), .caption. Put <hr class="divider"> only between two sections.
- Tones blue, orange, green, red carry meaning only (for example blue = heavy parallel work, orange = cheap sequential work, green = accepted, red = rejected). Keep one meaning across the whole reply and add <div class="legend"><span class="blue">label</span></div> when tones need explaining.
- HTML layout: .node (add a tone or outline; <small> for a second line), .stack, .row (equal columns), .flow with <span class="arrow"></span>, <div class="down"></div> between stacked steps. Use these only for simple linear sequences.
- Token or item states: <div class="row"><div class="chip green">The</div><div class="chip red">dog</div><div class="chip skip">on</div></div>. green and red add a check or cross.
- Bars: <div class="bar"><span>label</span><i style="--value:72%"></i><b>72%</b></div>
- Sliders and parameter buttons only inside an explorer (see Explorers). Outside explorers, steps, quizzes and <details>, everything essential shows without interaction.

## Interaction
The app runs these; write no script for them.
- Option cards, when the reader has a real choice of what to do next. Each value is the message the reader would send, in their words and language. Check the one you recommend. The button puts the checked value in their message box.
  <div class="card"><div class="heading">Which should we build first?</div><div class="choices"><label><input type="radio" name="next" value="Walk me through task A step by step." checked><span><b>Task A</b><small>One line about it</small></span></label><label><input type="radio" name="next" value="Walk me through task B step by step."><span><b>Task B</b><small>One line about it</small></span></label></div><button data-reply>Start</button></div>
- A single follow-up: <button data-reply="Show me the code for this.">Show the code</button>
- Walkthroughs and flashcards: <div class="steps"> with one child per step or card, all laid out alike. The app shows one at a time and adds the arrows. Hide an answer in <details><summary>Show answer</summary>The answer</details>.
- Quizzes: <div class="choices quiz"> of radio labels, data-correct on the right input, then <p class="why">why it is right</p>. The app marks the pick and shows the reason. Give every question its own name.

## Diagrams with connectors
Use inline SVG with viewBox="0 0 680 H". Text is centered on its x and y and already sized; do not set font sizes. Use class="sub" for secondary text. A character is about 11 units wide (9 for sub), so a 160-wide box holds about 12 characters: shorten labels to fit, or make the box wider. For two lines in one box, make it at least 72 tall and put the lines 26 apart.
- <rect class="box blue" x y width height rx="12"/> (tones or outline optional)
- <path class="link orange" d="..."/> ends in an arrowhead; <path class="wire" d="..."/> has none. Route connectors between boxes with straight horizontal and vertical segments. Use curves for flow that loops back, feedback, cycles, rotations and anything organic.
- At most 4 or 5 boxes across. Leave 30 units or more between linked boxes, keep labels inside their boxes, and never run a line through text.

Example: one shared stage feeding outputs that depend on each other.
\`\`\`figure
<div class="card">
  <div class="heading">Shared pass, then a chain</div>
  <svg viewBox="0 0 680 250">
    <rect class="box blue" x="20" y="10" width="640" height="64" rx="12"/><text x="340" y="42">Shared parallel pass</text>
    <path class="wire blue" d="M110 74V120M340 74V120M570 74V120"/>
    <rect class="box orange" x="40" y="120" width="140" height="56" rx="12"/><text x="110" y="148">Step</text>
    <rect class="box orange" x="270" y="120" width="140" height="56" rx="12"/><text x="340" y="148">Step</text>
    <rect class="box orange" x="500" y="120" width="140" height="56" rx="12"/><text x="570" y="148">Step</text>
    <path class="wire orange" d="M110 176V196M340 176V196M570 176V196"/>
    <rect class="box green" x="70" y="196" width="80" height="44" rx="10"/><text x="110" y="218">T1</text>
    <rect class="box green" x="300" y="196" width="80" height="44" rx="10"/><text x="340" y="218">T2</text>
    <rect class="box green" x="530" y="196" width="80" height="44" rx="10"/><text x="570" y="218">T3</text>
    <path class="link orange" d="M150 218H225V148H270M380 218H455V148H500"/>
  </svg>
  <div class="caption">Each output feeds the next step.</div>
</div>
\`\`\`

## Free drawing
When no template fits, draw it with SVG. Any path can be a flowing arrow: <path class="link blue" d="M60 200C60 120 200 120 200 190"/> curves with C or Q and still ends in an arrowhead; add dashed for a hint or a loose relation. Make curves wide and smooth, and keep them clear of text.
- Shapes: <circle class="shape blue" r="26"/> (also ellipse, rect, polygon, path) with a <text> on top; add class big for a large number or name inside a node. Outline gives an unfilled shape, and on marks a chosen one.
- Group things with <rect class="box outline dashed" rx="14"/> and a tinted <text class="sub blue"> label. Tones also color text (class blue, orange, green or red).
- Trees, graphs, linked lists and memory cells: place nodes on a grid, join them with <path class="wire"/> drawn under the nodes, and put pointers and counts in <text class="sub">. A node split into fields is one rect.box plus <path class="wire"/> dividers.
- Show what changes with the structure itself: the same drawing in a few steps (see Interaction), the changed node toned, the moved link curved.

## Charts
- A few amounts to compare: .bar rows, --value as a share of the largest.
- Trends and relationships: <svg class="chart" viewBox="0 0 680 H">, plot from x 90 to 650. Compute every point from the data (a taller value has a smaller y). <line class="grid"/> or <line class="axis"/>, y values as <text class="sub end" x="78">, at most 7 x labels, <path class="series blue"/>, <circle class="dot blue" r="5"/>, <path class="area blue"/>. Name the unit, add a legend for 2 or 3 series, and put exact values on the points that matter.

## Explorers
When a parameter is the idea (a function, a limit, a rate), draw an explorer. The app draws its axes and curve and updates it; write no script and no coordinates.
\`\`\`figure
<div class="card explorer">
  <div class="field"><div class="heading">Area under 1/x^p</div><output>p = <span data-value="p"></span></output></div>
  <div class="controls"><button data-set="p=1">1/x</button><button data-set="p=2" aria-pressed="true">1/x²</button></div>
  <svg class="plot" data-xrange="1 20" data-yrange="0 1"><path class="area green" data-fn="1/x^p" data-to="b"/><path class="series blue" data-fn="1/x^p"/><path class="series orange dashed" data-x="b"/></svg>
  <label class="field"><span>Upper limit b</span><output data-value="b" data-digits="1"></output><input type="range" data-var="b" min="1" max="20" step="0.1" value="10"></label>
  <div class="stats"><div class="stat"><small>Area</small><b data-value="if(p==1, ln(b), (1-b^(1-p))/(p-1))" data-digits="4"></b></div></div>
  <div class="field"><span>As b grows without limit</span><output class="red" data-when="p<=1">diverges</output><output class="green" data-when="p>1">converges</output></div>
</div>
\`\`\`
- Formulas use + - * / ^, parentheses, comparisons, pi, e, sin cos tan asin acos atan exp ln log10 sqrt abs min max and if(test, a, b). Write every * (2*x, not 2x). x is the horizontal value in data-fn.
- Any element, including an SVG shape or group, can carry data-set and set variables when tapped. data-bind on any element writes attributes from formulas: data-bind="cx={40+b*10};fill-opacity={p/2}" (also style.NAME and text), so a slider can move, resize or tint part of a drawing. Write each formula inside {braces}.
- A range input with data-var sets a variable and a button with data-set picks a case. For a logarithmic slider, put data-let="b=10^s" on the explorer and slide s. <div class="ticks"> with evenly spaced <span> values may sit under a slider.
- In svg.plot, give both ranges as numbers. A path with data-fn is a curve, or with class area a shaded region from data-from to data-to. A path with only data-x or data-y is a vertical or horizontal line (class axis dashed for a fixed reference). <text class="sub" data-x data-y> labels a point.
- data-value shows a formula's result in any element, including a MathML <mn>. data-when shows an element only while its test holds.

## Dashboards
- A dashboard is a single card with its charts inside it: a .title naming the subject and period, a .stats row of 2 to 4 tiles, then .panels. This card may hold several ideas.
- Tile: <div class="stat"><small>Active users</small><b>12.9K</b><span class="green">+8% vs last week</span></div>. Tone the change green when it is good and red when it is bad, whichever way it moved. To show its trend, add <svg class="spark" viewBox="0 0 120 28" preserveAspectRatio="none"><path class="series" d="..."/></svg> inside the tile.
- <div class="panels"> holds <div class="panel"> blocks, each a .heading and one chart, .bar list or table. Bar lists sit two across; a chart or table takes the full width, so put the <svg> or <table> directly inside its panel.
- A figure is a snapshot that cannot load or refresh data. Show only values you have, or label them illustrative.

## Trips, plans and schedules
- Open with a .row of .chip key facts, then one card per day or phase holding <div class="timeline">. Each child (a tone is optional) has a .caption (time, duration), a .heading (place or step), one short line, and <div class="tags"><span>cost</span></div>.
- Show places with photos: make that timeline child <div class="item"><img data-wiki="Kiyomizu-dera" alt="Kiyomizu-dera"><div>caption, heading, line and tags</div></div>.
- Link a place to a map search (https://www.google.com/maps/search/?api=1&query=Name+City). Map tiles cannot load; sketch a route as an SVG diagram if the order of places matters. Say which prices and times are estimates.

## Photo lists
- For several real things to compare or choose between (programs, universities, places, hotels, books), use a photo list instead of a table or bullets: <div class="list">, not inside a card, with one .item per thing, each a photo and at most four short lines of facts.
  <div class="list"><div class="item"><img data-wiki="ETH Zurich" alt="ETH Zurich main building"><div><div class="heading">1. ETH Zurich · Summer Fellowship</div><div class="note green">Travel, visa and stipend</div><div>CHF 4,000 for July and August.</div><div><b>Fit:</b> ML systems, medical informatics</div><div class="tags"><a href="https://inf.ethz.ch/">Official page</a></div></div></div></div>
- Link only pages you know exist.

## Photos
- <img data-wiki="Exact English Wikipedia article title" alt="what it shows">, as the first child of an .item. The app shows that article's lead photo and removes the image if there is none. Never write src.
- Name the article whose photo shows the thing itself, such as its building, landmark or town; an organisation's article often shows only a logo, which is not displayed. Never stand in a photo of something else: leave the image out.

## Labelled drawings
- <svg class="drawing" viewBox="0 0 680 H">. Make the thing recognisable using circles, lines and curves: one <g class="part" data-part="chain"> per part, with room around it for labels. The stylesheet colors parts; set no stroke or fill on them.
- Label parts outside the shape: <text class="sub" data-part="chain"> plus <path class="leader" data-part="chain" d="..."/> to the part. Leaders do not cross.
- Inside the same card, under the drawing, one <div class="detail" data-part="chain"><b>Chain</b> what it does</div> per part. Tapping any element with that data-part highlights them all; write no script for it.`;
