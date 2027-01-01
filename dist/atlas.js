'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const icon=id=>'<svg aria-hidden="true" class="icon"><use href="#'+id+'"/></svg>';
const url=new URL(location.href);
let en=url.searchParams.get('lang')==='en';
const tr=(de,english)=>en?english:de;
const t=value=>Array.isArray(value)?value[+en]:value;
const num=n=>n.toLocaleString(tr('de-DE','en-US'));
const scale=n=>'1 : '+num(n);
const part=n=>num(n)+tr(' Teile',' pieces');
const repo=m=>'https://github.com/'+m.repo;
const link=(m,field)=>m.site+t(m[field]);
const safe=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const modelLabel=m=>tr('Details zu ','Details for ')+m.name;
const photo=m=>'<div class="photo '+m.id+'"><img src="'+safe(m.preview)+'" alt="'+safe(t(m.alt))+'"></div>';
const locationLabel=m=>'<div class="loc">'+icon('pin')+safe(t(m.location))+'</div>';
const details=$('#detail'), credits=$('#credits');
const setLabel=(s,text)=>$(s).setAttribute('aria-label',text);
const strings=$$('[data-en]').map(el=>[el,el.textContent]);
let filter='all', denominator=50000;
function showModels(){
  const group=models.filter(m=>filter==='all'||filter===m.type);
  $$('.filter button').forEach(el=>el.setAttribute('aria-pressed',el.dataset.filter===filter));
  $('#collection').innerHTML=group.map(m=>
    '<article class="card">'+photo(m)+'<div class="copy"><h3><button data-id="'+m.id+'" aria-label="'+safe(modelLabel(m))+'">'+safe(m.name)+
    '</button></h3>'+locationLabel(m)+'<div class="meta"><span>'+scale(m.scale)+'</span><span>'+icon('cube')+part(m.parts)+'</span></div></div></article>'
  ).join('');
  $('#count').textContent=group.length+tr(group.length===1?' Modell':' Modelle',group.length===1?' model':' models');
}
function modelDetails(m){
  const draws=m.sheets?tr('Planblätter','Drawings'):tr('Bauschritte','Steps');
  const facts=[[tr('Maßstab','Scale'),scale(m.scale)],[tr('Teile','Pieces'),num(m.parts)],[draws,num(m.steps??m.sheets)],[tr('Grundfläche','Footprint'),m.cm.map(num).join(' × ')+' cm']];
  const view=m.id==='juist'?tr('Inselkarte','Island map'):tr('3D-Modell','3D model');
  const guide=m.sheets?tr('Planmappe','Drawings'):m.id==='el-capitan'?tr('Bauplan','Build plan'):tr('Bauhilfe','Build guide');
  const list=tr('Teileliste','Parts list');
  const downloads=m.inventory?'<a download href="'+safe(m.inventory)+'">'+list+' (CSV)</a>':m.lists.map((file,i)=>'<a href="'+safe(m.site+file)+'">'+list+(m.lists.length>1?' '+(i+1)+'/'+m.lists.length:'')+' (CSV)</a>').join('');
  $('.content').innerHTML=photo(m)+'<div class="text"><h2 id="model-title">'+safe(m.name)+'</h2>'+locationLabel(m)+
    '<dl class="facts">'+facts.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl><p>'+safe(t(m.story))+'</p>'+
    '<div class="actions"><a class="primary" href="'+safe(link(m,'view'))+'">'+icon('cube')+view+'</a>'+
    '<a class="secondary" href="'+safe(link(m,'guide'))+'">'+icon('book')+guide+'</a></div>'+
    '<div class="resources">'+downloads+(m.id==='juist'?'':'<a href="'+m.site+(m.id==='cytron'?tr('?lang=de','en.html'):'')+'">'+tr('Projektseite','Project page')+'</a>')+'<a href="'+repo(m)+'">GitHub</a></div></div>';
  if(details.open)details.querySelector('.close').focus();
  else details.showModal();
  details.scrollTop=0;
}
document.addEventListener('click',event=>{
  const groupButton=event.target.closest('[data-group]');
  if(groupButton)showGroup(markers[Number(groupButton.dataset.group)]);
  const model=event.target.closest('button[data-id]');
  if(model)modelDetails(models.find(m=>m.id===model.dataset.id));
  const tag=event.target.closest('[data-filter]');
  if(tag){filter=tag.dataset.filter;showModels()}
});
for(const modal of [credits,details]){
  modal.querySelector('.close').onclick=()=>modal.close();
  modal.onclick=e=>{
    if(e.target!==modal)return;
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
  };
}
$('#sources').onclick=()=>{credits.showModal();credits.scrollTop=0};
function showScale(){
  $$('#scales button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.scale===denominator));
  const dist=mm=>num(denominator*mm/1000)+' m';
  const lines=[[tr('Noppenabstand','Stud pitch')+' · 8 mm',dist(8)],[tr('Plattenhöhe','Plate height')+' · '+num(3.2)+' mm',dist(3.2)]];
  $('#result').innerHTML='<h4>'+models.filter(m=>m.scale===denominator).map(m=>safe(m.name)).join(' / ')+'</h4><dl>'+
    lines.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>').join('')+'</dl>';
}
$('#scales').onclick=e=>{if(e.target.dataset.scale){denominator=+e.target.dataset.scale;showScale()}};
function translate(){
  const lang=tr('de','en');
  document.documentElement.lang=lang;
  document.title='Open Brick Atlas · '+tr('Landschaften und Architektur','Landscapes and architecture');
  strings.forEach(([el,de])=>el.textContent=tr(de,el.dataset.en));
  $$('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===lang));
  $$('.close').forEach(b=>b.setAttribute('aria-label',tr('Schließen','Close')));
  setLabel('.menu',tr('Menü','Menu'));
  setLabel('.languages',tr('Sprache','Language'));
  setLabel('.filter',tr('Modelle filtern','Filter models'));
  setLabel('#scales',tr('Maßstab','Scale'));
  setLabel('#orb',tr('Globus. Mit den Pfeiltasten drehen, mit Pos1 zurücksetzen.','Globe. Rotate with the arrow keys and reset with Home.'));
  $('#project-links').innerHTML=models.map(m=>'<li><a href="'+repo(m)+'">'+safe(m.name)+'</a> · '+m.repo.split('/')[0]+'</li>').join('');
  const scales=[...new Set(models.map(m=>m.scale))].sort((a,b)=>b-a);
  $('#scales').innerHTML=scales.map(n=>'<button data-scale="'+n+'">'+scale(n)+'</button>').join('');
  showModels();showScale();
  markers.forEach(({members,label,tag})=>{
    const n=members.length;
    const name=label?t(label):tr('Modelle','Models');
    tag.textContent=n===1?members[0].pin:name;
    if(n>1){
      const count=document.createElement('span');count.textContent=n;tag.append(count);
    }
    tag.setAttribute('aria-label',n===1?modelLabel(members[0]):name+' · '+n+tr(' Modelle',' models'));
  });
  $('#more').hidden=!catalogue.links.length;
  $('#more div').innerHTML=catalogue.links.map(l=>'<a href="'+safe(l.url)+'">'+safe(l.name)+'</a>').join('');
}
$$('[data-lang]').forEach(b=>b.onclick=()=>{
  en=b.dataset.lang==='en';
  const next=new URL(location.href);
  next.searchParams.set('lang',b.dataset.lang);
  history.replaceState(null,'',next);translate();layout();
});
const menu=$('.menu'),nav=$('#nav');
function toggle(open){
  menu.setAttribute('aria-expanded',open);
  menu.querySelector('use').setAttribute('href',open?'#close':'#menu');
  nav.classList.toggle('open',open);
}
menu.onclick=()=>toggle(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){menu.focus();toggle(false)}});
function section(){
  let current=location.hash||'#atlas';
  $$('nav a').forEach(el=>{if(el.hash===current)el.setAttribute('aria-current','location');else el.removeAttribute('aria-current')});
}
window.addEventListener('hashchange',section);section();

