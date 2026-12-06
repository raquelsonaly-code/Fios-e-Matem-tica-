import * as THREE from 'three';

// Granny-square v1: a single recipe model feeds both the chart and 3D renderer.
export const SYMBOLS = {
  ch: { label: 'Correntinha', short: 'corr.', glyph: '○' },
  sl: { label: 'Ponto baixíssimo', short: 'pbx.', glyph: '●' },
  sc: { label: 'Ponto baixo', short: 'pb.', glyph: '+' },
  hdc:{ label: 'Meio ponto alto', short: 'mpa.', glyph: 'T' },
  dc: { label: 'Ponto alto', short: 'pa.', glyph: 'T̶' },
  tr: { label: 'Ponto alto duplo', short: 'pad.', glyph: 'T̶̶' }
};

export function makeGrannyRecipe(rounds=4, cluster=3, chainSpace=2) {
  rounds = Math.max(1, Math.min(8, Number(rounds)||4));
  cluster = Math.max(2, Math.min(5, Number(cluster)||3));
  chainSpace = Math.max(1, Math.min(4, Number(chainSpace)||2));
  const rows=[];
  // Foundation: four chain sides with four corner spaces, represented explicitly.
  rows.push({number:1, kind:'foundation', instructions:[
    {type:'ch', count:4, group:'anel', note:'4 corr. fechadas com 1 pbx. formando um anel'}
  ], stitchCount:4, note:'Anel central de correntinhas'});
  for(let r=2;r<=rounds;r++){
    const clusters=4*(r-1);
    const instructions=[];
    for(let i=0;i<clusters;i++){
      instructions.push({type:'dc',count:cluster,group:'leque',note:`grupo de ${cluster} pontos altos`});
      instructions.push({type:'ch',count:chainSpace,group:'espaço',note:`espaço de ${chainSpace} correntinhas`});
    }
    rows.push({number:r,kind:'round',instructions,stitchCount:clusters*(cluster+chainSpace),clusters,note:`${clusters} grupos de ${cluster} pontos altos e espaços de ${chainSpace} corr.`});
  }
  return {name:'Quadrado clássico de granny',rounds,cluster,chainSpace,rows};
}

function svgEl(name, attrs={}) { const e=document.createElementNS('http://www.w3.org/2000/svg',name); for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v); return e; }
export function renderChart(svg, recipe, activeRound=0) {
  const pad=34, unit=29, max=recipe.rounds, size=pad*2+(max*2+2)*unit;
  svg.setAttribute('viewBox',`0 0 ${size} ${size}`); svg.replaceChildren();
  svg.append(svgEl('rect',{x:0,y:0,width:size,height:size,rx:18,fill:'#fbfaf6'}));
  const center=size/2;
  // Concentric square courses; each course contains symbol marks and explicit corners.
  for(let r=1;r<=max;r++){
    const half=(r+0.35)*unit/1.15, left=center-half, top=center-half, side=2*half;
    const g=svgEl('g',{'data-round':r,opacity:activeRound&&activeRound!==r?'.28':'1'});
    g.append(svgEl('rect',{x:left,y:top,width:side,height:side,fill:'none',stroke:'#c9d0c5','stroke-width':1.1,'stroke-dasharray':'3 4'}));
    if(r===1){
      g.append(svgEl('circle',{cx:center,cy:center,r:unit*.58,fill:'none',stroke:'#28584c','stroke-width':4}));
      g.append(svgEl('text',{x:center,y:center+5,'text-anchor':'middle','font-size':16,fill:'#28584c'})).textContent='○';
    } else {
      const n=4*(r-1), perSide=n/4;
      for(let sideIndex=0;sideIndex<4;sideIndex++){
        for(let i=0;i<perSide;i++){
          const t=(i+0.5)/perSide;
          let x,y;
          if(sideIndex===0){x=left+t*side;y=top+unit*.42;}
          if(sideIndex===1){x=left+side-unit*.42;y=top+t*side;}
          if(sideIndex===2){x=left+(1-t)*side;y=top+side-unit*.42;}
          if(sideIndex===3){x=left+unit*.42;y=top+(1-t)*side;}
          const text=svgEl('text',{x,y,'text-anchor':'middle','dominant-baseline':'middle','font-size':Math.max(12,unit*.72), 'font-weight':'700',fill:'#28584c'});
          text.textContent='T'; g.append(text);
          for(let j=0;j<recipe.cluster-1;j++){
            const dot=svgEl('circle',{cx:x+(j-(recipe.cluster-2)/2)*5,cy:y+7,r:1.2,fill:'#28584c'});g.append(dot);
          }
        }
      }
      // corner chain spaces, visually emphasized
      for(const [x,y] of [[left,top],[left+side,top],[left+side,top+side],[left,top+side]]){
        g.append(svgEl('circle',{cx:x,cy:y,r:unit*.22,fill:'#fffefa',stroke:'#b66b91','stroke-width':2}));
        const c=svgEl('text',{x,y:y+4,'text-anchor':'middle','font-size':10,fill:'#7e4261'});c.textContent='○';g.append(c);
      }
    }
    svg.append(g);
  }
  const title=svgEl('text',{x:size/2,y:20,'text-anchor':'middle','font-size':12,'font-weight':'700',fill:'#526057'});title.textContent='GRÁFICO ESQUEMÁTICO • CARREIRAS DO CENTRO PARA FORA';svg.append(title);
}

