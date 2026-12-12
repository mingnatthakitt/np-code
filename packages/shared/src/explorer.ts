// Model text is read by this small parser and never run as code: no eval, and only the names below.
export const EXPRESSION_SCRIPT = String.raw`function compile(source){
var tokens=String(source).replace(/−/g,"-").match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[A-Za-z_]\w*|[<>=!]=|\S/g)||[],at=0,depth=0;
var constants={pi:Math.PI,e:Math.E};
var functions={sin:Math.sin,cos:Math.cos,tan:Math.tan,asin:Math.asin,acos:Math.acos,atan:Math.atan,sinh:Math.sinh,cosh:Math.cosh,tanh:Math.tanh,exp:Math.exp,ln:Math.log,log:Math.log,log10:Math.log10,log2:Math.log2,sqrt:Math.sqrt,cbrt:Math.cbrt,abs:Math.abs,sign:Math.sign,floor:Math.floor,ceil:Math.ceil,round:Math.round,min:Math.min,max:Math.max,atan2:Math.atan2,hypot:Math.hypot,pow:Math.pow,mod:function(a,b){return((a%b)+b)%b;},clamp:function(v,lo,hi){return Math.min(hi,Math.max(lo,v));},if:function(test,yes,no){return test?yes:no;}};
var operators={"+":function(a,b){return a+b;},"-":function(a,b){return a-b;},"*":function(a,b){return a*b;},"/":function(a,b){return a/b;},"<":function(a,b){return +(a<b-1e-9);},">":function(a,b){return +(a>b+1e-9);},"<=":function(a,b){return +(a<=b+1e-9);},">=":function(a,b){return +(a>=b-1e-9);},"==":function(a,b){return +(Math.abs(a-b)<=1e-9);},"!=":function(a,b){return +(Math.abs(a-b)>1e-9);}};
var own=Object.prototype.hasOwnProperty;
function fail(){throw new Error("Cannot read formula: "+source);}
function take(token){if(tokens[at]!==token)fail();at++;}
function chain(next,list){var left=next();while(list.indexOf(tokens[at])>=0){left=join(operators[tokens[at++]],left,next());}return left;}
function join(apply,a,b){return function(scope){return apply(a(scope),b(scope));};}
function comparison(){return chain(sum,["<",">","<=",">=","==","!="]);}
function sum(){return chain(product,["+","-"]);}
function product(){return chain(unary,["*","/"]);}
function unary(){if(++depth>100)fail();var result;if(tokens[at]==="-"){at++;var value=unary();result=function(scope){return -value(scope);};}else if(tokens[at]==="+"){at++;result=unary();}else result=power();depth--;return result;}
function power(){var base=primary();if(tokens[at]!=="^")return base;at++;return join(Math.pow,base,unary());}
function primary(){var token=tokens[at++];if(token===undefined)fail();
if(token==="("){var inner=comparison();take(")");return inner;}
if(/^\.?\d/.test(token)){var number=Number(token);if(number!==number)fail();return function(){return number;};}
if(!/^[A-Za-z_]/.test(token))fail();
if(tokens[at]==="("){if(!own.call(functions,token))fail();at++;var args=[comparison()];while(tokens[at]===","){at++;args.push(comparison());}take(")");return function(scope){return functions[token].apply(null,args.map(function(arg){return arg(scope);}));};}
return function(scope){if(own.call(scope,token))return scope[token];if(own.call(constants,token))return constants[token];return fail();};}
var result=comparison();if(at!==tokens.length)fail();return result;}`;

