import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const $=id=>document.getElementById(id);
const initial=$("initial"),increase=$("increase"),rows=$("rows"),color=$("color");
const scene=new THREE.Scene();scene.background=new THREE.Color("#eaf2f7");
const camera=new THREE.PerspectiveCamera(38,1,.1,100);camera.position.set(0,5.8,9.5);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;$("scene").appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x71869a,2));
const key=new THREE.DirectionalLight(0xffffff,2.2);key.position.set(4,7,5);scene.add(key);
const fill=new THREE.DirectionalLight(0xb8dfff,.8);fill.position.set(-5,2,-4);scene.add(fill);
const group=new THREE.Group();scene.add(group);
const ground=new THREE.GridHelper(10,20,0xc4d6e2,0xd7e3eb);ground.position.y=-1.15;scene.add(ground);
let drag=false,lastX=0,lastY=0,zoom=1;
const sceneEl=$("scene");
sceneEl.addEventListener("pointerdown",e=>{drag=true;lastX=e.clientX;lastY=e.clientY;sceneEl.setPointerCapture(e.pointerId)});
sceneEl.addEventListener("pointermove",e=>{if(!drag)return;group.rotation.y+=(e.clientX-lastX)*.009;group.rotation.x+=(e.clientY-lastY)*.007;group.rotation.x=Math.max(-.9,Math.min(.9,group.rotation.x));lastX=e.clientX;lastY=e.clientY});
sceneEl.addEventListener("pointerup",()=>drag=false);sceneEl.addEventListener("pointercancel",()=>drag=false);
sceneEl.addEventListener("wheel",e=>{e.preventDefault();zoom=Math.max(.65,Math.min(1.8,zoom+e.deltaY*.001));camera.position.set(0,5.8/zoom,9.5/zoom);camera.lookAt(0,0,0)},{passive:false});
let mesh=null,wire=null,stitches=null,counts=[];
function calc(){
 const p0=+initial.value,rate=+increase.value/100,n=+rows.value;
 counts=[];let total=0,prev=p0;
 for(let i=0;i<=n;i++){let p=Math.max(1,Math.round(p0*Math.pow(1+rate,i)));counts.push({row:i,points:p,added:i?p-prev:0});total+=p;prev=p;}
 $("initialOut").textContent=p0;$("increaseOut").textContent=`${Math.round(rate*100)}%`;$("rowsOut").textContent=n;
 $("lastCount").textContent=counts[n].points.toLocaleString("pt-BR");$("totalCount").textContent=total.toLocaleString("pt-BR");$("growth").textContent=`${((counts[n].points/p0-1)*100).toFixed(0)}%`;
 $("tableRows").innerHTML=counts.map(r=>`<tr><td>${r.row||"Base"}</td><td>${r.points.toLocaleString("pt-BR")}</td><td>${r.row?(r.added>=0?"+":"")+r.added:"—"}</td></tr>`).join("");
 $("recipeText").textContent=`Inicie com ${p0} pontos. Trabalhe ${n} carreiras, usando como referência um aumento médio de ${Math.round(rate*100)}% por carreira. A estimativa para a carreira ${n} é de ${counts[n].points} pontos. Distribua os aumentos uniformemente ao redor da carreira e ajuste conforme a tensão do seu crochê.`;
 buildSurface();
}
function buildSurface(){
 if(mesh){group.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();}
 if(wire){group.remove(wire);wire.geometry.dispose();wire.material.dispose();}
 if(stitches){group.remove(stitches);stitches.geometry.dispose();stitches.material.dispose();}
 const n=counts.length-1,segments=220,radial= Math.max(35,n*12);
 const positions=[],indices=[],uvs=[];
 const maxPoints=counts[n].points;
 for(let i=0;i<=radial;i++){
  const t=i/radial, row=Math.min(n,Math.max(0,Math.round(t*n))), p=counts[row].points;
  const base=.22+1.55*t;
  const amplitude=.025+(.17*t)*(p/counts[0].points);
  for(let j=0;j<=segments;j++){
   const a=j/segments*Math.PI*2;
   const waves=Math.sin(a*Math.min(p,100)/2)*amplitude;
   const r=base+waves;
   const y=.12+1.18*t + .10*Math.cos(a*5)*t + .05*Math.sin(a*11)*t;
   positions.push(r*Math.cos(a),y,r*Math.sin(a));uvs.push(j/segments,t);
  }
 }
 for(let i=0;i<radial;i++)for(let j=0;j<segments;j++){let a=i*(segments+1)+j,b=a+segments+1;indices.push(a,b,a+1,b,b+1,a+1);}
 const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));geo.setAttribute("uv",new THREE.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();
 const mat=new THREE.MeshStandardMaterial({color:color.value,roughness:.78,metalness:0,side:THREE.DoubleSide});
 mesh=new THREE.Mesh(geo,mat);group.add(mesh);
 const wireGeo=new THREE.WireframeGeometry(geo);wire=new THREE.LineSegments(wireGeo,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.12}));group.add(wire);
 // Small stitch-like beads distributed along each round
 const beadPositions=[];
 counts.forEach((r,i)=>{const t=i/Math.max(1,n),radius=.22+1.55*t,amp=.025+(.17*t)*(r.points/counts[0].points),num=Math.min(r.points,160);
 for(let k=0;k<num;k++){const a=k/num*Math.PI*2,rr=radius+Math.sin(a*Math.min(r.points,100)/2)*amp;beadPositions.push(rr*Math.cos(a),.12+1.18*t+.10*Math.cos(a*5)*t+.05*Math.sin(a*11)*t,rr*Math.sin(a));}});
 const beadGeo=new THREE.BufferGeometry();beadGeo.setAttribute("position",new THREE.Float32BufferAttribute(beadPositions,3));
 stitches=new THREE.Points(beadGeo,new THREE.PointsMaterial({color:0xf8fbff,size:.035,sizeAttenuation:true}));group.add(stitches);
 group.rotation.x=-.42;group.rotation.y=.25;
}
function resize(){const w=sceneEl.clientWidth,h=sceneEl.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
new ResizeObserver(resize).observe(sceneEl);resize();
function animate(){requestAnimationFrame(animate);renderer.render(scene,camera)}animate();
[initial,increase,rows,color].forEach(el=>el.addEventListener("input",calc));
$("reset").addEventListener("click",()=>{initial.value=12;increase.value=25;rows.value=8;color.value="#2878a8";calc()});
$("print").addEventListener("click",()=>window.print());
calc();$("loading").remove();
