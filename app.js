import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js';
import { mergeGeometries } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/BufferGeometryUtils.js';

// Fios & Matemática 1.4 — cada ponto é uma pequena laçada de fio tubular.
const sceneEl=document.querySelector('#scene');
const scene=new THREE.Scene(); scene.background=new THREE.Color('#eaf3f9');
const camera=new THREE.PerspectiveCamera(34,1,.1,100); camera.position.set(5.8,5.8,7.8);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false}); renderer.setPixelRatio(Math.min(devicePixelRatio,1.6)); renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.18; sceneEl.appendChild(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement); controls.enableDamping=true; controls.target.set(0,.8,0); controls.minDistance=2.2; controls.maxDistance=18;
scene.add(new THREE.HemisphereLight(0xffffff,0x8da2b1,2.1));
const key=new THREE.DirectionalLight(0xffffff,2.6); key.position.set(-4,8,6); scene.add(key);
const fill=new THREE.DirectionalLight(0xc8e5ff,1.2); fill.position.set(5,3,-5); scene.add(fill);
const floor=new THREE.Mesh(new THREE.CircleGeometry(7,72),new THREE.MeshStandardMaterial({color:0xe4eef5,roughness:1})); floor.rotation.x=-Math.PI/2; floor.position.y=-.12; scene.add(floor);
const yarnGroup=new THREE.Group(); scene.add(yarnGroup);
const $=id=>document.getElementById(id);

// Traça uma laçada elevada semelhante ao topo em “V” de um ponto baixo.
// O tubo possui seção circular e iluminação para dar volume ao fio.
function makeSingleCrochetStitch(theta,r,z,width,height,ruffle,materialRadius){
  const c=Math.cos(theta),s=Math.sin(theta);
  const tangent=new THREE.Vector3(-s,0,c);
  const radial=new THREE.Vector3(c,0,s);
  const center=new THREE.Vector3(c*r,z,s*r);
  const local=[
    [-.52,0,0],[-.48,.012,.24],[-.39,.018,.62],[-.25,.025,.91],
    [-.10,.032,1.02],[0,.036,.96],[.10,.032,1.02],[.25,.025,.91],
    [.39,.018,.62],[.48,.012,.24],[.52,0,0]
  ];
  const points=local.map(([u,v,h])=>{
    const p=center.clone().addScaledVector(tangent,u*width).addScaledVector(radial,v*width*.35);
    p.y+=h*height;
    return p;
  });
  const curve=new THREE.CatmullRomCurve3(points,false,'centripetal');
  return new THREE.TubeGeometry(curve,14,materialRadius,7,false);
}

function makeModel(){
  while(yarnGroup.children.length){const obj=yarnGroup.children.pop();obj.geometry?.dispose();obj.material?.dispose();}
  const initial=+$('initial').value, growth=+$('growth').value/100, rows=+$('rows').value, color=$('yarn').value;
  const yarnMat=new THREE.MeshStandardMaterial({color,roughness:.78,metalness:0});
  const geometries=[]; let count=initial,total=0,table='';
  const pitch=.115; // distância média entre pontos na carreira
  let maxRadius=0;
  for(let row=0;row<rows;row++){
    if(row>0) count=Math.max(count,Math.round(count*(1+growth)));
    total+=count;
    const radius=Math.max(.22,(count*pitch)/(Math.PI*2));
    maxRadius=Math.max(maxRadius,radius);
    // O aumento de pontos gera excesso de comprimento; a ondulação representa a formação de babados.
    const excess=Math.max(0,growth-.08);
    const waveAmp=row<2?.006:Math.min(.14,.012+row*.004+excess*.24);
    const waveCount=Math.max(5,Math.round(Math.sqrt(count)*1.55));
    const z=row*.082;
    const stitchWidth=Math.min(.145,(2*Math.PI*radius/count)*.90);
    const stitchHeight=.105;
    // Mantém a geometria leve em configurações extremas, sem alterar a contagem matemática.
    const stride=Math.max(1,Math.ceil(count/650));
    for(let i=0;i<count;i+=stride){
      const theta=(i/count)*Math.PI*2;
      const wave=Math.sin(theta*waveCount+row*.20);
      const rr=radius+waveAmp*wave;
      const zz=z+waveAmp*.20*Math.cos(theta*waveCount+row*.20);
      geometries.push(makeSingleCrochetStitch(theta,rr,zz,stitchWidth,stitchHeight,0,.022));
    }
    const increases=row===0?0:count-Math.round(count/(1+growth));
    table+=`<tr><td>${row+1}</td><td>${count.toLocaleString('pt-BR')}</td><td>${increases.toLocaleString('pt-BR')}</td></tr>`;
  }
  const merged=mergeGeometries(geometries,false); geometries.forEach(g=>g.dispose());
  if(merged){merged.computeVertexNormals(); yarnGroup.add(new THREE.Mesh(merged,yarnMat));}
  // Um fio fino em espiral na base ajuda a leitura da continuidade entre carreiras.
  const basePoints=[]; const baseRadius=Math.max(.22,initial*pitch/(Math.PI*2));
  for(let i=0;i<=240;i++){const a=i/240*Math.PI*2;basePoints.push(new THREE.Vector3(Math.cos(a)*baseRadius,0,Math.sin(a)*baseRadius));}
  const baseCurve=new THREE.CatmullRomCurve3(basePoints); const baseGeo=new THREE.TubeGeometry(baseCurve,240,.018,6,false);
  yarnGroup.add(new THREE.Mesh(baseGeo,new THREE.MeshStandardMaterial({color,roughness:.8})));
  yarnGroup.position.y=-((rows-1)*.082)*.48;
  $('lastCount').textContent=count.toLocaleString('pt-BR');
  $('totalCount').textContent=total.toLocaleString('pt-BR');
  $('growthTotal').textContent=`${Math.round((count/initial-1)*100)}%`;
  $('rowsTable').innerHTML=table;
  $('loading').style.display='none';
  controls.target.set(0,Math.max(.2,(rows-1)*.082*.15),0);
}
function resize(){const w=sceneEl.clientWidth,h=sceneEl.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
new ResizeObserver(resize).observe(sceneEl); resize();
['initial','growth','rows','yarn'].forEach(id=>$(id).addEventListener('input',()=>{
  $('initialOut').textContent=$('initial').value; $('growthOut').textContent=$('growth').value+'%'; $('rowsOut').textContent=$('rows').value; makeModel();
}));
$('reset').onclick=()=>{camera.position.set(5.8,5.8,7.8);controls.target.set(0,.8,0);controls.update();};
$('save').onclick=()=>window.print();
makeModel();
function animate(){requestAnimationFrame(animate);controls.update();renderer.render(scene,camera);} animate();
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
