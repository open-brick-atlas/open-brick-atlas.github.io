import test from 'node:test'
import assert from 'node:assert/strict'
import {geo} from './geo.mjs'

const model = {id:'sample', site:'https://example.org/sample/', view:'modell/1x/',
  lists:['modell/1x/a.csv','modell/1x/b.csv']}
function fixture() {
  const plan = {
    massstab:{meter_pro_noppe:400,meter_pro_platte:160},
    parts:{'100':[], '200':[]},
    pages:[{s:1,items:[['100',3,2,2,1,1],['100',5,2,2,1,1]]},{s:2,items:[['200',3,3,1,2,1]]}]
  }
  const csv = ['elementId,quantity\r\n100,1\r\n', 'elementId,quantity\n100,1\n200,1\n']
  async function getText(url) {
    const base = model.site + model.view
    if (url === base+'plan.json') return JSON.stringify(plan)
    if (url === base+'a.csv') return csv[0]
    if (url === base+'b.csv') return csv[1]
    throw new Error('Unrecognised URL: ' + url)
  }
  return {plan, csv, getText}
}

test('geo counts inventory across files and derives footprint including a shifted origin', async () => {
  const {plan, getText} = fixture()
  assert.deepEqual(await geo(model, getText), {parts:3, scale:50000, steps:2, cm:[3.2,2.4]})
  plan.massstab = {meter_pro_noppe:180,meter_pro_platte:72}
  assert.equal((await geo(model, getText)).scale, 22500)
})
for (const [name,mutate] of Object.entries({
  'exaggerated terrain':({plan})=>plan.massstab.meter_pro_platte=64,
  'duplicated step':({plan})=>plan.pages[1].s=1,
  'zero width':({plan})=>plan.pages[0].items[0][3]=0,
  'wrong ID despite right total':({csv})=>csv[0]=csv[0].replace('100,1','200,1'),
  'short shipment':({csv})=>csv[1]=csv[1].replace('200,1',''),
  'duplicate line':({csv})=>csv[0]+='100,1\n',
  'missing CSV':({csv})=>csv[0]='<html>not found</html>'
})) {
  test('geo rejects ' + name, async () => {
    const f = fixture()
    mutate(f)
    await assert.rejects(geo(model, f.getText))
  })
}

test('geo accepts a dedicated plan path independent of localized viewer URLs', async () => {
  const {getText} = fixture()
  const m = {...model, view:['?lang=de#modell','?lang=en#modell'], plan:'modell/1x/plan.json'}
  assert.equal((await geo(m,getText)).scale, 50000)
})
