import {readFileSync as read,existsSync} from "node:fs"
import assert from "node:assert/strict"
import vm from "node:vm"
const load=file=>read('dist/'+file,'utf8')
const models=vm.runInThisContext(load('models.js')+'\nmodels')
const planet=vm.runInThisContext(load('land.js')+load('planet.js')+'\nPlanet')
const html=load('index.html'),ids=Array.from(html.matchAll(/\bid="([^"]+)"/g),m=>m[1])
assert.equal(ids.length,new Set(ids).size)
for(const [,href] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
  if(href.startsWith('#'))assert(ids.includes(href.slice(1)),href)
  else if(!href.startsWith('https://'))assert(existsSync('dist/'+href),href)
}
assert(models.length>0)
assert.equal(models.length,new Set(models.map(m=>m.id)).size)
const centers=[]
const targets=new Set()
for(const m of models){
  assert.match(m.id,/^[a-z-]+$/)
  assert(['arch','land'].includes(m.type))
  for(const key of ['location','story','alt'])assert(m[key].length===2 && m[key].every(Boolean))
  assert(m.cm.length===2&&m.cm.every(v=>Number.isFinite(v)&&v>0))
  assert(m.parts>0&&m.scale>0&&(m.steps||m.sheets)>0)
  assert(m.lists.length>0)
  assert.equal(load('assets/'+m.id+'.webp').slice(0,4),'RIFF')
  const [lon,lat]=m.coord
  assert(Math.abs(lon)<=180 && Math.abs(lat)<=90)
  const [x,y,z]=planet.project(planet.home,lon,lat)
  assert(x>0&&x<100&&y>0&&y<100&&z>0,m.name)
  for(const [a,b] of centers)assert(Math.hypot(x-a,y-b)>9,'Map markers too close')
  centers.push([x,y])
  for(const path of ['',m.view,m.guide,...m.lists].flat()){
    const u=new URL(path,m.site)
    assert.equal(u.protocol,'https:')
    assert(['open-brick-atlas.github.io','uwarring82.github.io'].includes(u.host))
    assert(u.href.startsWith(m.site))
    targets.add(u.href)
  }
}
const a=planet.render(180,planet.home,true),b=planet.render(180,[131,20],true)
assert.notDeepEqual(a,b)
assert(a.filter((v,i)=>i%4===3&&v===255).length>180*180*.62)
console.log(models.length+' models, '+targets.size+' project links, globe projection and raster OK')
if(process.argv.includes('--live')){
  const cache=new Map()
  for(const href of targets){
    const u=new URL(href)
    const key=u.origin+u.pathname+u.search
    if(!cache.has(key)){
      const response=await fetch(key,{signal:AbortSignal.timeout(25000)})
      assert(response.ok,key+' HTTP '+response.status)
      const content=await response.text()
      if(u.pathname.endsWith('.csv'))assert.match(content,/^(elementId,quantity|id,color,count)/)
      else assert.match(content,/<html\b/i)
      cache.set(key,content)
    }
    const anchor=u.hash.slice(1)
    if(anchor)assert(cache.get(key).includes('id="'+anchor+'"'),href+' missing anchor')
    console.log('OK',href)
  }
}