function tube(points, radius, material, parent, segments=28) {
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),false,'centripetal');
  const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,segments,radius,8,false),material);
  mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function loopPoints(cx,cy,cz,rx,ry,phase=0){
  const p=[];for(let i=0;i<=32;i++){const a=phase+i/32*Math.PI*2;p.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry,cz]);}return p;
}
export function buildGranny3D(scene, recipe, color='#d8c8a8', thickness=0.065) {
  const group=new THREE.Group();
  const mat=new THREE.MeshStandardMaterial({color,roughness:.92,metalness:0});
  const accent=new THREE.MeshStandardMaterial({color,roughness:.85});
  const r=recipe.rounds, step=.33, h=.17, rad=thickness;
  // Central chain ring, made from interlocking loops, not isolated rods.
  for(let i=0;i<4;i++)tube(loopPoints(0,0,0,.16,.09,i*Math.PI/2),rad,mat,group,42);
  // Each round is a continuous square path with clustered stitch posts and top V loops.
  for(let round=2;round<=r+1;round++){
    const half=(round-1)*step;
    for(let side=0;side<4;side++){
      for(let k=0;k<round-1;k++){
        const t=(k+.5)/(round-1), x=side===0?-half+2*half*t:side===1?half:side===2?half-2*half*t:-half;
        const z=side===0?-half:side===1?-half+2*half*t:side===2?half:half-2*half*t;
        // chain-space foundation loop below stitch group
        const cornerLift=(k===0||k===round-2)?h*.2:0;
        for(let s=0;s<recipe.cluster;s++){
          const dx=(s-(recipe.cluster-1)/2)*.075;
          const baseY=(round-2)*h;
          const pts=[[x+dx*.8,baseY-.03,z],[x+dx,baseY+h*.22,z+.045],[x+dx*.85,baseY+h*.72,z+.07],[x+dx*.25,baseY+h,z+.03],[x-dx*.25,baseY+h,z-.03],[x-dx*.8,baseY+h*.72,z-.07],[x-dx,baseY+h*.22,z-.045],[x-dx*.8,baseY-.03,z]];
          tube(pts,rad,mat,group,48);
          // front-facing top V: the recognisable stitch head
          tube([[x+dx*.65,baseY+h*.82,z+.075],[x+dx*.25,baseY+h*1.02,z+.105],[x,baseY+h*.91,z+.11]],rad*.82,accent,group,20);
          tube([[x,baseY+h*.91,z+.11],[x-dx*.25,baseY+h*1.02,z+.105],[x-dx*.65,baseY+h*.82,z+.075]],rad*.82,accent,group,20);
        }
        // Chain gap connector between clusters
        tube([[x+.10, (round-2)*h+h*.18,z],[x+.14,(round-2)*h+h*.12,z+.05],[x+.18,(round-2)*h+h*.18,z]],rad*.8,mat,group,14);
      }
    }
    // Corner chain arches visually join adjacent sides
    const y=(round-2)*h+h*.1;
    for(const [sx,sz] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      tube([[sx*half,y,sz*half],[sx*(half+.08),y+.04,sz*(half+.08)],[sx*half,y,sz*half]],rad*.9,mat,group,18);
    }
  }
  // Slightly raised textile surface orientation
  group.rotation.x=-.12;
  scene.add(group);
  return group;
}
