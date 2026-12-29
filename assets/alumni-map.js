// MNIT 2002 alumni map. Reads the public names and cities in data.json.
(()=>{const $=i=>document.getElementById(i),W=1000,H=435,map=$('map');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
// Natural Earth projection, same constants as the land path
const proj=(lng,lat)=>{const l=lng*Math.PI/180,p=lat*Math.PI/180,a=p*p,b=a*a;return[498.877+184.622*l*(.8707-.131979*a+b*(-.013791+b*(.003971*a-.001529*b))),254.458-184.622*p*(1.007226+a*(.015085+b*(-.044475+.028874*a-.005916*b)))]};
const CC={USA:'US',UK:'UK',Cyprus:'CY',Australia:'AU',Qatar:'QA',UAE:'AE',India:'IN'};
// City to country. A city not named here is taken as India.
const ABROAD={USA:'Albuquerque,Atlanta,Austin,Chicago,Dallas,Fremont,Houston,Los Angeles,Mountain House,New York,Orlando,Richmond,San Francisco,San Jose,Seattle,Sunnyvale,Washington DC,Watchung',UK:'London,Reading,Southampton',Cyprus:'Limassol',Australia:'Melbourne,Sydney',Qatar:'Doha',UAE:'Dubai'};
const country=c=>Object.keys(ABROAD).find(k=>ABROAD[k].split(',').includes(c))||'India';
// Cities that data.json has no position for yet
const GEO={'Jhabua Mp':[22.77,74.59],Watchung:[40.64,-74.45],'Greater Noida':[28.47,77.5]};
const CITY={'Jhabua Mp':'Jhabua'};
// Same short name and branch as tools/build_data.py. Together they make the profile id.
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const branchOf=s=>{s=s.toLowerCase();for(const[k,n]of[['comput','CS'],['electronic','ECE'],['mech','Mechanical'],['electrical','Electrical'],['chem','Chemical'],['metal','Metallurgy'],['civil','Civil'],['arch','Architecture']])if(s.includes(k))return n;return'Other'};
const shortOf=s=>{const a=s.trim().split(/\s+/),w=a.filter(x=>!/^(dr|mr|mrs|ms|prof)\.*$/i.test(x)),z=w.length?w:a;return z.length<2?z[0]:z[0]+' '+z.at(-1)[0]};
const get=u=>fetch(u,{cache:'no-store'}).then(r=>{if(!r.ok)throw Error(r.status);return r.json()});
// profiles.json: introductions, keyed "First L. (Branch), City" as in data.json. The map works without it.
Promise.all([get('data.json'),get('profiles.json').catch(()=>({}))]).then(([J,B])=>{
const P=[];let left=0;
for(const[c,names]of Object.entries(J.cityPublic||{})){const g=(J.cityGeo||{})[c]||GEO[c];if(!g){left+=names.length;continue}
 for(const n of names){const m=/^(.*) \((.*)\)$/.exec(n)||[0,n,''],k=country(c),[x,y]=proj(g[1],g[0]);P.push({id:slug(m[1]+' '+m[2]),name:m[1],branch:m[2],city:CITY[c]||c,country:k,code:CC[k],bio:B[n+', '+c],i:P.length,x,y})}}
const byC=new Map;for(const p of P)byC.has(p.country)?byC.get(p.country).push(p):byC.set(p.country,[p]);
const C=[...byC.keys()].sort((a,b)=>byC.get(b).length-byC.get(a).length||a.localeCompare(b));
const pal=['#c2274d','#0b7a75','#a34a00','#6b2fb3','#2f6b1f','#8a1c7c','#46536b','#7a5300','#00658f','#9c2f1f'];
const col=c=>pal[C.indexOf(c)%pal.length];
const where=p=>[p.city,p.country].filter(Boolean).join(', ');
const uniq=a=>[...new Set(a)];
const place=ps=>{const by=k=>{const n={};for(const p of ps)n[p[k]]=(n[p[k]]||0)+1;return Object.keys(n).sort((a,b)=>n[b]-n[a])},c=by('country'),t=by('city').filter(Boolean),nc=uniq(ps.map(p=>p.city)).length;return c.length>1?c[0]+' and nearby':nc===1?t[0]||c[0]:Math.max(...ps.map(p=>Math.hypot(p.x-ps[0].x,p.y-ps[0].y)))>25?c[0]:t[0]+' and nearby'};
const plural=(n,a,b)=>n+' '+(n===1?a:b);
let v={k:1,x:0,y:0},k0=1,sel=null,vis=P,w=0,h=0;
const clamp=()=>{v.k=Math.min(k0*40,Math.max(k0,v.k));const f=(o,s,z)=>s<=z?(z-s)/2:Math.min(0,Math.max(z-s,o));v.x=f(v.x,W*v.k,w);v.y=f(v.y,H*v.k,h)};
function draw(){clamp();map.classList.toggle('in',v.k>k0*1.01);$('g').setAttribute('transform',`translate(${v.x} ${v.y}) scale(${v.k})`);
 const G=[];for(const p of vis){const x=v.x+p.x*v.k,y=v.y+p.y*v.k,g=G.find(g=>Math.hypot(g.x-x,g.y-y)<30);g?g.m.push(p):G.push({x,y,m:[p]})}
 const used=G.map(g=>[g.x-17,g.y-17,g.x+17,g.y+17]),z=$('zoom').getBoundingClientRect(),mr=map.getBoundingClientRect();used.push([z.left-mr.left,z.top-mr.top,z.right-mr.left,z.bottom-mr.top]);
 let out='';G.forEach((g,n)=>{if(g.x<-20||g.y<-20||g.x>w+20||g.y>h+20)return;
  const one=g.m.length===1,cs=new Set(g.m.map(p=>p.country)),a=g.m[0],t=g.m.length<4?a.name+(one?'':' +'+(g.m.length-1)):place(g.m),tw=t.length*7.6+16,ids=g.m.map(p=>p.i).join();
  out+=`<button class="pin${one?'':' many'}${g.m.some(p=>p.i===sel)?' on':''}" data-p="${ids}" aria-label="${esc(one?a.name+', '+where(a):plural(g.m.length,'batchmate','batchmates')+' in '+place(g.m))}" style="transform:translate(${g.x}px,${g.y}px)"><i style="background:${cs.size>1?'#101a4d':col(a.country)}">${one?esc(a.code):g.m.length}</i></button>`;
  for(const[lx,ly]of[[g.x+19,g.y-11],[g.x-19-tw,g.y-11],[g.x-tw/2,g.y-41],[g.x-tw/2,g.y+19]]){const r=[lx,ly,lx+tw,ly+22];
   if(r[0]<2||r[2]>w-2||r[1]<2||r[3]>h-2||used.some((u,j)=>u[0]<r[2]&&u[2]>r[0]&&u[1]<r[3]&&u[3]>r[1]))continue;
   used.push(r);out+=`<button class="tag" tabindex="-1" data-p="${ids}" style="transform:translate(${lx}px,${ly}px)">${esc(t)}</button>`;break}});
 $('pins').innerHTML=out}
function zoomAt(f,cx=w/2,cy=h/2){const k=Math.min(k0*40,Math.max(k0,v.k*f));v.x=cx-(cx-v.x)*k/v.k;v.y=cy-(cy-v.y)*k/v.k;v.k=k;draw()}
function fit(ps,max=6){const X=ps.map(p=>p.x),Y=ps.map(p=>p.y),a=Math.min(...X),b=Math.max(...X),c=Math.min(...Y),d=Math.max(...Y);
 v.k=Math.min(k0*max,(w-150)/Math.max(b-a,.1),(h-130)/Math.max(d-c,.1));v.x=w/2-(a+b)/2*v.k;v.y=h/2-(c+d)/2*v.k;draw()}
const rows=ps=>ps.map(p=>`<button class="row" data-one="${p.i}"><b>${esc(p.name)}</b><span>${esc([p.city||p.country,p.branch].filter(Boolean).join(', '))}${p.bio?' <em>Introduction</em>':''}</span></button>`).join('');
const X='<button class="x" aria-label="Close">×</button>';
function bio(b){return (b.photo?`<img src="${esc(b.photo)}" alt="${esc(b.name)}">`:'')+(b.study?`<p class="where">${esc(b.study)}</p>`:'')+(b.tagline?`<p class="tagline">${esc(b.tagline)}</p>`:'')+(/^https:\/\//.test(b.linkedin)?`<a class="btn primary" href="${esc(b.linkedin)}" target="_blank" rel="noopener">Connect on LinkedIn</a>`:'')+(b.sections||[]).map(([h,t])=>`<h3>${esc(h)}</h3><p>${esc(t)}</p>`).join('')}
function show(p){sel=p.i;const b=p.bio;$('card').className=b?'bio':'';$('card').innerHTML=X+`<h2>${esc(b?b.name:p.name)}</h2><div class="where">${esc(where(p))}${b?'':'<br>'+esc(p.branch)}</div>`+(b?bio(b):'');$('card').hidden=false;$('card').scrollTop=0;draw();window.AlumniMap?.onShow?.(p,$('card'))}
function group(ps){sel=null;$('card').className='';$('card').innerHTML=X+`<h2>${esc(place(ps))}</h2><div class="where">${plural(ps.length,'batchmate','batchmates')}</div>`+rows(ps);$('card').hidden=false;draw()}
function hide(){sel=null;$('card').hidden=true;draw()}
function list(){const q=$('q').value.trim().toLowerCase();vis=P.filter(p=>[p.name,p.bio?.name,p.city,p.country,p.branch].join(' ').toLowerCase().includes(q));
 $('list').innerHTML=C.map(c=>[c,vis.filter(p=>p.country===c).sort((a,b)=>a.name.localeCompare(b.name))]).filter(([,m])=>m.length).map(([c,m])=>`<section><h2><span class="code" style="background:${col(c)}">${esc(m[0].code)}</span>${esc(c)}</h2>${rows(m)}</section>`).join('')||'<p>No batchmate matches. Try a city or branch.</p>';draw()}
$('count').textContent=`${plural(P.length,'batchmate','batchmates')} in ${plural(C.length,'country','countries')}. Tap a pin or a name.`+(left?` ${left} more did not give a city.`:'');
$('chips').innerHTML=C.map(c=>`<button data-c="${esc(c)}"><span class="code" style="background:${col(c)}">${esc(byC.get(c)[0].code)}</span>${esc(c)} ${byC.get(c).length}</button>`).join('');
$('chips').onclick=e=>{const b=e.target.closest('button');if(b){fit(byC.get(b.dataset.c));map.scrollIntoView({block:'nearest'})}};
const pts=new Map;let moved=0;
map.addEventListener('pointerdown',e=>{if(e.target.closest('#card,#zoom'))return;if(!pts.size)moved=0;pts.set(e.pointerId,[e.clientX,e.clientY])});
addEventListener('pointermove',e=>{const o=pts.get(e.pointerId);if(!o)return;const n=[e.clientX,e.clientY],r=map.getBoundingClientRect();
 if(pts.size===2){const q=[...pts].find(([i])=>i!==e.pointerId)[1],d=a=>Math.hypot(a[0]-q[0],a[1]-q[1])||1;moved=9;pts.set(e.pointerId,n);zoomAt(d(n)/d(o),(n[0]+q[0])/2-r.left,(n[1]+q[1])/2-r.top);return}
 moved+=Math.hypot(n[0]-o[0],n[1]-o[1]);pts.set(e.pointerId,n);if(moved>5){v.x+=n[0]-o[0];v.y+=n[1]-o[1];draw()}});
for(const t of['pointerup','pointercancel'])addEventListener(t,e=>pts.delete(e.pointerId));
map.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey||e.target.closest('#card'))return;e.preventDefault();const r=map.getBoundingClientRect();zoomAt(Math.exp(-e.deltaY*.01),e.clientX-r.left,e.clientY-r.top)},{passive:false});
map.addEventListener('dblclick',e=>{if(e.target.closest('button,#card'))return;const r=map.getBoundingClientRect();zoomAt(2,e.clientX-r.left,e.clientY-r.top)});
$('pins').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b||moved>5&&e.detail)return;const ps=b.dataset.p.split(',').map(i=>P[i]);
 if(ps.length===1)return show(ps[0]);const spread=Math.max(...ps.map(p=>Math.hypot(p.x-ps[0].x,p.y-ps[0].y)));spread*k0*40<32?group(ps):fit(ps,40)});