// An explorer is any drawing, graph or readout that follows sliders, buttons and clicks, described in attributes.
export const EXPLORER_SCRIPT = `<script>(function(){${EXPRESSION_SCRIPT}
var SVG="http://www.w3.org/2000/svg",SAMPLES=400,plots=0;
function each(root,selector,run){Array.prototype.forEach.call(root.querySelectorAll(selector),run);}
function pairs(text){return String(text||"").split(";").map(function(part){var at=part.indexOf("=");return at<0?null:[part.slice(0,at).trim(),part.slice(at+1)];}).filter(Boolean);}
function show(value,digits){if(value!==value)return "undefined";if(!isFinite(value))return value>0?"\\u221e":"\\u2212\\u221e";var text=digits===null?String(Number(value.toFixed(4))):value.toFixed(Math.min(10,Math.max(0,Number(digits)||0)));return text.replace("-","\\u2212");}
function draw(tag,attributes,parent,before){var node=document.createElementNS(SVG,tag);for(var name in attributes)node.setAttribute(name,attributes[name]);parent.insertBefore(node,before||null);return node;}
function template(text){var parts=String(text).split(/\\{([^{}]*)\\}/).map(function(part,i){return i%2?compile(part):part;});return function(scope){return parts.map(function(part,i){if(i%2===0)return part;var v=part(scope);return isFinite(v)?String(Number(v.toFixed(3))):"0";}).join("");};}
function bound(node,name,value){if(name==="text")node.textContent=value;else if(name.slice(0,6)==="style.")node.style.setProperty(name.slice(6),value);else if(/^(on|href|xlink:href|src|srcdoc|action|formaction)/i.test(name))throw new Error("Cannot bind "+name);else node.setAttribute(name,value);}
function range(text){var ends=String(text||"").trim().split(/\\s+/).map(function(end){return compile(end)({});});return ends.length===2&&isFinite(ends[0])&&isFinite(ends[1])&&ends[0]<ends[1]?ends:null;}
function ticks(ends){var raw=(ends[1]-ends[0])/5,unit=Math.pow(10,Math.floor(Math.log10(raw))),step=[1,2,2.5,5,10].map(function(m){return m*unit;}).filter(function(s){return s>=raw*0.999;})[0],digits=0,list=[];while(digits<8&&Math.abs(step*Math.pow(10,digits)-Math.round(step*Math.pow(10,digits)))>1e-6)digits++;for(var i=Math.ceil(ends[0]/step-1e-6);i*step<=ends[1]+step*1e-6;i++)list.push([i*step,show(i*step,digits)]);if(list.length&&list[0][0]-ends[0]>step/2)list.unshift([ends[0],show(ends[0],null)]);return list;}
each(document,".explorer",function(root){
var values={},updates=[],sliders=[],buttons=[],queued=false;
function problem(error){var note=document.createElement("div");note.className="note red";note.textContent=error.message;root.appendChild(note);}
function attempt(run){try{run();}catch(error){problem(error);}}
function follow(run){var broken=false;updates.push(function(){if(broken)return;try{run();}catch(error){broken=true;problem(error);}});}
function scope(extra){var all={};for(var name in values)all[name]=values[name];if(extra!==undefined)all.x=extra;return all;}
each(root,"input[data-var]",function(input){var name=input.getAttribute("data-var");values[name]=Number(input.value);sliders.push(input);input.addEventListener("input",function(){values[name]=Number(input.value);refresh();});});
each(root,"[data-set]",function(button){attempt(function(){var sets=pairs(button.getAttribute("data-set")).map(function(pair){return [pair[0],compile(pair[1])];});buttons.push([button,sets]);function choose(){sets.forEach(function(set){values[set[0]]=set[1](scope());sliders.forEach(function(input){if(input.getAttribute("data-var")===set[0])input.value=values[set[0]];});});refresh();}
if(button.tagName==="BUTTON")button.type="button";else{button.setAttribute("role","button");button.tabIndex=0;button.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();choose();}});}
button.addEventListener("click",choose);});});
buttons.filter(function(entry){return entry[0].getAttribute("aria-pressed")==="true";}).concat(buttons).forEach(function(entry){attempt(function(){entry[1].forEach(function(set){if(!(set[0] in values))values[set[0]]=set[1](scope());});});});
attempt(function(){var lets=pairs(root.getAttribute("data-let")).map(function(pair){return [pair[0],compile(pair[1])];});follow(function(){lets.forEach(function(set){values[set[0]]=set[1](scope());});});});
follow(function(){buttons.forEach(function(entry){var chosen=entry[1].every(function(set){return Math.abs(set[1](scope())-values[set[0]])<=1e-9;});entry[0].setAttribute("aria-pressed",String(chosen));if(entry[0].tagName!=="BUTTON")entry[0].classList.toggle("on",chosen);});});
each(root,"svg.plot",function(svg){attempt(function(){
var xs=range(svg.getAttribute("data-xrange")),ys=range(svg.getAttribute("data-yrange"));if(!xs||!ys)throw new Error("A plot needs data-xrange and data-yrange, each two numbers.");
var height=400,left=90,right=650,top=20,bottom=height-50,id="figure-plot-"+(++plots);
function px(x){return left+(x-xs[0])/(xs[1]-xs[0])*(right-left);}
function py(y){return bottom-(y-ys[0])/(ys[1]-ys[0])*(bottom-top);}
function inside(y){var span=ys[1]-ys[0];return Math.max(ys[0]-span,Math.min(ys[1]+span,y));}
svg.classList.add("chart");svg.setAttribute("viewBox","0 0 680 "+height);
var first=svg.firstChild,clip=draw("clipPath",{id:id},draw("defs",{},svg,first));draw("rect",{x:left,y:top-2,width:right-left,height:bottom-top+4},clip);
ticks(ys).forEach(function(tick){var y=py(tick[0]);draw("line",{class:"grid dashed",x1:left,x2:right,y1:y,y2:y},svg,first);draw("text",{class:"sub end",x:left-12,y:y},svg,first).textContent=tick[1];});
ticks(xs).forEach(function(tick){draw("text",{class:"sub",x:px(tick[0]),y:bottom+28},svg,first).textContent=tick[1];});
draw("line",{class:"axis",x1:left,x2:right,y1:bottom,y2:bottom},svg,first);draw("line",{class:"axis",x1:left,x2:left,y1:top,y2:bottom},svg,first);
if(ys[0]<0&&ys[1]>0)draw("line",{class:"axis",x1:left,x2:right,y1:py(0),y2:py(0)},svg,first);
each(svg,"path[data-fn]",function(path){attempt(function(){
var fn=compile(path.getAttribute("data-fn")),area=path.classList.contains("area"),from=compile(path.getAttribute("data-from")||String(xs[0])),to=compile(path.getAttribute("data-to")||String(xs[1]));
path.setAttribute("clip-path","url(#"+id+")");
follow(function(){var a=Math.max(xs[0],from(scope())),b=Math.min(xs[1],to(scope())),d="",pen=false,last=0,start=a,end=a;
for(var i=0;a<b&&i<=SAMPLES;i++){var x=a+(b-a)*Math.min(1-1e-9,Math.max(1e-9,i/SAMPLES)),y=fn(scope(x));if(y!==y){pen=false;continue;}var side=y>ys[1]?1:y<ys[0]?-1:0;if(!area&&side*last<0)pen=false;last=side;if(!d)start=x;end=x;d+=(pen||(area&&d)?"L":"M")+px(x).toFixed(1)+" "+py(inside(y)).toFixed(1);pen=true;}
if(area&&d){var base=py(Math.max(ys[0],Math.min(ys[1],0))).toFixed(1);d+="L"+px(end).toFixed(1)+" "+base+"L"+px(start).toFixed(1)+" "+base+"Z";}
path.setAttribute("d",d);});});});
each(svg,"[data-x],[data-y]",function(mark){attempt(function(){
var x=mark.hasAttribute("data-x")?compile(mark.getAttribute("data-x")):null,y=mark.hasAttribute("data-y")?compile(mark.getAttribute("data-y")):null,tag=mark.tagName.toLowerCase();
follow(function(){var atX=x?x(scope()):null,atY=y?y(scope()):null,seen=(!x||(atX>=xs[0]&&atX<=xs[1]))&&(!y||(atY>=ys[0]&&atY<=ys[1]));mark.style.display=seen?"":"none";if(!seen)return;
if(tag==="path")mark.setAttribute("d",x?"M"+px(atX)+" "+top+"V"+bottom:"M"+left+" "+py(atY)+"H"+right);
else{var circle=tag==="circle";if(x)mark.setAttribute(circle?"cx":"x",px(atX));if(y)mark.setAttribute(circle?"cy":"y",py(atY));}});});});
});});
each(root,"[data-bind]",function(node){attempt(function(){var binds=pairs(node.getAttribute("data-bind")).map(function(pair){return [pair[0],template(pair[1])];});follow(function(){binds.forEach(function(bind){bound(node,bind[0],bind[1](scope()));});});});});
each(root,"[data-value]",function(node){attempt(function(){var value=compile(node.getAttribute("data-value"));follow(function(){node.textContent=show(value(scope()),node.getAttribute("data-digits"));});});});
each(root,"[data-when]",function(node){attempt(function(){var test=compile(node.getAttribute("data-when"));follow(function(){node.style.display=test(scope())?"":"none";});});});
function render(){queued=false;updates.forEach(function(update){update();});}
function refresh(){if(!queued){queued=true;requestAnimationFrame(render);}}
render();});
})();</script>`;
