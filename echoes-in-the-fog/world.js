import {createCPU} from './software.js';
import * as T from './three.js';
export const pi=Math.PI, tau=pi*2, {sin,cos,max,min,abs,sqrt,atan2,pow,exp}=Math,clamp=(x,a,b)=>max(a,min(b,x)),mix=(a,b,k)=>a+(b-a)*k,delta=(a,b)=>atan2(sin(b-a),cos(b-a));
export const sites=[
 {x:-55,z:86,r:34,dx:-31,dz:117,name:'西岸电台',job:'修复中断的广播',sign:'51.6'},
 {x:112,z:-19,r:36,dx:78,dz:5,name:'南屿音库',job:'比对三卷母带',sign:'13.4'},
 {x:9,z:-177,r:39,dx:22,dz:-134,name:'北塔灯室',job:'还原今晚的真相',sign:'92.2'}
];
export const memories=[[-1,155],[42,67],[26,-62]];
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const up=V(0,1,0);
let seed=30106;
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296), rr=(a,b)=>mix(a,b,rand()),pick=arr=>arr[Math.floor(rand()*arr.length)];
const group=(parent,x=0,y=0,z=0)=>{let o=new T.Group();parent.add(o);o.position.set(x,y,z);return o};
let meshCache={},materials=[],lights=[],spinners=[],obstacles=[],isles=[],bobs=[],flags=[],birds,boat,scene,cam,rend,world,scenery,water,skydome,spray,rain,beam,refTarget,mirror,menuAt;
const geoM=(k,f)=>meshCache[k]||(meshCache[k]=f());
const boxGeo=geoM('box',()=>new T.BoxGeometry()), rockGeo=geoM('rock',()=>new T.DodecahedronGeometry(1,0)),icoGeo=geoM('ico',()=>new T.IcosahedronGeometry(1,0));
const std=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}),lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
const temp=new T.Object3D(), tmpV=V(),c0=new T.Color();
class Batch{
 constructor(p){this.parent=p;this.parts=[{p:[],c:[]},{p:[],c:[]}]}
 obj(geo,x,y,z,w,h,d,col,rotX=0,rotY=0,rotZ=0,unlit=false,q=null,shade=0){
  let {p,c}=this.parts[+unlit];temp.position.set(x,y,z);temp.scale.set(w,h,d);if(q)temp.quaternion.copy(q);else temp.rotation.set(rotX,rotY,rotZ,'YXZ');temp.updateMatrix();
  const a=geo.attributes.position,index=geo.index;c0.set(col);
  for(let i=0,n=index?index.count:a.count;i<n;i++){let j=index?index.array[i]:i;tmpV.fromBufferAttribute(a,j);let s=shade?clamp(1+tmpV.y*shade,.28,1.35):1;tmpV.applyMatrix4(temp.matrix);p.push(tmpV.x,tmpV.y,tmpV.z);c.push(c0.r*s,c0.g*s,c0.b*s)}
 }
 box(x,y,z,w,h,d,col,rx=0,ry=0,rz=0,il=false){this.obj(boxGeo,x,y,z,w,h,d,col,rx,ry,rz,il)}
 cyl(x,y,z,top,bot,h,col,n=10,rx=0,rz=0,il=false){let k=top/bot;this.obj(geoM('c'+k+':'+n,()=>new T.CylinderGeometry(k,1,1,n)),x,y,z,bot,h,bot,col,rx,0,rz,il,null,.22)}
 rock(x,y,z,w,h,d,col,ico=false){this.obj(ico?icoGeo:rockGeo,x,y,z,w,h,d,col,rr(-.28,.28),rr(-pi,pi),rr(-.2,.2),false,null,.55)}
 rod(a,b,r,col,n=6,il=false){let p=V(...a),v=V(...b).sub(p);p.addScaledVector(v,.5);this.obj(geoM('rod'+n,()=>new T.CylinderGeometry(1,1,1,n)),p.x,p.y,p.z,r,v.length(),r,col,0,0,0,il,new T.Quaternion().setFromUnitVectors(up,v.normalize()))}
 hoop(x,y,z,r,t,col,ry=0,rx=0){this.obj(geoM('t'+t/r,()=>new T.TorusGeometry(1,t/r,6,20)),x,y,z,r,r,r,col,rx,ry)}
 tri(a,b,d,col,il=false){let {p,c}=this.parts[+il];p.push(...a,...b,...d);c0.set(col);for(let i=0;i<3;i++)c.push(c0.r,c0.g,c0.b)}
 quad(a,b,c,d,col,il=false){this.tri(a,b,c,col,il);this.tri(c,d,a,col,il)}
 finish(){this.parts.forEach(({p,c},index)=>{if(!p.length)return;let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();let mesh=new T.Mesh(g,index?lit:std);this.parent.add(mesh)})}
}
function glow(parent,x,y,z,scale,color,strength=.6,star=false){
 let key='glow'+star,tex=meshCache[key];if(!tex){let canvas=document.createElement('canvas');canvas.width=canvas.height=128;let c=canvas.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);
 [[0,1],[.06,.86],[.16,.42],[.35,.16],[.65,.045],[1,0]].forEach(([x,y])=>g.addColorStop(x,'rgba(255,255,255,'+y+')'));c.fillStyle=g;c.fillRect(0,0,128,128);
 if(star){c.save();c.translate(64,64);for(let j=0;j<4;j++){c.rotate(pi/2);c.fillStyle='rgba(255,255,255,.4)';c.beginPath();c.moveTo(0,-1.6);c.lineTo(j%2?57:30,0);c.lineTo(0,1.6);c.fill()}c.restore()}tex=meshCache[key]=new T.CanvasTexture(canvas)}
 let sp=new T.Sprite(new T.SpriteMaterial({map:tex,color,opacity:strength,depthWrite:false,transparent:true,blending:T.AdditiveBlending,fog:false}));sp.position.set(x,y,z);sp.scale.setScalar(scale);parent.add(sp);lights.push({sp,strength,scale});return sp
}
function pine(b,x,y,z,h){
 b.cyl(x,y+h*.19,z,h*.024,h*.049,h*.4,0x473e43,5);
 const color=pick([0x19424b,0x1c514e,0x254450,0x24635a,0x13333e,0x215155]);
 for(let j=0;j<3;j++)b.cyl(x,y+h*(.39+j*.195),z,0,h*(.238-j*.047),h*(.49-j*.024),color,6);
}
const warm=0xffb350,bulb=0xffe497,red=0xce3824,iron=0x203043,white=0xf3edda,wood=0x8c5b3c;
function house(b,x,y,z,s,roof=0x89312d){
 let w=s*1.28,h=.83*s,d=s*.95;
 b.box(x,y+h/2,z,w,h,d,pick([0xe9bb82,0xa04e36,0xdac497,0x69858a,0x91524a]));
 for(let sign of [-1,1]){
 b.tri([x-w*.5,y+h,z+sign*d/2],[x+w*.5,y+h,z+sign*d/2],[x,y+h*1.52,z+sign*d/2],0xc79c73);
 b.box(x+sign*w*.26,y+h*1.24,z,w*.68,s*.095,d*1.25,roof,0,0,-sign*.604);
 b.box(x,y+h*.39,z+sign*(d*.5+.01),s*.246,h*.78,.06,iron);
 for(let sx of [-1,1]){
 let cx=x+w*.314*sx; b.box(cx,y+h*.54,z+sign*(d*.5+.025),s*.255,h*.41,.07,iron);
 b.box(cx,y+h*.54,z+sign*(d*.5+.076),s*.204,h*.34,.05,rand()<.84?warm:0x814f31,0,0,0,true);
 b.box(cx,y+h*.54,z+sign*(d*.5+.123),.055,h*.34,.03,iron);
 b.box(x+sign*(w*.5+.01),y+h*.58,z+sx*d*.22,.08,h*.31,s*.21,bulb,0,0,0,true)
 }}
 b.box(x+w*.32,y+h*1.28,z-.09*s,.15*s,.75*h,.17*s,0x503d43);
}
function tower(b,x,y,z,h){
 let w=h*.075;for(let a of [-1,1])for(let d of [-1,1]){
 b.rod([x+a*w,y,z+d*w],[x+a*.21,y+h,z+d*.21],.125,red);
 for(let i=0;i<7;i++){let l=1-i/8,m=l-.125,c=i%2?white:red;b.rod([x+a*w*l,y+i*h/7,z+d*w*l],[x-a*w*m,y+(i+1)*h/7,z+d*w*m],.073,c);b.rod([x+a*w*l,y+i*h/7,z+d*w*l],[x+a*w*m,y+(i+1)*h/7,z-d*w*m],.067,c)}
 }
 b.cyl(x,y+h+1,z,.055,.095,2.5,white);b.cyl(x,y+h+2.35,z,.23,.23,.52,0xff3e18,8,0,0,true);
 glow(scenery,x,y+h+2.38,z,5,0xff1e08,1,true);
}
function windmill(b,x,y,z,h){
 b.cyl(x,y+h*.49,z,1.2,2.18,h,0xe2ddcc);b.cyl(x,y+h+.65,z,0,1.9,2.3,0x924537,8);
 b.box(x,y+h*.78,z+1.45,.65,1.07,.07,warm,0,0,0,true);
 let rot=group(scenery,x,y+h*.91,z+2.18),a=new Batch(rot);spinners.push(rot);
 for(let i=0;i<4;i++){
 let co=cos(i*pi/2),si=sin(i*pi/2);a.box(co*h*.36,si*h*.36,0,h*.75,.16,.19,wood,0,0,i*pi/2);
 a.box(co*h*.46+si*.48,si*h*.46-co*.48,.07,h*.49,.95,.08,0xeac795,0,0,i*pi/2)
 }a.cyl(0,0,.23,.35,.55,.64,red,10,pi/2);a.finish()
}
function lighthouse(b,x,y,z){
 let H=23;
 for(let i=0;i<5;i++){b.cyl(x,y+H*(i+.5)/5,z,3.95-(i+1)*.32,3.95-i*.32,H/5+.03,i%2?0xc94230:0xffecd1,24);
 let a=i*.56-.65;let r=3.83-i*.32;b.box(x+r*sin(a),y+H*(i+.5)/5,z+r*cos(a),.68,1.42,.2,i%3?warm:iron,0,a,0,true)}
 y+=H;b.cyl(x,y,z,3.72,2.44,1.35,iron,24);b.cyl(x,y+.74,z,3.96,3.96,.28,0x9f3e2a,24);b.cyl(x,y+1.16,z,2.33,2.39,.69,iron,24);
 b.cyl(x,y+3,z,2.16,2.16,3.15,bulb,24,0,0,true);
 for(let i=0;i<24;i++){let a=i*tau/24;if(i%3==0)b.cyl(x+2.19*sin(a),y+3,z+2.19*cos(a),.09,.09,3.18,iron,6);
 b.cyl(x+3.76*sin(a),y+1.51,z+3.76*cos(a),.043,.043,1.28,iron,5)}
 for(let h of [1.66,2.17])b.hoop(x,y+h,z,3.77,.071,iron,0,pi/2);
 b.cyl(x,y+4.63,z,2.89,2.86,.37,iron,24);b.cyl(x,y+5.75,z,.27,3.03,2.17,0xc6381c,16);
 b.cyl(x,y+7.64,z,.051,.09,2.45,0x344354);glow(scenery,x,y+3,z,22,0xffab3f,.87,true);glow(scenery,x,y+3,z,7,0xffeeaf,1);
 beam=group(scenery,x,y+3,z);
 let g=new T.CylinderGeometry(1.24,14,152,40,1,true);g.translate(0,-76,0);g.rotateZ(pi/2);
 for(let i=0;i<2;i++){
 let a=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.FrontSide,blending:T.AdditiveBlending,uniforms:{amp:{value:i?.135:.46}},
 vertexShader:'varying float v; varying float side; void main(){v=uv.y;vec4 mv=modelViewMatrix*vec4(position,1.);side=max(0.,dot(normalMatrix*normal,-normalize(mv.xyz)));gl_Position=projectionMatrix*mv;}',
 fragmentShader:'varying float v;varying float side; uniform float amp;void main(){gl_FragColor=vec4(1.,.83,.46,amp*pow(v,1.7)*smoothstep(.0,.8,side));}'}));a.rotation.y=i*pi;a.rotation.z=-.07;beam.add(a)}
}
function island(s,i,b){
 let {x,z,r,dx,dz}=s,h=[6,7,10][i],a=atan2(dx-x,dz-z);
 b.cyl(x,h*.34-1.4,z,r*.78,r,h*.78+3,0x45505c,18);b.cyl(x,h-.2,z,r*.71,r*.85,1.16,0x39594a,17);
 for(let j=0;j<36;j++){
  let t=j*tau/36,dis=r*rr(.75,.86),k=rr(4.6,7.1);
  let px=x+sin(t)*dis,pz=z+cos(t)*dis;
  b.rock(px,h*.23-1,pz,k,rr(.62,1.03)*h,k,pick([0x56616b,0x394d5a,0x384454,0x485464]));
  if(abs(delta(t,a))>.22&&j%3==0)b.rock(x+sin(t)*r*.978,-.1,z+cos(t)*r*.978,rr(2,4),rr(1,3),3,0x334858)
 }
 for(let j=0;j<41;j++){let t=j*2.4,dis=rr(.43,.72)*r,px=x+sin(t)*dis,pz=z+cos(t)*dis;
 if(abs(delta(t,a))<.36||abs(cos(t))<.19)continue;
 pine(b,px,h+.04,pz,rr(3.2,9.7))}
 if(!i){tower(b,x-4,h,z-5,21);house(b,x+3,h+.2,z+6,9);house(b,x-12,h+.2,z+7,5,0x273948);house(b,x+13,h+.2,z-4,5);house(b,x-3,h+.2,z-13,6)}
 if(i===1){windmill(b,x+4,h,z-6,13);windmill(b,x+14,h,z+6,9);house(b,x-7,h,z+3,9,0x314755);house(b,x-4,h,z-12,6)}
 if(i===2){lighthouse(b,x,h,z);house(b,x-12,h+.15,z+9,7);house(b,x+11,h+.15,z+7,5.1,0x424457);house(b,x-14,h,z-5,4.8)}
 // Small timber wharf connected to the high path.
 let pt=(dist,w=0)=>[x+sin(a)*dist+cos(a)*w,z+cos(a)*dist-sin(a)*w],len=Math.hypot(dx-x,dz-z);
 for(let j=0;j<36;j++){let f=j/35,dd=mix(r*.48,len-1.4,f),[xx,zz]=pt(dd),y=mix(h+.65,1.22,min(1,f*1.56));
 b.box(xx,y,zz,5,.23,.94,0x936445,0,a);
 if(j%5===0)for(let k of [-1,1]){let [px,pz]=pt(dd,k*2.46);b.cyl(px,y/2,pz,.18,.24,y+1.55,0x634642,7);
 if(j%10===5){b.cyl(px,y+1.36,pz,.059,.072,2.35,iron,7);b.cyl(px,y+2.52,pz,.19,.22,.51,bulb,8,0,0,true);b.cyl(px,y+2.86,pz,0,.31,.22,iron,7);glow(scenery,px,y+2.53,pz,4.8,0xff9731,.84)}}}
 for(let k of [-1,1]){let [px,pz]=pt(len-8,7.8*k);house(b,px,1.4,pz,4.4,k>0?0x354254:0xb0442a);b.cyl(px,.55,pz,4.3,4.8,1.86,0x394451,9);glow(scenery,px,3.31,pz+2.3,7,0xff9835,.43)}
 obstacles.push([x,z,r+2]);isles.push([x,z,r])
}
function landscape(){
 scenery=group(world);let b=new Batch(scenery);
 sites.forEach((s,i)=>island(s,i,b));
 for(let [x,z,r,h] of [[-145,-54,34,31],[-114,-191,30,22],[143,129,28,17],[196,-126,27,19],[-132,200,31,35],[7,13,13,8],[-80,4,8,6],[100,-109,12,14],[74,93,8,6],[-46,-80,17,15],[-47,184,9,6],[69,217,13,8],[181,34,15,10]]){
  for(let j=0;j<8;j++){let t=j*tau/8,k=j?rr(.41,.69):0; b.rock(x+r*sin(t)*k,-h*.2,z+r*cos(t)*k,r*.69,h*(j?rr(.5,1):1.3),r*.72,pick([0x3c4f5a,0x38455a,0x485063]),true)}
  for(let j=0;j<13;j++){let t=j*tau/13;pine(b,x+r*.32*sin(t),h*rr(.42,.71),z+r*.31*cos(t),rr(4,9))}
  obstacles.push([x,z,r*1.07+1]);isles.push([x,z,r])
 }
 for(let j=0;j<88;j++){let t=j*2.4,r=rr(313,421),h=rr(34,132);b.rock(sin(t)*r,-19,cos(t)*r,rr(50,108),h,rr(43,81),pick([0x444962,0x413f57,0x495569]),true)}
 b.finish();
 for(let j=0;j<3;j++){
 let [ax,az]=j?[sites[j-1].dx,sites[j-1].dz]:[0,211],{dx,dz}=sites[j],a=atan2(dx-ax,dz-az);
 for(let k=1;k<5;k++){let f=k/5,side=k%2?1:-1;buoy(mix(ax,dx,f)+side*cos(a)*8,mix(az,dz,f)-side*sin(a)*8,side>0?0xff5c34:0x36ffd2,j)}
 }
 memories.forEach(([x,z],i)=>buoy(x,z,0x7fdaff,3+i,true));
}
function buoy(x,z,col,idx,special=false){
 let p=group(scenery,x,0,z),b=new Batch(p);bobs.push({p,x,z,idx,special});
 if(special){b.box(0,.37,0,1.56,1,1.12,wood);for(let i of [-1,1])b.box(i*.53,.37,0,.14,1.06,1.2,0x354f62);b.cyl(0,1.28,0,.11,.32,.7,col,6,0,0,true);b.cyl(0,1.96,0,.12,.12,.7,white,6);glow(p,0,1.7,0,6,col,.92,true)}
 else{b.cyl(0,.39,0,.54,.76,.82,red,10);b.cyl(0,.89,0,.35,.49,.29,white);b.cyl(0,1.38,0,.12,.28,.82,red);b.cyl(0,1.94,0,.19,.19,.38,col,8,0,0,true);glow(p,0,1.94,0,4.8,col,.92,true)}
 b.finish();
}
function makeBoat(){
 boat=group(world);let b=new Batch(boat);
 // The hull tapers independently at each strake.
 let lines=[[-5.25,.025,1.78],[-4.35,1.15,1.57],[-3,1.76,1.31],[-1.3,1.94,1.22],[2.9,1.88,1.19],[4.05,1.66,1.22]];
 const pt=(i,s,k)=>{let [z,x,y]=lines[i];return [s*x*[.48,.92,1,1.022,1.022,1][k],[-.78,.34,y-.26,y-.22,y-.075,y][k],z*[.87,.965,.987,1,1,1][k]]};
 for(let s of [-1,1]){
 for(let i=0;i<lines.length-1;i++){
 for(let k=0;k<5;k++)b.quad(pt(i,s,k),pt(i+1,s,k),pt(i+1,s,k+1),pt(i,s,k+1),[0x0e293f,0xe24d27,white,0x12283b,0xffab45][k]);
 if(s===1)b.quad(pt(i,-1,5),pt(i,1,5),pt(i+1,1,5),pt(i+1,-1,5),0x996341);
 const p=pt(i,s,5),q=pt(i+1,s,5);p[1]+=.53;q[1]+=.53;b.rod(pt(i,s,5),p,.036,white);b.rod(p,q,.037,white);
 }
 b.rod([s*1.66,1.22,4.05],[s*1.66,1.76,4.05],.039,white);
 for(let z of [-2.45,-.67,1.68,3.23]){let x=s*(z>3?1.9:2);b.hoop(x,.85,z,.34,.117,0x142033,pi/2);b.rod([x,.96,z],[x*.925,1.72,z-.09],.034,0xe6b17d)}
 }
 for(let k=0;k<5;k++)b.quad(pt(5,1,k),pt(5,-1,k),pt(5,-1,k+1),pt(5,1,k+1),[0x122638,0xc53b25,white,iron,0xf8ae5e][k]);
 b.rod([-1.66,1.76,4.05],[1.66,1.76,4.05],.04,white);
 for(let i=0;i<10;i++)b.box(i*.32-1.46,1.234,2.45,.307,.04,3.04,i%2?0xb77a4b:0xac744f);
 b.box(0,1.67,-.68,2.76,.98,3.74,0xf4e3b8);b.box(0,2.65,-.65,2.65,1.11,3.26,iron);
 for(let s of [-1,1]){
 for(let i=0;i<3;i++){
 b.box(s*1.333,2.67,i*1.03-1.69,.035,.84,.856,i===1?0xffbc49:0xffd788,0,0,0,true);
 b.box((i-1)*.85,2.67,-.65+s*1.635,.714,.84,.032,i===1&&s>0?0x312733:0xffc45b,0,0,0,true);
 b.box(s*1.365,1.89,i*1.04-1.81,.053,.21,.55,iron);
 }
 b.box(s*1.38,2.13,-.65,.15,.13,3.66,0xf9a136);
 b.box(s*.95,1.76,1.217,.54,.64,.13,0xb5723b);b.box(s*1.38,3.54,-.53,.38,.215,.44,iron);
 b.cyl(s*1.38,3.77,-.53,.152,.152,.26,s>0?0x00ffbf:0xff3828,8,0,0,true);glow(boat,s*1.38,3.76,-.53,1.74,s>0?0x40ffaf:0xff2f18,.62);
 glow(boat,s*1.49,2.65,-.62,3.42,0xff8b22,.34);
 b.rod([s*.29,5.47,-.41],[s*1.72,1.29,1.49],.016,iron);
 b.rod([0,5.95,-.44],[s*.16,1.78,-5.08],.014,iron);
 b.rod([s*1.05,3.53,.79],[s*1.22,4.84,.98],.026,iron);
 }
 b.box(0,1.98,1.23,.77,1.5,.13,0x44383a);b.box(0,2.49,1.31,.51,.49,.041,warm,0,0,0,true);
 b.box(0,3.23,-.65,3.11,.17,3.89,white);b.box(0,3.35,-.65,3.23,.17,4,0xe14626);b.box(0,3.46,-.65,2.95,.09,3.8,0xf67a29);
 b.cyl(0,4.99,-.51,.077,.103,3.3,wood,9);b.box(0,5.25,-.52,2.28,.078,.108,white);b.box(0,5.4,-.54,.28,.12,.25,iron);
 b.cyl(0,6.76,-.51,.113,.113,.245,bulb,8,0,0,true);glow(boat,0,6.78,-.51,2.2,0xffe273,.81,true);
 b.box(0,3.73,-1.66,1.1,.45,.67,white);b.box(0,4.071,-1.66,1.5,.154,.25,iron);
 b.cyl(.72,3.98,.62,.237,.25,1.17,iron);b.cyl(.72,4.45,.62,.289,.289,.22,0x365262);
 b.cyl(-.71,3.81,.67,.175,.22,.59,0x283048);
 for(let j=0;j<3;j++)b.hoop(-.72,1.57+j*.078,2.85,.52,.065,0xe3b46f,0,pi/2);
 for(let j=0;j<2;j++) {b.box(.91,1.57+j*.49,2.38,.94,.52,1.06,0x8d532b);for(let i of [-1,1])b.box(.91+i*.33,1.57+j*.49,2.38,.084,.56,1.1,iron)}
 b.box(.04,1.43,3.47,1.054,.37,.59,0x314855);
 b.hoop(0,1.44,4.14,.454,.126,0xef4019);for(let i=0;i<4;i++){let a=tau*i/4+pi/4;b.box(sin(a)*.45,1.44+cos(a)*.45,4.14,.18,.24,.26,white,0,0,-a)}
 for(let s of [-1,1]){b.box(s*1.33,1.36,4.08,.25,.174,.061,0xff7d28,0,0,0,true);glow(boat,s*1.33,1.37,4.14,1.46,0xff6a1d,.68)}
 glow(boat,0,2.68,1.28,3.72,0xff9924,.37);b.finish();
 let flag=group(boat,0,6.44,-.517),f=new Batch(flag);f.tri([0,0,0],[0,-.61,0],[.13,-.4,1.38],0xfe3721);f.tri([0,-.14,.12],[0,-.5,.12],[.082,-.334,.67],0xffcb62);f.finish();flags.push(flag)
}
const terrainShader=`
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
float fbm(vec2 p){return .53*noise(p)+.275*noise(p*2.08+19.)+.137*noise(p*4.16+7.)+.067*noise(p*8.4);}
`;
function sky(){
 skydome=new T.Mesh(new T.SphereGeometry(690,48,30),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 uniforms:{t:{value:0},dawn:{value:0}},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;uniform float t,dawn;${terrainShader}
 void main(){vec3 d=normalize(v);float h=max(.0,d.y);vec3 m=normalize(vec3(-.14,.281,-1.));float r=length(m-d);
 vec3 color=mix(vec3(.989,.602,.408),vec3(.379,.361,.564),smoothstep(-.022,.195,h));
 color=mix(color,vec3(.072,.17,.333),smoothstep(.12,.46,h));color=mix(color,vec3(.016,.048,.148),smoothstep(.32,.79,h));
 color+=vec3(.78,.42,.17)*exp(-4.8*r)+vec3(.73,.61,.45)*exp(-16.*r);
 color+=dawn*vec3(.23,.19,.13)*smoothstep(.03,.4,h);
 vec2 co=d.xz/max(.03,h)*vec2(1.1,2.1)+vec2(.006*t,.43);
 float cloud=fbm(co),body=smoothstep(.45,.735,cloud)*smoothstep(.012,.115,h);
 color=mix(color,mix(vec3(.81,.438,.414),vec3(.105,.174,.302),smoothstep(.015,.37,h+body*.13)),.85*body);
 color+=vec3(.66,.351,.218)*max(0.,smoothstep(.38,.55,cloud)-smoothstep(.52,.62,cloud))*(1.-smoothstep(.08,.32,h))*.72;
 vec2 c=d.xy*330.+d.z*97.;float n=hash(floor(c));
 color+=smoothstep(.18,.41,h)*(.65+.3*sin(3.*t+n*2180.))*step(.989,n)*(1.-smoothstep(.05,.34,length(fract(c)-.5)))*(1.-body*.78);
 color=mix(color,vec3(1.,.962,.797)-.085*fbm(d.xy*93.),1.-smoothstep(.057,.0584,r));color+=vec3(.22,.157,.082)*exp(-20.*abs(r-.057));
 color=mix(vec3(.76,.525,.514),color,smoothstep(-.04,.043,d.y));gl_FragColor=vec4(color,1.);}`}));
 skydome.renderOrder=-4;world.add(skydome);
}
export function wave(x,z,t){return .28*sin(.32*x+.21*z+t*1.55)+.167*sin(.53*z-.165*x-1.88*t)+.085*sin(.75*x+.78*z+2.04*t)+.34*sin(.135*x-.108*z-.84*t)}

function ocean(){
 refTarget=new T.WebGLRenderTarget(640,420,{depthBuffer:true});mirror=new T.PerspectiveCamera();const mat=new T.Matrix4();
 let g=new T.PlaneGeometry(2,2,222,222);g.rotateX(-pi/2);let p=g.attributes.position;
 for(let j=0;j<p.count;j++){let x=p.getX(j),z=p.getZ(j);p.setXYZ(j,x*(44+pow(abs(x),2.38)*436),0,z*(44+pow(abs(z),2.38)*436))}
 water=new T.Mesh(g,new T.ShaderMaterial({uniforms:{t:{value:0},refl:{value:refTarget.texture},reflMat:{value:mat},ship:{value:V()},axis:{value:new T.Vector2()},speed:{value:0},dawn:{value:0}},
 vertexShader:`
 varying vec3 wp;uniform float t;
 void main(){vec4 p=modelMatrix*vec4(position,1.);float x=p.x,z=p.z;
 p.y=.28*sin(.32*x+.21*z+t*1.55)+.167*sin(.53*z-.165*x-1.88*t)+.085*sin(.75*x+.78*z+2.04*t)+.34*sin(.135*x-.108*z-.84*t);
 wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`
 varying vec3 wp;uniform sampler2D refl; uniform mat4 reflMat;uniform float t,speed,dawn;uniform vec3 ship;uniform vec2 axis;
 ${terrainShader}
 void main(){
 vec3 eye=normalize(cameraPosition-wp);float dist=length(cameraPosition-wp);
 vec3 norm=normalize(cross(dFdx(wp),dFdy(wp)));if(norm.y<0.)norm=-norm;
 vec2 flow=wp.xz*vec2(.58,1.72)+vec2(t*.43,-t*.59);
 float ripple=noise(flow)+.45*noise(flow*2.67+vec2(-t,t))-.725;
 vec3 n=normalize(norm+vec3(ripple*.099,.0,ripple*.18));
 float fres=pow(1.-clamp(dot(n,eye),.0,1.),3.);
 vec3 ref=reflect(-eye,n);
 vec4 q=reflMat*vec4(wp.x,0.,wp.z,1.);vec2 uv=q.xy/q.w*.5+.5;
 uv+=vec2(n.x*.13+ripple*.029,n.z*.23+ripple*.067)*(.61+.36*smoothstep(3.,30.,dist));
 vec3 reflected=pow(max(texture2D(refl,clamp(uv,.002,.998)).rgb,vec3(0.)),vec3(.49));
 vec3 col=mix(vec3(.013,.096,.164),vec3(.036,.36,.418),clamp(.39+.54*wp.y+n.z*.91+ripple*.26,.0,1.));
 float face=max(0.,dot(ref,normalize(vec3(-.14,.281,-1.))));
 col=mix(col,reflected,.15+.67*fres);
 col+=vec3(.99,.55,.23)*(.14*pow(face,9.)+.97*pow(face,245.)+1.1*pow(face,1400.));
 col+=vec3(.32,.54,.69)*max(0.,pow(max(0.,dot(ref,normalize(vec3(1.,.32,.37)))),45.))*.37;
 float foam=smoothstep(.68,.96,wp.y+.62*ripple)*.68;vec2 rel=wp.xz-ship.xz;
 float back=-dot(rel,axis);float side=abs(dot(rel,vec2(-axis.y,axis.x)));
 float wake=abs(side-(1.68+back*.29+.43*ripple));foam+=(1.-smoothstep(.13,1.4,wake))*smoothstep(-4.,1.,back)*(1.-smoothstep(2.,22.,back))*(.16+speed)*(.81+ripple);
 for(int i=0;i<3;i++){vec3 loc=i==0?vec3(-55.,86.,34.):i==1?vec3(112.,-19.,36.):vec3(9.,-177.,39.);
 float ds=length(wp.xz-loc.xy)-loc.z;float ring=abs(ds-1.6*wp.y-2.*ripple);foam+=.63*(1.-smoothstep(.38,2.2,ring));}
 col*=1.-.61*exp(-.36*side*side-.063*back*back);
 col=mix(col,vec3(.67,.917,.915),clamp(foam,0.,.96));
 col=mix(col,vec3(.623,.49,.555),1.-exp(-dist*dist*.000017));col+=dawn*vec3(.041,.094,.084);gl_FragColor=vec4(col,1.);}`
 }));water.frustumCulled=false;world.add(water)
}
export const ship={x:0,z:211,yaw:-.315,speed:0,rudder:0,orbit:0,pitch:.335,zoom:1,view:0,auto:false,target:null,menu:true,paused:false,found:[],warn:'',dawn:0};
const mark=V(),focus=V();let time=0,w=0,h=0,px=1,quality=1,fcount=0,camAngle=ship.yaw,transition=0,camFrom=V(),camTo=V(),lastD=0,rv;
export function near(a){return Math.hypot(a.dx-ship.x,a.dz-ship.z)}
export function bearing(a){return atan2(a.dx-ship.x,ship.z-a.dz)}
export function screen(x,y,z){let v=mark.set(x,y,z).project(cam);return [w*(v.x*.5+.5),h*(.5-v.y*.5),v.z<1&&v.z>0]}
export function resize(q=quality){
 quality=q;rend.quality?.(q);w=innerWidth;h=innerHeight;px=min(devicePixelRatio,Math.sqrt([850000,1750000,3600000][q]/w/h),[1,1.45,2][q]);rend.setPixelRatio(px);rend.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();refTarget.setSize(Math.round(w*px*.48),Math.round(h*px*.48))
}
export function depart(){ship.menu=false;camAngle=ship.yaw;transition=0;ship.orbit=0;camFrom.copy(cam.position);camTo.copy(focus)}
export function harbor(){ship.menu=true;ship.auto=false;ship.speed=0;transition=0;ship.dawn=0}
export function drive(dt,k){
 if(ship.menu||ship.paused)return;
 let {x,z,yaw,speed,target}=ship;
 const d=target?near(target):1e4,manual=k.up||k.down||k.right||k.left||k.brake;
 if(manual)ship.auto=false;
 let steering=(+!!k.right)-(+!!k.left),acc=0;ship.warn='';
 if(ship.auto&&target){
  let course=bearing(target);
  for(let [ox,oz,r] of obstacles){
   let dx=ox-x,dz=oz-z,dist=Math.hypot(dx,dz);if(dist>d+1||dist>r+32)continue;
   let dir=atan2(dx,-dz),dif=delta(course,dir),safe=Math.asin(min(.995,(r+5)/dist));if(abs(dif)<safe)course=dir-(dif>=0?1:-1)*(safe+.05)
  }
  let turn=delta(yaw,course);steering=clamp(turn*2.6,-1,1);
  let wish=min(17.5,max(2,(d-7)*.91))*max(.05,cos(turn));acc=clamp((wish-speed)*2.4,-14,8);
  if(d<11.6){ship.auto=false;ship.speed=speed=0;steering=acc=0}
 }else{
  if(k.up)acc=speed<0?12:8.7;
  if(k.down)acc=speed>0?-13:-6.3;
  if(k.brake)acc=-speed*4;
 }
 ship.rudder=mix(ship.rudder,steering,1-exp(-dt*5.3));ship.yaw+=ship.rudder*(.89+min(.33,abs(speed)*.047))*dt;
 let maxSpeed=k.fast?24:18;
 speed+=dt*(acc-speed*(acc===0?.485:.132));speed=clamp(speed,-6,maxSpeed);
 if(abs(speed)<.045)speed=0;
 x+=sin(ship.yaw)*speed*dt;z-=cos(ship.yaw)*speed*dt;
 let limit=Math.hypot(x,z);
 if(limit>269){x=x/limit*268.88;z=z/limit*268.88;speed*=.21;ship.warn='已到达雾区边界，请掉头'}
 for(let [ox,oz,r] of obstacles){
 let dx=x-ox,dz=z-oz,l=Math.hypot(dx,dz);
 if(l<r){x=ox+dx/l*(r+.04);z=oz+dz/l*(r+.04);speed*=-.17;ship.warn='前方浅滩，转舵驶离'}
 }
 ship.x=x;ship.z=z;ship.speed=speed;
}
function extras(){
 let p=group(scenery);birds=[];
 for(let i=0;i<15;i++){let a=group(p),s=rr(.46,.95);a.scale.setScalar(s);let wings=[];
 for(let j of [-1,1]){let w=group(a),b=new Batch(w);b.tri([0,0,.3],[j*.65,.2,-.16],[0,0,-.25],0x213045);b.tri([0,0,.3],[j*.65,.2,-.16],[j*1.3,-.03,.1],0x213045);b.finish();wings.push(w)}
 birds.push({a,wings})}
 let n=380,g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(n*3),3);g.setAttribute('position',pos);spray=new T.Points(g,new T.PointsMaterial({color:0xacf6fa,size:.156,transparent:true,opacity:.76,depthWrite:false}));spray.frustumCulled=false;world.add(spray);spray.userData.life=Array.from({length:n},()=>({age:50}));
 let pRain=[];for(let i=0;i<750;i++){let x=rr(-25,25),z=rr(-25,25),y=rr(-15,15);pRain.push(x,y,z,x+.06,y+.59,z-.05)}
 let m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(pRain,3));rain=new T.LineSegments(m,new T.LineBasicMaterial({color:0xcdeeff,transparent:true,opacity:.19,depthWrite:false}));rain.frustumCulled=false;world.add(rain)
}
function weather(dt,x,y,z,a,v){
 const attr=spray.geometry.attributes.position,life=spray.userData.life,vel=abs(v),co=cos(a),si=sin(a);
 for(let i=0;i<life.length;i++){let p=life[i];p.age+=dt;
 if(p.age>p.len||!p.len){
 let s=rand()<.5?1:-1,front=rand()<.32;let dx=s*rr(front?1.55:.35,1.89),dz=front?rr(-3.5,-1.3):rr(3.9,5.5);
 p.x=x+co*dx-si*dz;p.z=z+si*dx+co*dz;p.y=y+rr(-.13,.23);p.len=rr(.44,1.45);p.speed=rr(1,3.6);p.s=s;p.age=rr(.01,.16);p.co=co;p.si=si;p.front=front}
 let d=p.age*p.speed*p.s,yy=p.front?max(0,p.age*(p.speed*.13*vel-9*p.age)):.04;
 attr.setXYZ(i,p.x+d*p.co,(p.front?mix(p.y,wave(p.x+d*p.co,p.z+d*p.si,time),min(1,p.age*5)):wave(p.x+d*p.co,p.z+d*p.si,time))+.033+yy,p.z+d*p.si)
 }
 attr.needsUpdate=true;spray.material.opacity=clamp((vel-.25)*.083,0,.79);spray.visible=vel>.34;
 let aR=rain.geometry.attributes.position;rain.visible=!ship.menu&&ship.dawn<.5&&quality!==0;
 if(rain.visible){rain.position.copy(cam.position);for(let i=0;i<aR.count;i+=2){let yy=aR.getY(i)-dt*18;if(yy< -15)yy+=30;aR.setY(i,yy);aR.setY(i+1,yy+.59)}aR.needsUpdate=true}
}
export function init(canvas){
 let context=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance',alpha:false});rend=context?new T.WebGLRenderer({canvas,context,antialias:true,alpha:false}):createCPU(canvas);rend.setClearColor?.(0x49334e);cam=new T.PerspectiveCamera(48,innerWidth/innerHeight,.15,890);
 world=new T.Scene();world.fog=new T.FogExp2(0x9a8096,.00585);
 world.add(new T.HemisphereLight(0xe1edff,0x9283a0,1.78));
 let sun=new T.DirectionalLight(0xffd6ac,2.25);sun.position.set(-.62,.61,.35);world.add(sun);
 let rim=new T.DirectionalLight(0xffac77,1.73);rim.position.set(.74,.12,-.5);world.add(rim);
 sky();landscape();makeBoat();ocean();extras();resize();draw(.01)
}
export function draw(dt){
 if(ship.paused&&!ship.menu)dt*=.18;
 time+=dt;fcount++;
 const t=time,port=ship.menu,mobile=w/h<1.02,sx=port?-7:ship.x,sz=port?-80:ship.z,ang=port?1.16+.024*sin(t*.21):ship.yaw,v=port?1.6:ship.speed,
 by=wave(sx,sz,t)+.002;
 let si=sin(ang),co=cos(ang);boat.position.set(sx,by,sz);boat.rotation.order='YXZ';boat.rotation.y=-ang;
 boat.rotation.x=.12*(wave(sx+3*si,sz-3*co,t)-wave(sx-3*si,sz+3*co,t))+.0033*v;
 boat.rotation.z=.204*(wave(sx+co,sz+si,t)-wave(sx-co,sz-si,t))-.0072*ship.rudder*v;
 flags[0].rotation.y=.26+.22*sin(t*5.)+.077*cos(t*10.);
 beam.rotation.y=pi+.23+.34*t;
 spinners.forEach((e,i)=>e.rotation.z=t*.54+i);
 bobs.forEach(({p,x,z,idx,special})=>{p.position.y=wave(x,z,t);p.rotation.z=.16*sin(x+t*1.44);p.visible=!special||!ship.found.includes(idx-3)});
 birds.forEach(({a,wings},j)=>{let index=j%3,s=sites[index],q=t*.15+j*.48,r=24+j*1.05;a.position.set(s.x+r*cos(q),14+(j%5)*2.2+sin(q*3),s.z+r*sin(q));a.rotation.y=-q-pi/2;wings[0].rotation.z=-.35*sin(5*t+j);wings[1].rotation.z=-wings[0].rotation.z});
 if(port){
 let wide=w/h,l=mobile?18.6:16.5,off=mobile?.0:3.75*clamp(wide/1.65,.6,1.4),ca=mobile?.062:-.145+sin(t*.096)*.055;
 const fx=sin(ca),fz=-cos(ca);
 cam.position.set(sx-fx*l+fz*off,5.06+.13*sin(t*.78),sz-fz*l-fx*off);
 focus.set(cam.position.x+fx*25,mobile?6.49:3.49,cam.position.z+fz*25);
 cam.fov=mobile?67:49;
 }else{
 transition=min(1,transition+dt*.82);let k=transition*transition*(3-2*transition);
 camAngle+=delta(camAngle,ang)*min(1,dt*5.7);
 let yaw=camAngle+ship.orbit,sa=sin(yaw),ca=cos(yaw),d=(mobile?16.8:14.7)*ship.zoom;
 cam.fov=(mobile?66:53)+abs(v)*.13;
 if(ship.view===1){cam.position.set(sx+si*1.65,by*.53+4.76,sz-co*1.65);focus.set(cam.position.x+sa*20,cam.position.y-2.15-(ship.pitch-.335)*15,cam.position.z-ca*20)}
 else{cam.position.set(sx-sa*d*cos(ship.pitch),d*sin(ship.pitch)+2.1+by*.32,sz+ca*d*cos(ship.pitch));focus.set(sx+sa*6,1.43+by*.14+(ship.pitch-.335)*-3,sz-ca*6)}
 cam.position.lerp(camFrom,1-k);focus.lerp(camTo,1-k)
 }
 cam.updateProjectionMatrix();cam.lookAt(focus);cam.updateMatrixWorld();
 skydome.position.copy(cam.position);skydome.material.uniforms.t.value=t;skydome.material.uniforms.dawn.value=ship.dawn;
 water.position.x=Math.round(cam.position.x);water.position.z=Math.round(cam.position.z);
 let u=water.material.uniforms;u.t.value=t;u.ship.value.copy(boat.position);u.axis.value.set(si,-co);u.speed.value=abs(v)*.065;u.dawn.value=ship.dawn;
 weather(dt,sx,by,sz,ang,v);
 for(let {sp,strength} of lights){sp.getWorldPosition(tmpV);let d=tmpV.distanceTo(cam.position);sp.visible=d<169&&quality>0||d<52;sp.material.opacity=strength*min(1,max(0,1.36-d*.008))}
 if(rend.soft){rend.paint(cam,scenery,boat,beam,lights,rain,spray,t,ship.dawn,ang,abs(v));return}
 if(quality>0||fcount%3===1||transition<1&&!port){
 mirror.copy(cam);mirror.position.y*=-1;mirror.up.set(0,-1,0);mirror.lookAt(focus.x,-focus.y,focus.z);mirror.updateMatrixWorld();
 u.reflMat.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
 water.visible=rain.visible=spray.visible=false;skydome.position.copy(mirror.position);rend.setRenderTarget(refTarget);rend.render(world,mirror);rend.setRenderTarget(null);
 skydome.position.copy(cam.position);water.visible=true;rain.visible=!port&&ship.dawn<.5&&quality!==0;spray.visible=abs(v)>.34
 }
 rend.render(world,cam)
}
export function chart(){return isles}
let gateGroup;
export function placeGate(x,z,angle){
 if(x===null){if(gateGroup)gateGroup.visible=false;return}
 if(!gateGroup){
 gateGroup=group(scenery);let g=new Batch(gateGroup);
 for(let i=0;i<2;i++){
 let r=10.3+i*.44;for(let j=0;j<28;j++){let a=j*pi/28,q=(j+1)*pi/28;
 g.rod([r*cos(a),.42+r*sin(a),0],[r*cos(q),.42+r*sin(q),0],i?.077:.185,i?0xffea92:0xffa630,6,true)}}
 for(let s of [-1,1]){g.cyl(s*10.3,.6,0,.49,.86,2.35,0xffa630,9);g.cyl(s*10.3,1.57,0,.45,.45,.42,white,8,0,0,true);glow(gateGroup,s*10.3,2,0,6,0xffb03a,1,true)}
 g.finish()
 }
 gateGroup.visible=true;gateGroup.position.set(x,0,z);gateGroup.rotation.y=-angle
}
