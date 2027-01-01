import {readFileSync as read, existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {fingerprint} from '../catalogue/build.mjs'
const load=file=>read('_site/'+file,'utf8')
const data=JSON.parse(load('catalogue.json'))
assert.equal(data.fingerprint,fingerprint('_site'))
const encoded=load('catalogue.js')
assert(encoded.startsWith('const catalogue = ') && encoded.endsWith(';\n'))
assert.deepEqual(JSON.parse(encoded.slice('const catalogue = '.length,-2)),{version:1,models:data.models,links:data.links,manifests:data.manifests})
const {models}=data
const groups=vm.runInNewContext(load('models.js')+'\nnearby(models)',{catalogue:data})
const planet=vm.runInThisContext(load('land.js')+load('planet.js')+'\nPlanet')
const html=load('index.html'),ids=Array.from(html.matchAll(/\bid="([^"]+)"/g),m=>m[1])
assert.equal(ids.length,new Set(ids).size)
for(const [,href] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
  if(href.startsWith('#'))assert(ids.includes(href.slice(1)),href)
  else if(!href.startsWith('https://'))assert(existsSync('_site/'+href),href)
}
assert(models.length>0)
assert.equal(models.length,new Set(models.map(m=>m.id)).size)
assert.deepEqual(Array.from(groups,g=>Array.from(g.members,m=>m.id)).flat().sort(),models.map(m=>m.id).sort())
for(const m of models){
  assert.match(m.id,/^[a-z][a-z0-9-]*$/)
  assert(['arch','land'].includes(m.type))
  for(const key of ['location','story','alt'])assert(m[key].length===2 && m[key].every(Boolean))
  assert(m.cm.length===2&&m.cm.every(v=>Number.isFinite(v)&&v>0))
  assert(m.parts>0&&m.scale>0&&(m.steps||m.sheets)>0)
  assert(m.lists.length>0||m.inventory)
  assert(existsSync('_site/'+m.preview))
  if(m.inventory){
    const rows=load(m.inventory).trim().split(/\r?\n/).slice(1)
    assert.equal(rows.reduce((a,line)=>a+Number(line.split(',')[2]),0),m.parts)
  }
  const [lon,lat]=m.coord
  assert(Math.abs(lon)<=180 && Math.abs(lat)<=90)
  const [x,y,z]=planet.project([lon,lat],lon,lat)
  assert(Math.abs(x-50)<.00001&&Math.abs(y-50)<.00001&&z>0,m.name)
}
const a=planet.render(180,planet.home,true),b=planet.render(180,[131,20],true)
assert.notDeepEqual(a,b)
assert(a.filter((v,i)=>i%4===3&&v===255).length>180*180*.62)
console.log(models.length+' models in '+groups.length+' map groups, assets and globe OK')
