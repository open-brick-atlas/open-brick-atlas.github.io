// The catalogue is created from verified Pages data by catalogue/build.mjs.
const models=catalogue.models;
function nearby(items) {
  // Angular distance keeps groups stable while the globe turns, including
  // across the date line. The catalogue itself always lists each model.
  const groups=[],d=Math.PI/180;
  function close([x,y],[a,b]){
    return Math.sin((y-b)*d/2)**2+Math.cos(y*d)*Math.cos(b*d)*Math.sin((x-a)*d/2)**2<Math.sin(3.5*d)**2;
  }
  for(const m of items){
    let group=groups.find(g=>g.every(other=>close(other.coord,m.coord)));
    if(!group){group=[];groups.push(group)}
    group.push(m);
  }
  return groups.map(members=>{
    const first=members[0],region=first.region;
    const label=region&&members.every(m=>m.region?.[0]===region[0])?region:null;
    return {members,coord:first.coord,label};
  });
}
