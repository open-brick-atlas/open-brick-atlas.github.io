import {readFileSync as read, writeFileSync as write, mkdirSync, cpSync, readdirSync, rmSync, appendFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {org,root,reader,projectPath,repositories,external,fromLists,checkPage} from './sources.mjs'
import {geo} from './geo.mjs'
import {cytron,study,housePages} from './houses.mjs'

const seed=JSON.parse(read('catalogue/legacy.json','utf8'))
const escapeHtml=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const asArray=v=>Array.isArray(v)?v:[v]
const getTitle=(html,fallback)=>html.match(/<title[^>]*>([^<>]+)<\/title>/i)?.[1].trim().replace(/\s*[·|–—-]?\s*Open Brick Atlas\s*$/i,'').replaceAll('&amp;','&').slice(0,100)||fallback

// Project home pages supply links for new sites without a manifest. A project
// can also flag an individual entry point with <a data-atlas href="…">.
export async function discover({text},originals=seed) {
  const sources=new Map(originals.map(m=>[m.id,m]))
  const links=new Map(),claimed=new Set(),manifests=[]
  const projects=await repositories(text)
  for(const name of projects){
    const repo=org+'/'+name,site=root+name+'/'
    const home=await checkPage(site,text)
    const raw=await text(site+'atlas.json',true)
    if(raw!==null){
      const manifest=JSON.parse(raw)
      assert(manifest.version===1&&Array.isArray(manifest.models)&&manifest.models.length>0,repo+' invalid atlas.json')
      manifests.push(repo)
      for(const row of manifest.models){
        const m=external(row,name)
        assert(!claimed.has(m.id)&&(!sources.has(m.id)||sources.get(m.id).repo===repo),'duplicate id '+m.id)
        claimed.add(m.id)
        sources.set(m.id,m)
      }
    }
    const known=Array.from(sources.values()).filter(m=>m.repo===repo)
    if(!known.length){
      links.set(site,{url:site,name:getTitle(home,name)})
      if(originals===seed)console.warn('::warning::'+repo+' has Pages but no atlas.json. Listing the verified project link.')
    }
    for(const [,attrs,caption] of home.matchAll(/<a\b([^>]*)>([^<]+)<\/a>/gi)){
      const path=attrs.match(/\bhref=["']([^"']+)["']/i)?.[1].replaceAll('&amp;','&')
      if(!path)continue
      const explicit=/\bdata-atlas(?:\s|=|$)/.test(attrs)
      // Also discover new named subdirectories linked from collection pages.
      const nested=/^(?:\.\/)?[a-z0-9_-]+\/(?:index\.html)?(?:[?#].*)?$/i.test(path)
      if(!explicit&&!nested)continue
      const url=projectPath(site,path)
      const sameModel=known.some(m=>[m.view,m.guide].flat().some(p=>{
        const dest=new URL(p,site), target=new URL(url)
        if(dest.pathname!==target.pathname)return false
        if(explicit)return dest.href===url
        return !target.searchParams.has('house')||target.searchParams.get('house')===dest.searchParams.get('house')
      }))
      if(sameModel||url===site||links.has(url))continue
      await checkPage(url,text)
      links.set(url,{url,name:caption.trim().replaceAll('&amp;','&').slice(0,100)||name})
    }
  }
  return {entries:[...sources.values()],links:[...links.values()],manifests}
}

function verifyImage(data,path) {
  const bytes=data.subarray(0,12)
  const good=path.endsWith('.png')?bytes.toString('hex').startsWith('89504e470d0a1a0a'):
    path.endsWith('.webp')?bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8)==='WEBP':
    bytes.toString('hex').startsWith('ffd8ff')
  assert(good&&data.length>64,'invalid image '+path)
}
export async function enrich(source,resources,output) {
  const {text,bytes}=resources
  const {adapter,image,...m}=source
  const readPage=path=>checkPage(projectPath(m.site,path),text)
  const [main,...pages]=await Promise.all(['',...asArray(m.view),...asArray(m.guide)].map(readPage))
  assert(main)
  const house=adapter==='cytron'||adapter==='study'?housePages(m,pages.slice(0,2)):null
  let info
  if(adapter==='geo')info=await geo(m,text)
  else if(adapter==='cytron')info=await cytron(m,text)
  else if(adapter==='study'){
    const {metrics,csv}=await study(m,pages[0],text)
    info=metrics
    m.inventory='inventories/'+m.id+'.csv'
    write(output+'/'+m.inventory,csv)
  } else if(adapter==='csv')info=await fromLists(m,text)
  else throw Error('missing source for '+m.id)
  if(house){
    assert.equal(info.sheets,house.sheets,m.id+' sheet count')
    m.project=house.project
  }
  Object.assign(m,info)
  assert([m.parts,m.scale,m.steps??m.sheets].every(n=>Number.isSafeInteger(n)&&n>0),m.id)
  assert(m.cm.length===2&&m.cm.every(n=>Number.isFinite(n)&&n>0),m.id+' footprint')
  if(image){
    const content=await bytes(projectPath(m.site,image))
    verifyImage(content,image)
    const ext=image.split('.').at(-1)
    m.preview='assets/from-'+m.id+'.'+ext
    write(output+'/'+m.preview,content)
  }else m.preview='assets/'+m.id+'.webp'
  return m
}

export function ensureContinuity(previous,current) {
  if(!previous)return
  assert(previous.version===1&&Array.isArray(previous.models)&&Array.isArray(previous.manifests),'Invalid prior publication')
  for(const old of previous.models)assert(current.models.some(m=>m.id===old.id&&m.repo===old.repo),'unexpected model removal: '+old.id)
  for(const repo of previous.manifests)assert(current.manifests.includes(repo),'missing manifest: '+repo)
}

// Content fingerprint, independent of dates, runner paths and Git metadata.
export function fingerprint(dir) {
  const hash=createHash('sha256')
  function visit(base) {
    for(const e of readdirSync(dir+base,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en'))){
      const name=base+'/'+e.name
      if(e.isDirectory())visit(name)
      else if(name!=='/catalogue.json'){
        const data=read(dir+name)
        hash.update(JSON.stringify([name,data.length])).update(data)
      }
    }
  }
  visit('');return hash.digest('hex')
}
export async function build(resources=reader()) {
  const output='_site'
  const {entries,links,manifests}=await discover(resources)
  rmSync(output,{recursive:true,force:true})
  cpSync('dist',output,{recursive:true})
  mkdirSync(output+'/inventories',{recursive:true})
  const models=[]
  for(const item of entries){
    const model=await enrich(item,resources,output)
    models.push(model)
    console.log(model.id,model.parts+' parts','1:'+model.scale,model.cm.join(' × ')+' cm',model.steps??model.sheets,model.steps?'steps':'sheets')
  }
  const data={version:1,models,links,manifests}
  const published=await resources.text(root+'catalogue.json',true)
  const previous=published===null?null:JSON.parse(published)
  ensureContinuity(previous,data)
  write(output+'/catalogue.js','const catalogue = '+JSON.stringify(data).replaceAll('<','\\u003c')+';\n')
  const fallback=[...models.map(m=>({name:m.name,url:m.site+asArray(m.project??m.view)[0]})),...links]
    .map(x=>'<a href="'+escapeHtml(x.url)+'">'+escapeHtml(x.name)+'</a>').join(' · ')
  const template=read('dist/index.html','utf8')
  write(output+'/index.html',template.replace('<!-- catalog-links -->',()=>fallback))
  data.fingerprint=fingerprint(output)
  const changed=previous?.fingerprint!==data.fingerprint
  write(output+'/catalogue.json',JSON.stringify(data,null,2)+'\n')
  const summary=['## Open Brick Atlas','',models.length+' models · '+links.length+' additional links · '+(changed?'updated':'unchanged'),'',
    '| Model | Parts | Scale | Steps or sheets |','|---|---:|---:|---:|',
    ...models.map(m=>'| '+m.id+' | '+m.parts+' | 1:'+m.scale+' | '+(m.steps??m.sheets)+' |'),''].join('\n')
  if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary)
  if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,'changed='+changed+'\n')
  console.log(summary);return data
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)await build()