// Soft, schematic contour lines outside the interactive map.
const contour=[];
for(const [x,y,a,b,start,count] of [[1480,375,1.04,1.2,116,22],[958,-194,1.45,.82,80,20],[-75,659,1.26,.71,66,21]]){
  for(let i=0;i<count;i++){
    let d='';
    for(let j=0;j<=138;j++){
      const p=2*Math.PI*j/138, r=start+i*14+Math.cos(3*p+i*.04)*30+Math.sin(5*p+.8)*16+Math.cos(9*p+1.5)*7;
      d+=(j?'L':'M')+Math.round(x+a*r*Math.cos(p))+' '+Math.round(y+b*r*Math.sin(p));
    }
    contour.push('<path d="'+d+'Z"/>');
  }
}
$('.contours').innerHTML=contour.join('');

// Labels keep a fixed reading size. Lines connect them to the live projection.
const stage=$('.earth'),orb=$('#orb'),canvas=$('#orb canvas'),poster=$('#orb img');
const groups=nearby(models);
const svg='<svg class="leaders" aria-hidden="true">'+groups.map(()=>'<path/>').join('')+'</svg>';
$('.places').innerHTML=svg+groups.map((_,i)=>'<div class="place"><button type="button" class="tag" data-group="'+i+'"></button><span aria-hidden="true" class="point" data-group="'+i+'"></span></div>').join('');
const markers=groups.map((group,i)=>({...group,tag:$$('.tag')[i],point:$$('.point')[i],line:$$('.leaders path')[i]}));
function showGroup({members,label}){
  if(members.length===1)return modelDetails(members[0]);
  const title=label?t(label):tr('Modelle in dieser Region','Models in this region');
  $('.content').innerHTML='<div class="text region"><h2 id="model-title">'+safe(title)+'</h2>'+
    members.map(m=>'<button class="choice" data-id="'+m.id+'">'+photo(m)+'<span><b>'+safe(m.name)+'</b><small>'+safe(t(m.location))+'</small><small>'+scale(m.scale)+' · '+part(m.parts)+'</small></span></button>').join('')+'</div>';
  details.showModal();details.scrollTop=0;
}
let view=Planet.home,displayed=view;
function layout(){
  const b=stage.getBoundingClientRect(),r=orb.getBoundingClientRect(),span=r.width;
  const left=r.left-b.left,top=r.top-b.top;
  const home=displayed===Planet.home;
  const sides=[[],[]];
  for(const item of markers){
    const {coord,tag,point,line}=item;
    const [x,y,z]=Planet.project(displayed,...coord);
    const hide=z<.018;
    tag.hidden=point.hidden=hide;line.style.display=hide?'none':'';
    if(hide)continue;
    const px=left+span*x/100,py=top+span*y/100;
    const side=Number(x>=50);
    const upper=y<(side?32:21);
    const offset=home?(upper?-Math.max(.09,32/span):Math.max(.10,36/span)):0;
    const w=tag.offsetWidth/2;
    const edge=Math.max(w+1,(b.width-span)/2+(upper?.068:-.06)*span);
    Object.assign(item,{px,py,tx:side?b.width-edge:edge,ty:py+span*offset,w});
    sides[side].push(item);
  }
  sides.forEach((items,side)=>{
    let prev=2;
    items.sort((a,b)=>a.ty-b.ty);
    items.forEach(el=>{el.ty=Math.max(prev+22,el.ty);prev=el.ty+22});
    let next=b.height-40;
    items.reverse().forEach(({tag,point,line,px,py,tx,ty,w})=>{
      ty=Math.min(next-22,ty);next=ty-22;
      const end=tx+Math.sign(px-tx)*Math.min(.55*w,Math.abs(px-tx)*.3);
      const elbow=px+Math.sign(end-px)*Math.min(Math.abs(end-px),Math.abs(ty-py)*.8);
      line.setAttribute('d','M'+px+' '+py+' L'+elbow+' '+ty+' H'+end);
      Object.assign(tag.style,{left:tx+'px',top:ty+'px'});
      Object.assign(point.style,{left:px+'px',top:py+'px'});
    });
  });
}
translate();layout();new ResizeObserver(layout).observe(stage);document.fonts.ready.then(layout);
let worker,busy=false,pending,drag=null,active=0,timer;
function paint(request){
  if(view===Planet.home)return;
  const {pixels,side,view:angles}=request;
  canvas.width=canvas.height=side;
  canvas.getContext('2d').putImageData(new ImageData(pixels,side,side),0,0);
  displayed=angles;canvas.hidden=false;poster.hidden=true;layout();
}
function process(){
  if(!pending||busy)return;
  const job=pending;pending=null;
  if(worker){
    busy=true;worker.postMessage(job);
  }else paint({...job,pixels:Planet.render(job.side,job.view,job.draft)});
}
function request(draft){
  const side=draft?360:Math.min(1100,Math.ceil(orb.clientWidth*2.35));
  pending={side,view,draft};process();
}
function rotate(lon,lat){
  if(worker===undefined){
    try{
      worker=new Worker('spin.js');
      worker.onmessage=e=>{busy=false;paint(e.data);process()};
      worker.onerror=()=>{worker.terminate();worker=null;busy=false;if(view!==Planet.home)request(false)};
    }catch{worker=null}
  }
  view=[lon,Math.max(-80,Math.min(80,lat))];
  $('.drag').hidden=true;$('.reset').hidden=false;
  clearTimeout(timer);
  request(true);
  timer=setTimeout(()=>{if(!drag)request(false)},135);
}
function reset(){
  clearTimeout(timer);pending=null;drag=null;view=displayed=Planet.home;
  canvas.hidden=true;poster.hidden=false;$('.drag').hidden=false;$('.reset').hidden=true;layout();
}
$('.reset').onclick=reset;
orb.onkeydown=e=>{
  const step={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,12],ArrowDown:[0,-12]}[e.key];
  if(step){e.preventDefault();rotate(view[0]+step[0],view[1]+step[1])}
  else if(e.key==='Home'){e.preventDefault();reset()}
};
orb.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  drag={x:e.clientX,y:e.clientY,view,id:e.pointerId};
  orb.setPointerCapture(e.pointerId);
};
orb.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const delta=e.clientX-drag.x, dy=e.clientY-drag.y;
  if(Math.abs(delta)+Math.abs(dy)<4&&!active)return;
  active=1;
  const factor=135/orb.clientWidth;
  rotate(drag.view[0]-factor*delta,drag.view[1]+(e.pointerType==='touch'?0:factor*dy));
};
orb.onlostpointercapture=()=>{drag=null;if(active){active=0;clearTimeout(timer);request(false)}};
