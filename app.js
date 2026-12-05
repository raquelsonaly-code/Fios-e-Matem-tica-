import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js';
import { mergeGeometries } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/BufferGeometryUtils.js';
const sceneEl=document.querySelector('#scene');
const scene=new THREE.Scene(); scene.background=new THREE.Color('#eaf3f9');
const camera=new THREE.PerspectiveCamera(34,1,.1,100); camera.position.set(5.4,5.4,7.8);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false}); renderer.setPixelRatio(Math.min(devicePixelRatio,1.7)); renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.15; sceneEl.appendChild(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement); controls.enableDamping=true; controls.target.set(0,1.35,0); controls.minDistance=3; controls.maxDistance=15;
scene.add(new THREE.HemisphereLight(0xffffff,0x8da2b1,2.0)); const key=new THREE.DirectionalLight(0xffffff,2.4); key.position.set(-4,8,6); scene.add(key); const fill=new THREE.DirectionalLight(0xc8e5ff,1.1);fill.position.set(5,3,-5);scene.add(fill);
const floor=new THREE.Mesh(new THREE.CircleGeometry(5,64),new THREE.MeshStandardMaterial({color:0xe4eef5,roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.18;scene.add(floor);
let yarnGroup=new THREE.Group();scene.add(yarnGroup);let currentGeometries=[];
const $=id=>document.getElementById(id);
function stitchPath(theta,r,z,width,height,phase){
 // A raised, rounded V-shaped strand: the visible top loops of a single crochet stitch.
 const pts=[[-.50,0,0],[-.43,.015,.30],[-.28,.035,.78],[0,.045,1],[.28,.035,.78],[.43,.015,.30],[.50,0,0]];
 const c=Math.cos(theta),s=Math.sin(theta);const tang=[-s,0,c],rad=[c,0,s];
 const vec=p=>new THREE.Vector3(rad[0]*(r+p[1]*.20)+tang[0]*p[0]*width,z+p[2]*height,rad[2]*(r+p[1]*.20)+tang[2]*p[0]*width);
 const curve=new THREE.CatmullRomCurve3(pts.map(vec));return new THREE.TubeGeometry(curve,9,.035,6,false);
}
function makeModel(){
 while(yarnGroup.children.length){const o=yarnGroup.children.pop();o.geometry?.dispose();o.material?.dispose();}
 const initial=+$('initial').value,growth=+$('growth').value/100,rows=+$('rows').value,color=$('yarn').value;
 const yarnMat=new THREE.MeshStandardMaterial({color,roughness:.88,metalness:0});
 const pieces=[];let count=initial,total=0,table='';
 // lower neck, then an outward-growing hyperbolic flounce; increases create the ruffled rim.
 for(let row=0;row<rows;row++){
   if(row>0) count=Math.max(count,Math.round(count*(1+growth)));
   total+=count;const flareStart=Math.max(3,Math.floor(rows*.23));
   const t=Math.max(0,row-flareStart+1);const base=.34+Math.min(row,flareStart)*.018;
   const radius= row<flareStart ? base : .40+t*(.105+growth*.12);
   const ruffle=row<flareStart?.012:Math.min(.20,.018+t*.009)*(growth/.18);
   const z=row*.105;
   for(let i=0;i<count;i++){
     const theta=(i/count)*Math.PI*2;
     const wave=Math.sin(theta*7+row*.23);
     const rr=radius+ruffle*wave;
     const zz=z+(row>=flareStart?ruffle*.34*Math.cos(theta*7+row*.23):0);
     const w=Math.min(.19,(Math.PI*2*rr/count)*.88);
     const geo=stitchPath(theta,rr,zz,w,.105,0);pieces.push(geo);
   }
   table+=`<tr><td>${row+1}</td><td>${count}</td><td>${row?count-Math.round(count/(1+growth)):0}</td></tr>`;
 }
 // Merge the individual yarn strands into one draw call for smoother performance on phones.
 const merged=mergeGeometries(pieces,false);pieces.forEach(g=>g.dispose());
 if(merged){const mesh=new THREE.Mesh(merged,yarnMat);yarnGroup.add(mesh);}
 // subtle inner fabric body gives the crochet fabric a continuous silhouette beneath the loops.
 const bodyMat=new THREE.MeshStandardMaterial({color,roughness:1,side:THREE.DoubleSide});
 const verts=[],indices=[];let count2=initial;
 const flareStart=Math.max(3,Math.floor(rows*.23));
 for(let row=0;row<rows;row++){
  if(row>0)count2=Math.max(count2,Math.round(count2*(1+growth)));
  const t=Math.max(0,row-flareStart+1),radius=row<flareStart?.34+row*.018:.40+t*(.105+growth*.12),ruffle=row<flareStart?.008:Math.min(.18,.016+t*.008)*(growth/.18),z=row*.105;
  for(let i=0;i<=count2;i++){const a=i/count2*Math.PI*2,rr=radius+ruffle*Math.sin(a*7+row*.23);verts.push(Math.cos(a)*rr,z+ (row>=flareStart?ruffle*.34*Math.cos(a*7+row*.23):0),Math.sin(a)*rr);}
 }
 // body is deliberately translucent so the individual yarn loops remain the visual focus.
 const bodyGeo=new THREE.BufferGeometry();bodyGeo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
 const pos=bodyGeo.attributes.position;for(let r=0;r<rows-1;r++){const aCount=(r===0?initial:Math.max(initial,Math.round(initial*Math.pow(1+growth,r))));const bCount=(r+1===0?initial:Math.max(initial,Math.round(initial*Math.pow(1+growth,r+1))));/* surface is a visual backing, omitted where row counts differ */}
 bodyGeo.computeVertexNormals();
 // Lightweight backing mesh is omitted to avoid hiding stitch detail.
 yarnGroup.rotation.y=0; yarnGroup.position.y=-rows*.052;
 $('lastCount').textContent=count.toLocaleString('pt-BR');$('totalCount').textContent=total.toLocaleString('pt-BR');$('growthTotal').textContent=`${Math.round((count/initial-1)*100)}%`;$('rowsTable').innerHTML=table;
 $('loading').style.display='none';
}
function resize(){const w=sceneEl.clientWidth,h=sceneEl.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)}new ResizeObserver(resize).observe(sceneEl);resize();
['initial','growth','rows','yarn'].forEach(id=>$(id).addEventListener('input',()=>{ $('initialOut').textContent=$('initial').value;$('growthOut').textContent=$('growth').value+'%';$('rowsOut').textContent=$('rows').value;makeModel();}));
$('reset').onclick=()=>{camera.position.set(5.4,5.4,7.8);controls.target.set(0,1.35,0);controls.update();};
$('save').onclick=()=>window.print();
makeModel();function animate(){requestAnimationFrame(animate);controls.update();renderer.render(scene,camera);}animate();
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
