import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const wrap = document.querySelector('#canvasWrap');
const loading = document.querySelector('#loading');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#e9e8df');
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
camera.position.set(0, 5.8, 9.5);
const renderer = new THREE.WebGLRenderer({antialias:true, alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
wrap.prepend(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, .5, 0);
controls.minDistance = 3;
controls.maxDistance = 18;
scene.add(new THREE.HemisphereLight(0xfff8e9, 0x8b9185, 2.0));
const key = new THREE.DirectionalLight(0xfff1dc, 3.0); key.position.set(-4, 8, 6); key.castShadow = true; scene.add(key);
const fill = new THREE.DirectionalLight(0xffffff, 1.2); fill.position.set(5, 4, -5); scene.add(fill);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(200,200), new THREE.MeshStandardMaterial({color:'#e9e8df',roughness:1})); floor.rotation.x=-Math.PI/2; floor.position.y=-.48; floor.receiveShadow=true; scene.add(floor);
let yarnGroup = new THREE.Group(); scene.add(yarnGroup);
let currentMode = 'livre';
const $ = s => document.querySelector(s);

function resize(){ const w=wrap.clientWidth,h=wrap.clientHeight; camera.aspect=w/h; camera.updateProjectionMatrix(); renderer.setSize(w,h,false); }
new ResizeObserver(resize).observe(wrap); resize();

function yarnMaterial(hex){ return new THREE.MeshStandardMaterial({color:hex, roughness:.88, metalness:0, bumpScale:.025}); }
function addStrand(points, radius, material, group, tubular=36){
  const curve = new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)), false, 'centripetal');
  const geometry = new THREE.TubeGeometry(curve, tubular, radius, 8, false);
  const mesh = new THREE.Mesh(geometry, material); mesh.castShadow=true; mesh.receiveShadow=true; group.add(mesh); return mesh;
}
function ellipseLoop(cx, y, cz, rx, rz, start=0, end=Math.PI*2, steps=22){
  const pts=[]; for(let i=0;i<=steps;i++){const a=start+(end-start)*i/steps;pts.push([cx+Math.cos(a)*rx,y+Math.sin(a)*rz,cz]);} return pts;
}
function makeChain(count, radius, material, group){
  const spacing=radius*4.5, total=(count-1)*spacing;
  for(let i=0;i<count;i++){
    const x=i*spacing-total/2;
    const loop=ellipseLoop(x,0,0,radius*2.15,radius*1.25,0,Math.PI*2,26);
    addStrand(loop,radius,material,group,48);
    if(i>0){const prev=x-spacing;addStrand([[prev+radius*.9,0,radius*.45],[x-radius*.9,0,-radius*.45]],radius*.92,material,group,12);}
  }
}
function makeFabric(stitches, rows, type, radius, material, group){
  const heights={single:1.15,half:1.55,double:2.05};
  const h=heights[type]||1.15, spacing=radius*4.25, rowGap=radius*5.4;
  const total=(stitches-1)*spacing;
  // Foundation chain: visible interlocking oval loops under the first row.
  for(let i=0;i<stitches;i++){
    const x=i*spacing-total/2;
    const base=ellipseLoop(x,-.12,0,radius*1.95,radius*1.05,0,Math.PI*2,24);
    addStrand(base,radius,material,group,42);
  }
  for(let r=0;r<rows;r++){
    const y=r*rowGap;
    for(let i=0;i<stitches;i++){
      const x=i*spacing-total/2;
      const z=(i%2===0?-.04:.04)+(r%2)*.025;
      const pts=[
        [x-spacing*.28,y-rowGap*.48,z],
        [x-spacing*.34,y-rowGap*.22,z+radius*.65],
        [x-spacing*.20,y+h*.22,z+radius*.9],
        [x-spacing*.06,y+h*.72,z+radius*.55],
        [x+spacing*.12,y+h,z],
        [x+spacing*.34,y+h*.86,z-radius*.62],
        [x+spacing*.31,y+h*.42,z-radius*.9],
        [x+spacing*.12,y+h*.12,z-radius*.65],
        [x-spacing*.12,y+h*.12,z+radius*.7],
        [x-spacing*.27,y+h*.48,z+radius*.85]
      ];
      addStrand(pts,radius,material,group,64);
      // Two top loops form the recognizable V texture between neighboring stitches.
      const topY=y+h*.86;
      addStrand([[x-spacing*.35,topY,z+radius*.72],[x-spacing*.13,topY+radius*.38,z+radius*.9],[x,topY+radius*.12,z+radius*.95]],radius*.88,material,group,28);
      addStrand([[x,topY+radius*.12,z+radius*.95],[x+spacing*.16,topY+radius*.38,z+radius*.9],[x+spacing*.36,topY,z+radius*.72]],radius*.88,material,group,28);
      // Short inter-row connector, keeping the fabric visually continuous.
      if(i<stitches-1) addStrand([[x+spacing*.22,y+h*.1,z-radius*.7],[x+spacing*.5,y+rowGap*.1,z-radius*.3]],radius*.82,material,group,16);
    }
  }
}
function build(){
  const type=$('#stitchType').value;
  const color=$('#yarnColor').value;
  const yarnLevel=Number($('#yarnSize').value);
  const radius=.025+yarnLevel*.004;
  let stitches, rows;
  if(currentMode==='medidas'){
    const width=Math.max(5,Number($('#diameter').value)||18), gauge=Math.max(4,Number($('#gauge').value)||18);
    stitches=Math.max(4,Math.min(48,Math.round(width*gauge/10)));
    rows=Math.max(1,Math.min(20,Number($('#measureRows').value)||6));
    $('#stitches').value=stitches; $('#rows').value=rows; $('#stitchesOut').textContent=stitches; $('#rowsOut').textContent=rows;
  }else{stitches=Number($('#stitches').value);rows=Number($('#rows').value);}
  scene.remove(yarnGroup); yarnGroup.traverse(o=>{if(o.geometry)o.geometry.dispose();}); yarnGroup=new THREE.Group(); scene.add(yarnGroup);
  const mat=yarnMaterial(color);
  if(type==='chain') makeChain(stitches*rows,radius,mat,yarnGroup); else makeFabric(stitches,rows,type,radius,mat,yarnGroup);
  yarnGroup.rotation.x=-.10;
  const scale=Math.max(1,(stitches*radius*4.25)/3.8);
  yarnGroup.scale.setScalar(Math.min(1.6,3.8/scale));
  controls.target.set(0,Math.max(.1,rows*radius*2.2),0); camera.position.set(0,5.8,Math.max(8,stitches*radius*1.8)); controls.update();
  updateMath(stitches,rows,type);
  $('#colorName').textContent=color.toUpperCase();
  $('#yarnOut').textContent=['Fina','Leve','Média','Grossa','Extra grossa'][yarnLevel-1];
}
function updateMath(stitches,rows,type){
  const total=type==='chain'?stitches*rows:stitches*rows;
  const seq=Array.from({length:rows},()=>stitches).join(', ');
  const gauge=Number($('#gauge').value)||18;
  const width=currentMode==='medidas'?Number($('#diameter').value)||18:stitches/gauge*10;
  $('#totalStitches').textContent=total.toLocaleString('pt-BR');
  $('#sequence').textContent=seq;
  $('#estimatedWidth').textContent=width.toFixed(1).replace('.',',')+' cm';
  $('#formulaTitle').textContent='Quantidade total de pontos';
  $('#formulaText').textContent='T = pontos por carreira × número de carreiras';
  $('#formulaResult').textContent=`T = ${stitches} × ${rows} = ${total}`;
}
$('#buildBtn').addEventListener('click',build);
$('#stitches').addEventListener('input',e=>$('#stitchesOut').textContent=e.target.value);
$('#rows').addEventListener('input',e=>$('#rowsOut').textContent=e.target.value);
$('#yarnSize').addEventListener('input',e=>$('#yarnOut').textContent=['Fina','Leve','Média','Grossa','Extra grossa'][Number(e.target.value)-1]);
$('#yarnColor').addEventListener('input',e=>$('#colorName').textContent=e.target.value.toUpperCase());
document.querySelectorAll('.segment').forEach(btn=>btn.addEventListener('click',()=>{
  currentMode=btn.dataset.mode; document.querySelectorAll('.segment').forEach(b=>b.classList.toggle('active',b===btn));
  $('#freeFields').classList.toggle('hidden',currentMode!=='livre'); $('#measureFields').classList.toggle('hidden',currentMode!=='medidas'); build();
}));
$('#resetView').addEventListener('click',()=>{camera.position.set(0,5.8,9.5);controls.target.set(0,.5,0);controls.update();});
$('#topView').addEventListener('click',()=>{camera.position.set(0,12,.01);controls.target.set(0,.5,0);controls.update();});
function animate(){requestAnimationFrame(animate);controls.update();renderer.render(scene,camera);} animate();
loading.remove();
build();