$('card').addEventListener('click',e=>{if(e.target.closest('.x'))return hide();const b=e.target.closest('[data-one]');if(b)show(P[b.dataset.one])});
$('list').addEventListener('click',e=>{const b=e.target.closest('[data-one]');if(!b)return;const p=P[b.dataset.one];sel=p.i;fit([p]);show(p);map.scrollIntoView({block:'nearest'})});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('card').hidden)hide()});
$('in').onclick=()=>zoomAt(1.8);$('out').onclick=()=>zoomAt(1/1.8);$('all').onclick=()=>{v.k=k0;draw()};
$('q').oninput=()=>{hide();list();$('q').value.trim()&&vis.length?fit(vis):$('all').click();};
const ro=new ResizeObserver(()=>{const z=v.k/k0,cx=w?(w/2-v.x)/v.k:W/2,cy=h?(h/2-v.y)/v.k:H/2;w=map.clientWidth;h=map.clientHeight;k0=Math.min(w/W,h/H);v.k=k0*z;v.x=w/2-cx*v.k;v.y=h/2-cy*v.k;draw()});
list();ro.observe(map);
const open=()=>{const p=P.find(p=>'#'+p.id===location.hash||p.bio?.id&&'#'+p.bio.id===location.hash);if(p){sel=p.i;requestAnimationFrame(()=>{fit([p]);show(p)})}};
addEventListener('hashchange',open);
// Used by profiles.js
window.AlumniMap={people:P,show,current:()=>P[sel]||null,refresh(){list();if(sel!==null&&!$('card').hidden)show(P[sel])},idFor:(n,b)=>slug(shortOf(n)+' '+branchOf(b))};
dispatchEvent(new Event('alumnimap'));open();
}).catch(e=>{console.error('map',e);$('count').textContent='The map cannot load now. Try again later.'});
})();
