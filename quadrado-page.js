import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { makeGrannyRecipe, renderChart, buildGranny3D } from './quadrado.js';
const $=s=>document.querySelector(s); const mount=$('#square3d');
let scene,camera,renderer,controls,model;
function init(){
 scene=new THREE.Scene();scene.background=new THREE.Color('#e6e5dc');
 camera=new THREE.PerspectiveCamera(38,1,.1,100);camera.position.set(0,3.8,5.8);
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;mount.append(renderer.domElement);
 controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.target.set(0,.22,0);
 scene.add(new THREE.HemisphereLight(0xfff8e9,0x8b9185,2));const key=new THREE.DirectionalLight(0xfff1dc,3);key.position.set(-3,7,5);key.castShadow=true;scene.add(key);const fill=new THREE.DirectionalLight(0xffffff,1.3);fill.position.set(5,3,-4);scene.add(fill);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(30,30),new THREE.MeshStandardMaterial({color:'#e6e5dc',roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.12;floor.receiveShadow=true;scene.add(floor);
 const resize=()=>{const w=mount.clientWidth||320,h=mount.clientHeight||290;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)};new ResizeObserver(resize).observe(mount);resize();
 const animate=()=>{requestAnimationFrame(animate);controls.update();renderer.render(scene,camera)};animate();
}
function update(){if(!scene)return;const recipe=makeGrannyRecipe($('#sqRounds').value,$('#sqCluster').value,$('#sqChain').value);if(model){scene.remove(model);model.traverse(o=>{o.geometry?.dispose();if(o.material&&!Array.isArray(o.material))o.material.dispose()})}model=buildGranny3D(scene,recipe,$('#sqColor').value,.055);const extent=recipe.rounds*.38;model.scale.setScalar(Math.min(1.3,2.4/Math.max(1,extent)));camera.position.set(0,Math.max(3.2,extent*1.4),Math.max(4.8,extent*2.4));controls.target.set(0,.2,0);controls.update();renderChart($('#squareChart'),recipe);$('#sqRoundsStat').textContent=recipe.rounds;$('#sqClustersStat').textContent=recipe.rows.slice(1).reduce((n,x)=>n+x.clusters,0);$('#sqPointsStat').textContent=recipe.rows.reduce((n,x)=>n+x.stitchCount,0);$('#sqRecipeText').textContent=recipe.rows.map(x=>`Carreira ${x.number}: ${x.note}.`).join('\n');}
init();$('#sqBuild').addEventListener('click',update);['sqRounds','sqCluster','sqChain','sqColor'].forEach(id=>$('#'+id).addEventListener('change',update));$('#sqExport').addEventListener('click',()=>{const svg=$('#squareChart').cloneNode(true),blob=new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}),url=URL.createObjectURL(blob),w=window.open('','_blank');if(w){w.document.write(`<img src="${url}" style="max-width:100%">`);w.document.close();w.print()}});update();
