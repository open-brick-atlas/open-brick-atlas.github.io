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

export async function cytron(m,text) {
  const [json,html,csv]=await Promise.all(['cytron.json','',m.lists[0]].map(path=>text(m.site+path)))
  const {parts,scale,report}=JSON.parse(json)
  const expected=inventory(parts)
  const [header,...lines]=csv.trim().split(/\r?\n/)
  assert.equal(header,'id,color,count')
  assert.equal(report.parts,parts.length)
  assert.equal(report.bom_lines,expected.size)
  for(const line of lines){
    const [,key,n]=/^([a-z0-9]+,\d+),([1-9]\d*)$/i.exec(line)??[]
    assert.equal(expected.get(key),Number(n),'Cytron CSV '+line)
    expected.delete(key)
  }
  assert.equal(expected.size,0,'incomplete Cytron CSV')
  const sheets=new Set(html.match(/cytron-a\d+\.svg/g)).size
  assert(sheets>0)
  return {scale,parts:parts.length,sheets,cm:footprint(parts.filter(p=>p.group==='base'))}
}

// Legacy standalone viewer. Parse only the two literal JSON arrays, never
// evaluate remote code. Identify each study by the printed title of its plans.
export function study(m,html) {
  const data=html.match(/^const models=(\[.*\]), \$=s=>/m)
  const drawings=html.match(/^const pages=(\[.*\])$/m)
  assert(data&&drawings,'Neutra viewer format changed. Publish atlas.json or update the adapter.')
  const models=JSON.parse(data[1]), pages=JSON.parse(drawings[1])
  const index=pages[0].findIndex(s=>s[0].includes('<title>'+m.name+' ·'))
  assert(index>=0 && pages.length===2 && models.length===pages[0].length, m.name+' missing')
  const sheets=pages[0][index].length
  assert(sheets>0 && pages.every(language=>language[index].length===sheets))
  const rows=models[index].map(([x,y,z,w,d,h,color,id])=>({id,color,x,y,z,w,d,h}))
  const counts=inventory(rows.sort((a,b)=>a.z-b.z))
  const entries=[...counts].sort(([a],[b])=>parseInt(a)-parseInt(b)||+a.split(',')[1]-b.split(',')[1])
  const csv=['part_ldraw,color_ldraw,quantity',...entries.map(([key,n])=>key+','+n),''].join('\r\n')
  const scale=Number(html.match(/Entwurf 1:(\d+)/)?.[1])
  assert(Number.isSafeInteger(scale)&&scale>0)
  return {metrics:{parts:rows.length,cm:footprint(rows),scale,sheets},csv}
}
