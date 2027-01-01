import assert from 'node:assert/strict'

// Both Neutra viewers describe rectangular placements in studs.
function footprint(parts) {
  assert(parts.length, 'empty base')
  return ['x','y'].map((axis,i)=>{
    const start=parts.map(p=>p[axis])
    const end=parts.map(p=>p[axis]+p[i?'d':'w'])
    return (Math.max(...end)-Math.min(...start))*8/10
  })
}
function inventory(parts) {
  const counts=new Map()
  for(const {id,color,x,y,w,d} of parts) {
    assert(/^[a-z0-9]+$/i.test(String(id)) && id!=null && Number.isSafeInteger(color) &&
      [x,y,w,d].every(Number.isSafeInteger) && w>0 && d>0, 'bad part in model')
    const key=id+','+color
    counts.set(key,(counts.get(key)??0)+1)
  }
  return counts
}

function verifyList(parts,csv,header,name) {
  const expected=inventory(parts)
  const [first,...lines]=csv.trim().split(/\r?\n/)
  assert.equal(first,header)
  for(const line of lines){
    const [,key,n]=/^([a-z0-9]+,\d+),([1-9]\d*)$/i.exec(line)??[]
    assert.equal(expected.get(key),Number(n),name+' CSV '+line)
    expected.delete(key)
  }
  assert.equal(expected.size,0,'incomplete '+name+' CSV')
  return lines.length
}

export async function cytron(m,text) {
  const [json,html,csv]=await Promise.all(['cytron.json','',m.lists[0]].map(path=>text(m.site+path)))
  const {parts,scale,report}=JSON.parse(json)
  assert.equal(report.parts,parts.length)
  assert.equal(report.bom_lines,verifyList(parts,csv,'id,color,count','Cytron'))
  const sheets=new Set(html.match(/cytron-a\d+\.svg/g)).size
  assert(sheets>0)
  return {scale,parts:parts.length,sheets,cm:footprint(parts.filter(p=>p.group==='base'))}
}

// All three houses share a repository and fragment names. A successful
// request for #modell alone cannot detect a link to the wrong building.
function drawingCount(html) {
  const nav=html.match(/<nav\b[^>]*\bid="sheets"[^>]*>([\s\S]*?)<\/nav>/i)
  const paths=Array.from(nav?.[1].matchAll(/href="([^"?#]+\.svg)(?:\?[^"]*)?"/g)??[],m=>m[1])
  assert(paths.length>0&&new Set(paths).size===paths.length,'missing or duplicate drawing')
  return paths.length
}

export function housePages(m,pages) {
  assert(Array.isArray(m.view)&&m.view.length===2&&Array.isArray(m.guide)&&m.guide.length===2)
  const project=['de','en'].map((lang,i)=>{
    const html=pages[i],path=m.view[i].split('#')[0]
    assert.equal(m.view[i],path+'#modell')
    assert.equal(m.guide[i],path+'#plaene')
    assert.equal(html.match(/<html\b[^>]*\blang="([^"]+)"/i)?.[1],lang,m.id+' language')
    assert.equal(html.match(/<h1\b[^>]*>([^<]+)<\/h1>/i)?.[1].trim(),m.name,m.id+' wrong house')
    const selected=new URL(path,m.site).searchParams.get('lang')
    assert(selected===lang||(!selected&&lang==='en'&&path.endsWith('en.html')),m.id+' language redirect')
    return path
  })
  const sheets=drawingCount(pages[0])
  assert.equal(drawingCount(pages[1]),sheets,m.id+' drawing count differs between languages')
  return {project,sheets}
}

// Use each dedicated viewer's JSON and CSV. Preserve previously public
// inventories/<id>.csv addresses with the exact bytes supplied by the house.
export async function study(m,html,text) {
  const [json,csv]=await Promise.all([m.id+'/model.json',m.lists[0]].map(path=>text(m.site+path)))
  const model=JSON.parse(json)
  assert.equal(model.name,m.id)
  const rows=model.parts.map(([x,y,z,w,d,h,color,id])=>({id,color,x,y,z,w,d,h}))
  verifyList(rows,csv,'part_ldraw,color_ldraw,quantity',m.id)
  const scale=Number(html.match(/<h2>Modell 1\s*:\s*(\d+)<\/h2>/)?.[1])
  assert(Number.isSafeInteger(scale)&&scale>0,m.id+' scale')
  return {metrics:{parts:rows.length,cm:footprint(rows),scale,sheets:drawingCount(html)},csv}
}
