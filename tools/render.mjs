import fs from 'node:fs'
import vm from 'node:vm'
const planet=vm.runInThisContext(['land.js','planet.js'].map(x=>fs.readFileSync('dist/'+x,'utf8')).join('\n')+'\nPlanet')
for(const d of [360,400,1200]){
 console.time('render-'+d)
 const p=planet.render(d,planet.home,d<500)
 console.timeEnd('render-'+d)
 if(d===1200)fs.writeFileSync(process.argv[2],p)
}
