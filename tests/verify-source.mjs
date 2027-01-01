import test from 'node:test'
import assert from 'node:assert/strict'
import {discover,ensureContinuity} from '../catalogue/build.mjs'
import {checkPage,external,fromLists,projectPath,repositories,root} from '../catalogue/sources.mjs'
import {cytron,study,housePages} from '../catalogue/houses.mjs'

const single={id:'museum',name:'Museum',type:'arch',pin:'Museum',coord:[8,52],location:['Ort','Place'],story:['Haus','House'],
  alt:['Bild','Image'],image:'preview.png',view:'',guide:'#guide',lists:['parts.csv'],scale:50,cm:[8,8],sheets:3}
function feed(manifest,home='<html><title>Museum</title></html>'){
  return {text:async url=>{
    if(url.startsWith('https://api.github.com/'))return JSON.stringify([{name:'museum',has_pages:true}])
    if(url===root+'museum/atlas.json')return manifest?JSON.stringify(manifest):null
    if(url===root+'museum/'||url===root+'museum/new/')return home
    throw Error('unexpected '+url)
  }}
}
test('new project and second model in one manifest, origin under our control',async()=>{
  const models=[{...single,repo:'ignored',site:'https://example.org/'},{...single,id:'extension',view:'new/'}]
  const found=await discover(feed({version:1,models}),[])
  assert.deepEqual(found.entries.map(e=>e.id),['museum','extension'])
  assert.equal(found.entries[0].site,root+'museum/')
  assert.equal(found.entries[0].repo,'open-brick-atlas/museum')
  assert.equal(found.links.length,0)
})
test('new site and linked subpage have working fallback without fabricated metrics',async()=>{
  const found=await discover(feed(null,'<html><title>New</title><a href="new/">Annex</a></html>'),[])
  assert.equal(found.entries.length,0)
  assert.deepEqual(found.links.map(l=>l.name),['New','Annex'])
})
test('org pagination skips private, disabled, archived, non-Pages and the atlas',async()=>{
  const names=await repositories(async url=>JSON.stringify(url.endsWith('=1')?
    Array.from({length:100},(_,i)=>({name:'r'+i,has_pages:i<1})):
    ['private','archived','disabled'].map(k=>({[k]:true,name:'hidden',has_pages:true})).concat([{name:'open-brick-atlas.github.io',has_pages:true},{name:'z',has_pages:true}])))
  assert.deepEqual(names,['r0','z'])
})
test('upstream inventory change is picked up; wrong counts are rejected',async()=>{
  const m=external(single,'museum')
  for(const number of [3,20])assert.equal((await fromLists(m,async()=>'id,color,count\n3001,15,'+number)).parts,number)
  await assert.rejects(fromLists(m,async()=>'id,color,count\n3001,15,-1'))
})
test('duplicate entries, URL escapes and malformed metadata fail',async()=>{
  await assert.rejects(discover(feed({version:1,models:[single,single]}),[]))
  for(const path of ['../other/','//else.com','https://else.com','%2E%2e/file','a"b'])assert.throws(()=>projectPath(root+'test/',path))
  for(const row of [{id:'../test'},{story:['<svg>','text']},{image:'evil.html'},{coord:[9,200]},{lists:[]},{guide:'javascript:void(0)'}])
    assert.throws(()=>external({...single,...row},'museum'))
  await assert.rejects(checkPage(root+'museum/#guide',async()=>'<html></html>'))
})
test('prevent loss of earlier models and source manifests',()=>{
  const before={version:1,models:[{id:'one',repo:'x'}],manifests:['x']}
  ensureContinuity(before,before)
  assert.throws(()=>ensureContinuity(before,{...before,models:[]}))
  assert.throws(()=>ensureContinuity(before,{...before,manifests:[]}))
})
test('Cytron compares exact part IDs and colours even when the total matches',async()=>{
  const m={site:root,lists:['parts.csv']}
  const fixture={'cytron.json':JSON.stringify({scale:50,parts:[{group:'base',x:-1,y:0,w:4,d:2,color:0,id:'3001'}],report:{parts:1,bom_lines:1}}),
    '':'<a href="cytron-a01.svg"></a>', 'parts.csv':'id,color,count\n3001,0,1'}
  const get=async url=>fixture[url.slice(root.length)]
  assert.deepEqual(await cytron(m,get),{scale:50,parts:1,sheets:1,cm:[3.2,1.6]})
  fixture['parts.csv']='id,color,count\n3001,1,1'
  await assert.rejects(cytron(m,get))
})
const house={...single,site:root+'neutra-houses/',view:['museum/index.html?lang=de#modell','museum/en.html?lang=en#modell'],
  guide:['museum/index.html?lang=de#plaene','museum/en.html?lang=en#plaene']}
const editions=['de','en'].map(lang=>'<html lang="'+lang+'"><h1>Museum</h1><h2>Modell 1 : 50</h2>'+
  '<nav id="sheets"><a href="a01.svg?v=123">Drawing</a></nav></html>')
test('a project URL must identify the selected house and language even when the anchors exist',()=>{
  const result=housePages(house,editions)
  assert.deepEqual(result.project,['museum/index.html?lang=de','museum/en.html?lang=en'])
  assert.equal(result.sheets,1)
  assert.throws(()=>housePages(house,[editions[0].replace('Museum','Cytron House'),editions[1]]))
  assert.throws(()=>housePages(house,editions.slice().reverse()))
  assert.throws(()=>housePages({...house,guide:['?lang=de#plaene',house.guide[1]]},editions))
  assert.throws(()=>housePages(house,[editions[0],editions[1].replace('a01.svg','a01.pdf')]))
})
test('dedicated house viewer and CSV mirror agree on part ID, colour and count',async()=>{
  const model=JSON.stringify({name:'museum',parts:[[0,0,0,2,2,1,0,3001,0]]})
  const csv='part_ldraw,color_ldraw,quantity\r\n3001,0,1\r\n'
  const fixture={'museum/model.json':model,'parts.csv':csv}
  const get=async url=>fixture[url.slice(house.site.length)]
  const result=await study(house,editions[0],get)
  assert.deepEqual(result.metrics,{parts:1,scale:50,cm:[1.6,1.6],sheets:1})
  assert.equal(result.csv,csv)
  fixture['parts.csv']=csv.replace('3001,0','3001,1')
  await assert.rejects(study(house,editions[0],get))
  fixture['parts.csv']=csv
  fixture['museum/model.json']=model.replace('museum','other')
  await assert.rejects(study(house,editions[0],get))
})
test('a project never receives the API token; redirects disabled and simultaneous reads deduplicated',async()=>{
  const {reader}=await import('../catalogue/sources.mjs')
  const seen=[]
  const {text}=reader(async (url,options)=>{
    seen.push([new URL(url).host,options.headers.Authorization,options.redirect])
    return new Response('[]')
  })
  const was=process.env.GH_TOKEN
  try{
    process.env.GH_TOKEN='test-only'
    await text('https://api.github.com/orgs/open-brick-atlas/repos?type=public')
    await Promise.all([text(root+'museum/#plans'),text(root+'museum/')])
    assert.deepEqual(seen,[['api.github.com','Bearer test-only','error'],['open-brick-atlas.github.io',undefined,'error']])
  }finally{
    if(was===undefined)delete process.env.GH_TOKEN
    else process.env.GH_TOKEN=was
  }
})
