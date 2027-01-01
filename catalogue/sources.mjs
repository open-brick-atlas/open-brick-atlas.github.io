import assert from 'node:assert/strict'

export const org='open-brick-atlas'
export const host=org+'.github.io'
export const root='https://'+host+'/'
export const legacyJuist='https://uwarring82.github.io/juist-skyline/1x/'

export function projectPath(site,path) {
  assert(typeof path==='string' && !/[\s"'<>\\\x00-\x1f]/.test(path) && !path.startsWith('/') &&
    !path.includes(':') && !/%(?:2e|2f|5c)/i.test(path),'invalid project path')
  const url=new URL(path,site)
  assert(url.href.startsWith(site),'outside project: '+path)
  return url.href
}

// Each request is shared across checks within one build. Treat timeouts and
// server failures differently from an absent optional manifest (HTTP 404).
export function reader(request=fetch) {
  const pending=new Map()
  async function load(url) {
    assert(url.startsWith(root)||url.startsWith(legacyJuist)||url.startsWith('https://api.github.com/orgs/'+org+'/repos?'),url)
    for(let i=0;i<3;i++){
      try {
        const headers={'User-Agent':'Open-Brick-Atlas-Catalogue'}
        // Authenticate only the public organisation listing, never a Pages URL.
        if(new URL(url).origin==='https://api.github.com'&&process.env.GH_TOKEN){
          headers.Authorization='Bearer '+process.env.GH_TOKEN
        }
        const response=await request(url,{redirect:'error',signal:AbortSignal.timeout(20000),headers})
        if(response.status===404)return null
        assert(response.ok,url+' HTTP '+response.status)
        const limit=12*1024*1024
        const chunks=[]
        let length=0
        for await(const part of response.body){
          length+=part.length
          assert(length<=limit,'oversized response at '+url)
          chunks.push(part)
        }
        return Buffer.concat(chunks)
      } catch(e) {
        if(i===2)throw new Error('Cannot read '+url+': '+e.message,{cause:e})
        await new Promise(resolve=>setTimeout(resolve,750*(i+1)))
      }
    }
  }
  async function bytes(input,optional=false) {
    const url=input.split('#')[0]
    if(!pending.has(url))pending.set(url,load(url))
    const result=await pending.get(url)
    assert(optional||result?.length,'missing resource '+input)
    return result
  }
  async function text(input,optional=false) {
    return (await bytes(input,optional))?.toString('utf8')??null
  }
  return {bytes,text}
}

export async function repositories(text) {
  const names=[]
  for(let page=1;;page++){
    const list=JSON.parse(await text('https://api.github.com/orgs/'+org+'/repos?type=public&per_page=100&page='+page))
    assert(Array.isArray(list),'invalid repository list')
    for(const repo of list){
      if(repo.private||repo.disabled||repo.archived||!repo.has_pages||repo.name===host)continue
      assert(/^[a-z0-9][a-z0-9_.-]*$/i.test(repo.name))
      names.push(repo.name)
    }
    if(list.length<100)break
  }
  assert(names.length,'no Pages projects discovered')
  return [...new Set(names)].sort()
}

function caption(s,max=700) {
  assert(typeof s==='string'&&s.trim()&&s.length<=max&&!/[<>\x00-\x1f]/.test(s),'invalid caption')
  return s
}
function pair(a,max) {
  assert(Array.isArray(a)&&a.length===2,'need German and English')
  return a.map(x=>caption(x,max))
}

// Repo identity and origin are supplied by discovery, never by a manifest.
export function external(entry,repo) {
  const site=root+repo+'/'
  const {id,type,name,pin,coord,location,region,story,alt,view,guide,lists,image,plan,scale,cm,steps,sheets}=entry
  assert(typeof id==='string'&&/^[a-z][a-z0-9-]{0,49}$/.test(id),'bad model id')
  assert(['arch','land'].includes(type),'unknown category')
  assert(Array.isArray(coord)&&coord.length===2&&coord.every(Number.isFinite)&&Math.abs(coord[0])<=180&&Math.abs(coord[1])<=90,'invalid coordinates')
  assert(Array.isArray(lists)&&lists.length>0&&lists.length<=12&&new Set(lists).size===lists.length)
  const checkLink=v=>{const paths=Array.isArray(v)?v:[v,v];assert.equal(paths.length,2);for(const path of paths)projectPath(site,path)}
  checkLink(view);checkLink(guide)
  for(const list of lists){projectPath(site,list);assert(/\.csv$/.test(list))}
  projectPath(site,image)
  assert(/\.(png|webp|jpg|jpeg)$/.test(image))
  const model={id,type,name:caption(name,90),pin:caption(pin,24),coord,location:pair(location,90),story:pair(story),alt:pair(alt,240),
    site,repo:org+'/'+repo,view,guide,lists,image}
  if(region)model.region=pair(region,36)
  if(plan!=null){
    assert(type==='land'&&/\.json$/.test(plan))
    projectPath(site,plan)
    return {...model,adapter:'geo',plan}
  }
  assert(Number.isSafeInteger(scale)&&scale>0&&Array.isArray(cm)&&cm.length===2&&cm.every(v=>Number.isFinite(v)&&v>0))
  assert((steps===undefined)!==(sheets===undefined))
  assert(Number.isSafeInteger(steps??sheets)&&(steps??sheets)>0)
  return {...model,adapter:'csv',scale,cm,...(steps?{steps}:{sheets})}
}

export async function fromLists(m,text) {
  const counts=new Map()
  for(const path of m.lists){
    const csv=await text(projectPath(m.site,path))
    const [header,...rows]=csv.trim().split(/\r?\n/)
    const pattern=header==='elementId,quantity'?/^(\d+),([1-9]\d*)$/:
      ['id,color,count','part_ldraw,color_ldraw,quantity'].includes(header)?/^([a-z0-9]+,\d+),([1-9]\d*)$/i:null
    assert(pattern&&rows.length,m.id+' invalid inventory')
    const seen=new Set()
    for(const line of rows){
      const result=pattern.exec(line)
      assert(result&&!seen.has(result[1]),m.id+' duplicate or invalid line')
      seen.add(result[1])
      counts.set(result[1],(counts.get(result[1])||0)+Number(result[2]))
    }
  }
  const parts=[...counts.values()].reduce((a,b)=>a+b,0)
  assert(Number.isSafeInteger(parts)&&parts>0)
  return {parts}
}

export async function checkPage(url,text) {
  const html=await text(url)
  assert(/<html\b/i.test(html)&&!/<title>\s*(404|Site not found|Page not found)/i.test(html),'no HTML at '+url)
  const anchor=new URL(url).hash.slice(1)
  if(anchor)assert(html.includes('id="'+anchor+'"')||html.includes("id='"+anchor+"'"),'missing anchor '+url)
  return html
}
