#!/usr/bin/env node
// Renders a probe graph (territory.json or knowledge-graph.json) as an
// Obsidian-style force graph: dots, labels, thin edges, floating singletons.
//   node render-graph.mjs probes/<slug>/knowledge-graph.json
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, basename } from "node:path";

const file = process.argv[2];
if (!file) { console.error("usage: render-graph.mjs <graph.json>"); process.exit(1); }
const graph = JSON.parse(readFileSync(file, "utf8"));
const ids = new Set((graph.nodes ?? []).map((n) => n.id));
const edges = (graph.edges ?? []).filter((e) => ids.has(e.from) && ids.has(e.to));
const data = JSON.stringify({ nodes: graph.nodes ?? [], edges });
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const count = (s) => (graph.nodes ?? []).filter((n) => (n.state ?? "untested") === s).length;

const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(graph.slug ?? basename(file))}</title>
<style>
html,body{margin:0;height:100%;background:#1b1b1f;color:#dcdcdc;font:13px ui-sans-serif,system-ui;overflow:hidden}
canvas{display:block;width:100vw;height:100vh;cursor:grab}
#hud{position:fixed;left:14px;top:12px;pointer-events:none}
#hud b{font-weight:600;color:#fff}#hud span{margin-right:12px}
#hud i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px;vertical-align:-1px}
#tip{position:fixed;display:none;max-width:320px;background:#26262b;border:1px solid #3a3a40;border-radius:8px;padding:8px 10px;pointer-events:none;line-height:1.4}
#tip q{color:#e9d58a}
</style>
<div id="hud"><b>${esc(graph.slug ?? "graph")}</b> &nbsp; <span><i style="background:#8fd18a"></i>known ${count("known")}</span><span><i style="background:#e2707a"></i>not known ${count("unknown")}</span><span><i style="background:#6c6c74"></i>untested ${count("untested")}</span></div>
<div id="tip"></div><canvas id="c"></canvas>
<script>
const G=${data};
const C=document.getElementById("c"),ctx=C.getContext("2d"),tip=document.getElementById("tip");
const color={known:"#8fd18a",unknown:"#e2707a",untested:"#6c6c74"};
const N=G.nodes,E=G.edges,byId=new Map(N.map(n=>[n.id,n]));
const deg=new Map(N.map(n=>[n.id,0]));E.forEach(e=>{deg.set(e.from,deg.get(e.from)+1);deg.set(e.to,deg.get(e.to)+1)});
let W,H,dpr=devicePixelRatio||1,view={x:0,y:0,k:1};
N.forEach((n,i)=>{const a=i*2.399,r=40+8*i;n.x=Math.cos(a)*r;n.y=Math.sin(a)*r;n.vx=0;n.vy=0;n.r=4+Math.min(6,deg.get(n.id))});
function resize(){W=innerWidth;H=innerHeight;C.width=W*dpr;C.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}
addEventListener("resize",resize);resize();
let alpha=1,drag=null,hover=null;
function tick(){
  for(const a of N)for(const b of N){if(a===b)continue;let dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx*0.3+dy*dy+0.01,d=Math.sqrt(d2);const f=-(2600+60*N.length)/d2;a.vx+=dx/d*f;a.vy+=dy/d*f}
  for(const e of E){const a=byId.get(e.from),b=byId.get(e.to);let dx=b.x-a.x,dy=b.y-a.y,d=Math.sqrt(dx*dx+dy*dy)+0.01;const f=(d-150)*0.02;a.vx+=dx/d*f;a.vy+=dy/d*f;b.vx-=dx/d*f;b.vy-=dy/d*f}
  for(const n of N){n.vx-=n.x*0.0015;n.vy-=n.y*0.002;if(n===drag){n.vx=n.vy=0;continue}n.vx*=0.6;n.vy*=0.6;n.x+=n.vx*alpha;n.y+=n.vy*alpha}
  alpha=Math.max(0.05,alpha*0.995);
}
function draw(){
  ctx.clearRect(0,0,W,H);ctx.save();ctx.translate(W/2+view.x,H/2+view.y);ctx.scale(view.k,view.k);
  ctx.lineWidth=1/view.k;
  for(const e of E){const a=byId.get(e.from),b=byId.get(e.to);const hot=hover&&(hover.id===e.from||hover.id===e.to);ctx.strokeStyle=hot?"#b8b8c4":"#3c3c44";ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
  for(const n of N){ctx.fillStyle=color[n.state||"untested"];ctx.beginPath();ctx.arc(n.x,n.y,n.r,0,7);ctx.fill();
    if(n===hover){ctx.strokeStyle="#fff";ctx.lineWidth=1.5/view.k;ctx.stroke()}
    ctx.font="11px ui-sans-serif,system-ui";ctx.textAlign="center";ctx.lineWidth=3;ctx.strokeStyle="#1b1b1f";ctx.strokeText(n.name,n.x,n.y+n.r+13);ctx.fillStyle=n===hover?"#fff":"#b9b9c0";ctx.fillText(n.name,n.x,n.y+n.r+13)}
  ctx.restore();
}
for(let i=0;i<900;i++)tick();alpha=0.3;fit();
function fit(){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const n of N){x0=Math.min(x0,n.x);y0=Math.min(y0,n.y);x1=Math.max(x1,n.x);y1=Math.max(y1,n.y)}const k=Math.min(1.6,Math.max(0.7,0.9*Math.min(W/(x1-x0+200),H/(y1-y0+120))));view.k=k;view.x=-(x0+x1)/2*k;view.y=-(y0+y1)/2*k}
function loop(){tick();draw();requestAnimationFrame(loop)}loop();
function toWorld(px,py){return{x:(px-W/2-view.x)/view.k,y:(py-H/2-view.y)/view.k}}
function pick(px,py){const p=toWorld(px,py);let best=null,bd=14/view.k;for(const n of N){const d=Math.hypot(n.x-p.x,n.y-p.y);if(d<n.r+bd&&(!best||d<bd)){best=n;bd=d}}return best}
let pan=null;
C.onmousedown=e=>{const n=pick(e.clientX,e.clientY);if(n){drag=n;alpha=Math.max(alpha,0.4)}else pan={x:e.clientX-view.x,y:e.clientY-view.y}};
C.onmousemove=e=>{if(drag){const p=toWorld(e.clientX,e.clientY);drag.x=p.x;drag.y=p.y;alpha=Math.max(alpha,0.3)}else if(pan){view.x=e.clientX-pan.x;view.y=e.clientY-pan.y}
  hover=pick(e.clientX,e.clientY);
  if(hover){const n=hover;const said=(n.evidence||[]).map(s=>"<q>“"+s.replace(/</g,"&lt;")+"”</q>").join("<br>");
    tip.innerHTML="<b>"+n.name+"</b> · "+(n.state==="known"?"known":n.state==="unknown"?"not known":"untested")+(n.what?"<br>"+n.what:"")+(n.note?"<br><small>"+n.note+"</small>":"")+(said?"<br>"+said:"");
    tip.style.display="block";tip.style.left=Math.min(e.clientX+14,W-340)+"px";tip.style.top=(e.clientY+14)+"px"}else tip.style.display="none"};
C.onmouseup=()=>{drag=null;pan=null};C.onmouseleave=()=>{drag=null;pan=null;hover=null;tip.style.display="none"};
C.onwheel=e=>{e.preventDefault();const k=Math.min(4,Math.max(0.3,view.k*(e.deltaY<0?1.1:0.9)));view.k=k};
</script>`;

const out = join(dirname(file), basename(file).replace(/\.json$/, "") + ".html");
writeFileSync(out, html);
console.log(`wrote ${out} (${ids.size} nodes, ${edges.length} edges)`);
