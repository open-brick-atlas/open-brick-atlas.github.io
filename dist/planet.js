// Orthographic brick globe. The same projection positions the HTML links.
// Draw on demand so the globe can be explored on devices without WebGL.
const Planet = (() => {
  const rad = Math.PI/180, {sin,cos,sqrt,PI,min,max,round}=Math;
  const pitch=PI/coast.length, size=1.088;
  const home=[-48,27];
  function basis([lon,lat]){
    const a=cos(lat*rad), b=sin(lat*rad);
    return (u,v,r=1)=>{
      const x=u-lon*rad, z=cos(x)*cos(v), y=sin(v);
      const X=sin(x)*cos(v), Y=a*y-b*z;
      return [r*(X*cos(.16)+Y*sin(.16)),r*(-X*sin(.16)+Y*cos(.16)),r*(a*z+b*y)];
    }
  }
  function project(view,lon,lat){
    const [x,y,z]=basis(view)(lon*rad,lat*rad,1.043/size);
    return [(1+x)*50,(1-y)*50,z];
  }
  const colors=[
    [[26,117,193],[25,121,199],[27,117,194],[32,129,205],[28,119,197]],
    [[49,161,205],[39,147,204],[42,155,204]],
    [[106,172,78],[118,180,77],[142,187,78],[93,162,70],[109,178,65]],
    [[61,149,87],[57,139,73],[71,157,72],[78,150,72]],
    [[230,188,119],[236,200,132],[233,192,114]],
    [[236,241,245],[245,246,248],[225,237,246]]
  ];
  const tiles=[];
  let seed=127;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for (const [j,line] of coast.entries()){
    const n=line.length;
    for(let i=0;i<n;){
      const k=+line[i], len=1+Math.floor(random()*2.75);
      let w=1;
      while(w<len && line[i+w]===line[i])w++;
      const color=colors[k][Math.floor(random()*colors[k].length)];
      const h=k<2?0:k===5?.63:.54;
      tiles.push({i,j,n,w,color,r:1+h*pitch});i+=w;
    }
  }
  function render(side,view,draft=false){
    const points=basis(view), S=side*.5/size, C=side/2;
    const pixels=new Uint8ClampedArray(side*side*4);
    const depth=new Float32Array(side*side);
    const xyz=(u,v,r)=>{
      const p=points(u,v,r);
      return [C+p[0]*S,C-p[1]*S,p[2]];
    };
    function face(a,b,c,red,green,blue){
      const x=b[0]-a[0],y=b[1]-a[1],X=c[0]-a[0],Y=c[1]-a[1];
      const det=x*Y-y*X;
      if(Math.abs(det)<.00001)return;
      const rx=1/det, z=b[2]-a[2], Z=c[2]-a[2];
      const dx=(z*Y-y*Z)*rx,dy=(x*Z-z*X)*rx;
      const left=Math.ceil(min(a[0],b[0],c[0])),right=Math.floor(max(a[0],b[0],c[0]));
      const up=Math.ceil(min(a[1],b[1],c[1])),down=Math.floor(max(a[1],b[1],c[1]));
      const sign=det<0?-1:1, e1=Y*sign,e2=-y*sign,m1=-X*sign,m2=x*sign,area=det*sign+.00001;
      for(let row=up;row<=down;row++){
        const off=row-a[1], start=left-a[0];
        let f=e1*start+m1*off,g=e2*start+m2*off,h=a[2]+dx*start+dy*off;
        for(let l=left,index=row*side+l;l<=right;l++,index++,f+=e1,g+=e2,h+=dx){
          if(f<-.00001||g<-.00001||f+g>area||depth[index]>=h)continue;
          depth[index]=h;
          const p=index*4;
          pixels[p]=red;pixels[p+1]=green;pixels[p+2]=blue;pixels[p+3]=255;
        }
      }
    }
    function quad(a,b,c,d,clr,l,s=0){
      const r=clr[0]*l+s,g=clr[1]*l+s,bv=clr[2]*l+s;
      face(a,b,c,r,g,bv);face(a,c,d,r,g,bv);
    }
    const rings=draft?6:16;
    const circle=Array.from({length:rings+1},(_,i)=>[cos(i*2*PI/rings),sin(i*2*PI/rings)]);
    for(const {i,j,n,w,color,r} of tiles){
      const step=2*PI/n, v=PI/2-pitch*(j+.5), lo=i*step-PI;
      if(points(lo+step*w/2,v)[2]<-.15)continue;
      for(let t=0;t<w;t++){
        const u=lo+(t+.5)*step, [x,y,z]=points(u,v);
        if(z<-.085)continue;
        const dot=-.46*x+.68*y+.57*z;
        const spec=max(0,-.262*x+.39*y+.884*z)**40;
        const level=.52+.55*max(dot,0)+.10*max(0,z);
        const sheen=spec*51+Math.pow(1-max(z,0),4)*29;
        const q=(U,V,R)=>xyz(u+step*U,v+pitch*V,R);
        const edges=(m,h)=>[q(t?-.5:-.5+m,-.5+m,h),q(t+1<w?.5:.5-m,-.5+m,h),q(t+1<w?.5:.5-m,.5-m,h),q(t?-.5:-.5+m,.5-m,h)];
        const body=edges(0,r-pitch*.035);
        const top=edges(.036,r);
        const base=edges(0,.944);
        for(let k=0;k<4;k++){
          if(k===1&&t+1<w||k===3&&t)continue;
          const l=(k+1)%4;
          quad(base[k],base[l],body[l],body[k],color,level*(k<2?.53:.73),sheen*.36);
          quad(body[k],body[l],top[l],top[k],color,level*(k<2?.65:1.04),sheen+(k<2?0:24));
        }
        quad(top[0],top[1],top[2],top[3],color,level,sheen);
        if(z<-.024)continue;
        const east=points(u+PI/2,0),north=points(u,v+PI/2);
        const lx=-.46*east[0]+.68*east[1]+.57*east[2], ly=-.46*north[0]+.68*north[1]+.57*north[2];
        const from=(a,b,h)=>[C+S*(x*r+pitch*(a*east[0]+b*north[0]+h*x)),C-S*(y*r+pitch*(a*east[1]+b*north[1]+h*y)),z*r+pitch*(a*east[2]+b*north[2]+h*z)];
        const center=from(0,0,.225), shade=from(0,0,.006);
        let last,low,lastDrop;
        for(let m=0;m<=rings;m++){
          const [a,b]=circle[m], hi=from(a*.29,b*.29,.225);
          const bottom=from(a*.30,b*.30,0);
          const drop=from(a*.36-lx*.124,b*.36-ly*.124,.006);
          if(m){
            const lighting=a*lx+b*ly;
            const sh=level*.68;
            face(shade,lastDrop,drop,color[0]*sh,color[1]*sh,color[2]*sh);
            const bright=level*.58+max(0,lighting)*.41;
            quad(bottom,low,last,hi,color,bright,sheen*.6+max(0,lighting)**8*49);
            const l=level*1.04, s=sheen+7;
            face(center,last,hi,color[0]*l+s,color[1]*l+s,color[2]*l+s);
          }
          last=hi;low=bottom;lastDrop=drop;
        }
      }
    }
    return pixels;
  }
  return {render,project,home};
})();
