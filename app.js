import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const $ = id => document.getElementById(id);
const initial = $("initial"), increase = $("increase"), rows = $("rows"), color = $("color");
const sceneEl = $("scene");
const scene = new THREE.Scene();
scene.background = new THREE.Color("#eaf2f7");
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
camera.position.set(0, 3.2, 8.6);
camera.lookAt(0, 0, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
sceneEl.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff, 0x7a8994, 2.1));
const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(4, 7, 6); scene.add(key);
const fill = new THREE.DirectionalLight(0xc4e4ff, 1.0); fill.position.set(-5, 1, -4); scene.add(fill);
const group = new THREE.Group(); scene.add(group);
const floor = new THREE.Mesh(new THREE.CircleGeometry(3.2, 64), new THREE.MeshBasicMaterial({ color: 0xe4eef5 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -1.55; scene.add(floor);

let drag = false, lastX = 0, lastY = 0, zoom = 1, counts = [], stitchMeshes = [];
sceneEl.addEventListener("pointerdown", e => { drag = true; lastX = e.clientX; lastY = e.clientY; sceneEl.setPointerCapture(e.pointerId); });
sceneEl.addEventListener("pointermove", e => { if (!drag) return; group.rotation.y += (e.clientX-lastX)*.008; group.rotation.x += (e.clientY-lastY)*.006; group.rotation.x = Math.max(-.7, Math.min(.7, group.rotation.x)); lastX=e.clientX; lastY=e.clientY; });
sceneEl.addEventListener("pointerup", () => drag=false);
sceneEl.addEventListener("pointercancel", () => drag=false);
sceneEl.addEventListener("wheel", e => { e.preventDefault(); zoom=Math.max(.72,Math.min(1.65,zoom+e.deltaY*.001)); camera.position.set(0,3.2/zoom,8.6/zoom); camera.lookAt(0,0,0); }, { passive:false });

function clearModel(){
  for(const obj of [...group.children]){ group.remove(obj); if(obj.geometry)obj.geometry.dispose(); if(obj.material){ if(Array.isArray(obj.material))obj.material.forEach(m=>m.dispose()); else obj.material.dispose(); }}
  stitchMeshes=[];
}
function surfacePoint(t,a,extra=0){
  const radius=.48+1.30*Math.pow(t,1.18);
  const r=radius+extra;
  const y=-1.22+2.44*t;
  return new THREE.Vector3(r*Math.cos(a),y,r*Math.sin(a));
}
function buildModel(){
  clearModel();
  const n=counts.length-1, maxDisplay=150;
  const baseColor=new THREE.Color(color.value);
  // Soft fabric-like backing, shaped as a flared hyperbolic surface.
  const positions=[],indices=[]; const around=160, vertical=Math.max(40,n*8);
  for(let i=0;i<=vertical;i++){
    const t=i/vertical;
    for(let j=0;j<=around;j++){
      const a=j/around*Math.PI*2, p=surfacePoint(t,a);
      positions.push(p.x,p.y,p.z);
    }
  }
  for(let i=0;i<vertical;i++)for(let j=0;j<around;j++){
    const a=i*(around+1)+j,b=a+around+1; indices.push(a,b,a+1,b,b+1,a+1);
  }
  const fabricGeo=new THREE.BufferGeometry(); fabricGeo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3)); fabricGeo.setIndex(indices); fabricGeo.computeVertexNormals();
  const fabricMat=new THREE.MeshStandardMaterial({color:baseColor,roughness:1,side:THREE.DoubleSide});
  const fabric=new THREE.Mesh(fabricGeo,fabricMat); fabric.material.color.multiplyScalar(.72); group.add(fabric);

  // Each stitch is represented by a raised, rounded yarn loop. Instancing keeps it smooth on phones.
  const loopGeo=new THREE.TorusGeometry(.047,.014,6,10);
  const stemGeo=new THREE.CylinderGeometry(.012,.014,.105,6,1);
  const total=counts.reduce((sum,r)=>sum+Math.min(r.points,maxDisplay),0);
  const loops=new THREE.InstancedMesh(loopGeo,new THREE.MeshStandardMaterial({color:baseColor,roughness:.88}),total);
  const stems=new THREE.InstancedMesh(stemGeo,new THREE.MeshStandardMaterial({color:baseColor.clone().multiplyScalar(.82),roughness:.95}),total);
  const dummy=new THREE.Object3D(); let index=0;
  counts.forEach((row,rowIndex)=>{
    const t=(rowIndex+.45)/Math.max(1,n+.5), shown=Math.min(row.points,maxDisplay);
    const phase=(rowIndex%2)*.5;
    for(let k=0;k<shown;k++){
      const a=(k+phase)/shown*Math.PI*2;
      const p=surfacePoint(t,a,.026);
      const tangent=new THREE.Vector3(-Math.sin(a),0,Math.cos(a));
      const normal=new THREE.Vector3(Math.cos(a),0,Math.sin(a));
      // Loop plane faces outward and slightly upward, like the visible V of a single crochet stitch.
      dummy.position.copy(p); dummy.position.y+=.015;
      dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),normal);
      dummy.rotateX(Math.PI/2); dummy.scale.set(1,1.12,1); dummy.updateMatrix(); loops.setMatrixAt(index,dummy.matrix);
      const stemPos=p.clone().add(new THREE.Vector3(0,-.055,0)); dummy.position.copy(stemPos);
      dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(Math.cos(a),.12,Math.sin(a)).normalize());
      dummy.scale.set(1,1,1); dummy.updateMatrix(); stems.setMatrixAt(index,dummy.matrix);
      index++;
    }
  });
  loops.count=index; stems.count=index; loops.instanceMatrix.needsUpdate=true; stems.instanceMatrix.needsUpdate=true;
  group.add(loops,stems); stitchMeshes=[loops,stems];
  group.rotation.set(-.12,.22,0);
}
function calc(){
  const p0=+initial.value, rate=+increase.value/100, n=+rows.value;
  counts=[]; let total=0,prev=p0;
  for(let i=0;i<=n;i++){const p=Math.max(1,Math.round(p0*Math.pow(1+rate,i)));counts.push({row:i,points:p,added:i?p-prev:0});total+=p;prev=p;}
  $("initialOut").textContent=p0; $("increaseOut").textContent=`${Math.round(rate*100)}%`; $("rowsOut").textContent=n;
  $("lastCount").textContent=counts[n].points.toLocaleString("pt-BR"); $("totalCount").textContent=total.toLocaleString("pt-BR"); $("growth").textContent=`${((counts[n].points/p0-1)*100).toFixed(0)}%`;
  $("tableRows").innerHTML=counts.map(r=>`<tr><td>${r.row||"Base"}</td><td>${r.points.toLocaleString("pt-BR")}</td><td>${r.row?(r.added>=0?"+":"")+r.added:"—"}</td></tr>`).join("");
  $("recipeText").textContent=`Inicie com ${p0} pontos baixos. Trabalhe ${n} carreiras, usando como referência um aumento médio de ${Math.round(rate*100)}% por carreira. A estimativa para a carreira ${n} é de ${counts[n].points} pontos. Distribua os aumentos uniformemente ao redor da carreira e ajuste conforme a tensão do seu crochê.`;
  buildModel();
}
function resize(){const w=sceneEl.clientWidth,h=sceneEl.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
new ResizeObserver(resize).observe(sceneEl); resize();
function animate(){requestAnimationFrame(animate);renderer.render(scene,camera);} animate();
[initial,increase,rows,color].forEach(el=>el.addEventListener("input",calc));
$("reset").addEventListener("click",()=>{initial.value=12;increase.value=25;rows.value=8;color.value="#2878a8";zoom=1;camera.position.set(0,3.2,8.6);camera.lookAt(0,0,0);calc();});
$("print").addEventListener("click",()=>window.print());
calc(); $("loading").remove();
