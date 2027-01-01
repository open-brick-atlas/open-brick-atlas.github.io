// Natural Earth country polygons from QGIS, rasterized at 6 samples/degree.
// gdal_rasterize -burn 1 -ot Byte -init 0 -te -180 -90 180 90 -ts 2160 1080 -l countries -of ENVI /usr/share/qgis/resources/data/world_map.gpkg land.bin
import {readFileSync,writeFileSync} from "node:fs"
const data=readFileSync(process.argv[2])
const N=54, rows=[]
for(let j=0;j<N;j++){
  const lat=90-180*(j+.5)/N
  const n=Math.max(4,Math.round(2*N*Math.cos(lat*Math.PI/180)))
  const set=[]
  for(let i=0;i<n;i++){
    const lon=(i+.5)*360/n-180
    let l=0,total=0
    for(let y=Math.round(j*1080/N);y<Math.round((j+1)*1080/N);y++){
      for(let x=Math.round(i*2160/n);x<Math.round((i+1)*2160/n);x++){
        l+=data[y*2160+x];total++
      }
    }
    const land=l/total>.38
    const ice=lat< -62||lat>72||lat>60&&lon> -57&&lon< -20
    const sand=(lat>14&&lat<33&&lon> -17&&lon<64)||(lat> -32&&lat< -19&&lon>115&&lon<146)
    set.push(land?(ice?5:sand?4:Math.abs(lat)>48||Math.abs(lat)<12?3:2):0)
  }
  rows.push(set)
}
const adj=(i,j,n)=>{const a=rows[j];return a&&a[Math.floor((i+.5)*a.length/n+a.length)%a.length]>1}
for(const [j,row] of rows.entries()){
  const n=row.length
  for(let i=0;i<n;i++)if(!row[i]&&(adj(i-1,j,n)||adj(i+1,j,n)||adj(i,j-1,n)||adj(i,j+1,n)))row[i]=1
}
writeFileSync("dist/land.js","// Natural Earth · schematic land and sea · north to south\nconst coast = "+JSON.stringify(rows.map(r=>r.join('')),null,2)+";\n")
