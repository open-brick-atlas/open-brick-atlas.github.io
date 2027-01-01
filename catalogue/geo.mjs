import assert from 'node:assert/strict'

// Plans and inventories come from the same published project. No data from
// an unpublished branch or the previous catalogue are used for the metrics.
export async function geo(m, getText) {
  const relative = path => {
    const url = new URL(path, m.site)
    assert(url.href.startsWith(m.site), m.id + ': URL outside project')
    return url.href
  }
  assert((m.plan ? typeof m.plan === 'string' : typeof m.view === 'string') && Array.isArray(m.lists) && m.lists.length, m.id)
  const files = [relative(m.plan ?? (m.view + 'plan.json')), ...m.lists.map(relative)]
  assert.equal(new Set(files).size, files.length, m.id + ': repeated inventory')
  const [source, ...lists] = await Promise.all(files.map(url => getText(url)))
  const {pages, parts: catalog, massstab} = JSON.parse(source)
  const {meter_pro_noppe: pitch, meter_pro_platte: rise} = massstab
  const scale = pitch * 125 // 8 mm pitch, 3.2 mm plate thickness
  assert(Number.isFinite(pitch) && Number.isSafeInteger(scale) && scale > 0, m.id + ': scale')
  assert.equal(rise, scale * 32 / 10000, m.id + ': elevation must be 1×')
  assert(Array.isArray(pages) && pages.length, m.id + ': no steps')

  // Track both ends. Ibiza's bounding box starts at x=3, not at the origin.
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, parts = 0
  const required = new Map()
  for (const [i, page] of pages.entries()) {
    assert(page.s === i + 1 && Array.isArray(page.items) && page.items.length, m.id + ': step ' + (i + 1))
    for (const item of page.items) {
      const [id, x, y, w, d, z] = item
      assert(Array.isArray(item) && item.length === 6 && Object.hasOwn(catalog, id) &&
        [x, y, w, d, z, x+w, y+d].every(Number.isSafeInteger) && w > 0 && d > 0 && z > 0,
        m.id + ': invalid placement at step ' + page.s)
      x0 = Math.min(x0, x); x1 = Math.max(x1, x+w)
      y0 = Math.min(y0, y); y1 = Math.max(y1, y+d)
      required.set(id, (required.get(id) ?? 0) + 1)
      parts++
    }
  }

  // An ID can occur in both Vancouver lists but only once per file.
  for (const [i, text] of lists.entries()) {
    const [header, ...rows] = text.trim().split(/\r?\n/)
    const file = files[i+1]
    assert.equal(header, 'elementId,quantity', file)
    assert(rows.length, file + ': empty inventory')
    const seen = new Set()
    for (const row of rows) {
      const [id, n] = row.split(',')
      assert(/^\d+,[1-9]\d*$/.test(row) && !seen.has(id) && required.get(id) >= Number(n),
        file + ': invalid or surplus item ' + row)
      required.set(id, required.get(id) - Number(n))
      seen.add(id)
    }
  }
  for (const [id, missing] of required) assert.equal(missing, 0, m.id + ': missing element ' + id)
  return {parts, scale, steps: pages.length, cm: [(x1-x0)*8/10, (y1-y0)*8/10]}
}
