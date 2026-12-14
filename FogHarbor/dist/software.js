/* CPU triangle rasterizer for browsers without a WebGL2 context.
 * Camera space reciprocal depth, per-face lighting and atmospheric scattering. */
import {Matrix4,Vector3} from './three.js'
const {floor,sqrt,min,max,sin,cos,exp,abs,pow}=Math, rgb=(r,g,b)=>0xff000000|(min(r,255)<<0)|(min(255,g)<<8)|(min(255,b)<<16);
const red=c=>c&255,green=c=>c>>8&255,blue=c=>c>>16&255;
function tint(a,b,k){if(k<=0)return a;if(k>=1)return b;return rgb(red(a)+(red(b)-red(a))*k,green(a)+(green(b)-green(a))*k,blue(a)+(blue(b)-blue(a))*k)}
const fog=rgb(159,136,157),sine=new Float32Array(2048);for(let i=0;i<2048;i++)sine[i]=sin(i*Math.PI/1024);
const sn=t=>sine[(t*325.949)&2047];
function prepare(mesh){
 const g=mesh.geometry,xyz=g.attributes.position.array,n=g.attributes.normal.array,c=g.attributes.color.array,shaded=mesh.material.isMeshLambertMaterial;
 const proj=new Float32Array(xyz.length),color=new Uint32Array(xyz.length/9);
 for(let j=0,i=0;j<xyz.length;j+=9,i++){
 let l=shaded?.58+.32*max(0,-.7*n[j]+.58*n[j+1]+.39*n[j+2])+.24*max(0,.84*n[j]+.17*n[j+1]-.51*n[j+2])+.09*n[j+1]:1;
 let r=255*sqrt(c[j])*l,b=255*sqrt(c[j+2])*(shaded?l*.86+.135:1),gg=255*sqrt(c[j+1])*l;
 color[i]=rgb(r,gg,b);
 }
 return mesh.userData.data={xyz,proj,color}
}
export function createCPU(canvas){
 const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true}),m=new Matrix4(),mv=new Matrix4(),tmp=new Vector3();
 let w,h,hw,hh,fl,zbuf,pix,texture,frame,ratio,cam,hor,t,clouds;
 function setSize(a,b){
 ratio=min(1.2,sqrt(([480000,920000,1900000][qual])/(a*b)));
 w=canvas.width=Math.round(a*ratio);h=canvas.height=Math.round(b*ratio);hw=w*.5;hh=h*.5;
 zbuf=new Float32Array(w*h);texture=new Uint32Array(w*h);clouds=document.createElement('canvas');clouds.width=w;clouds.height=h;
 }
 let qual=1;
 function tri(ax,ay,az,bx,by,bz,cx,cy,cz,col){
 if(az<0||bz<0||cz<0)return;
 if((ax<0&&bx<0&&cx<0)||(ax>=w&&bx>=w&&cx>=w)||(ay<0&&by<0&&cy<0)||(ay>=h&&by>=h&&cy>=h))return;
 let v;if(by<ay){v=by;by=ay;ay=v;v=bx;bx=ax;ax=v;v=bz;bz=az;az=v}
 if(cy<by){v=by;by=cy;cy=v;v=bx;bx=cx;cx=v;v=bz;bz=cz;cz=v}
 if(by<ay){v=by;by=ay;ay=v;v=bx;bx=ax;ax=v;v=bz;bz=az;az=v}
 let y0=max(0,Math.ceil(ay)),y1=min(h,Math.ceil(cy));if(y1<=y0)return;
 let a=(cx-ax)/(cy-ay),d=(cz-az)/(cy-ay),l=(bx-ax)/(by-ay),u=(bz-az)/(by-ay),r=(cx-bx)/(cy-by),o=(cz-bz)/(cy-by);
 for(let y=y0;y<y1;y++){
 let x0=ax+(y-ay)*a,x1=y<by?ax+(y-ay)*l:bx+(y-by)*r,za=az+(y-ay)*d,zb=y<by?az+(y-ay)*u:bz+(y-by)*o;
 if(x0>x1){v=x0;x0=x1;x1=v;v=za;za=zb;zb=v}
 let i=max(0,Math.ceil(x0)),end=min(w,Math.ceil(x1));if(i>=end)continue;
 let dz=(zb-za)/(x1-x0);za+=(i-x0)*dz;let ix=y*w+i,ie=y*w+end;
 for(;ix<ie;ix++,za+=dz)if(za>zbuf[ix]){pix[ix]=col;zbuf[ix]=za}
 }
 }
 function meshDraw(obj){
 if(!obj.isMesh||!obj.geometry.attributes.color)return;
 let {xyz:p,proj:q,color:c}=obj.userData.data||prepare(obj);
 const a=mv.multiplyMatrices(m,obj.matrixWorld).elements;
 for(let j=0;j<p.length;j+=3){
 let x=p[j],y=p[j+1],z=p[j+2],d=-(a[2]*x+a[6]*y+a[10]*z+a[14]);
 if(d<=.24){q[j+2]=-1;continue}
 let iz=1/d,s=fl*iz;q[j]=hw+(a[0]*x+a[4]*y+a[8]*z+a[12])*s;q[j+1]=hh-(a[1]*x+a[5]*y+a[9]*z+a[13])*s;q[j+2]=iz
 }
 for(let j=0,i=0;j<q.length;j+=9,i++){
 let x=q[j],y=q[j+1],z=q[j+2],x2=q[j+3],y2=q[j+4],x3=q[j+6],y3=q[j+7];
 if(z<0||(x<0&&x2<0&&x3<0)||(x>=w&&x2>=w&&x3>=w)||(y<0&&y2<0&&y3<0)||(y>=h&&y2>=h&&y3>=h))continue;
 let f=.000036/(z*z);tri(x,y,z,x2,y2,q[j+5],x3,y3,q[j+8],tint(c[i],fog,f/(1+f)))
 }
 }
 function position(x,y,z){
 let a=m.elements,d=-(a[2]*x+a[6]*y+a[10]*z+a[14]);if(d<=0)return [-1e4,-1e4,-1];
 return [hw+(a[0]*x+a[4]*y+a[8]*z+a[12])*fl/d,hh-(a[1]*x+a[5]*y+a[9]*z+a[13])*fl/d,d]
 }
 function sky(dawn){
 let e=m.elements;hor=hh-fl*e[6]/e[5];let g=ctx.createLinearGradient(0,hor-.60*fl,0,hor+.01*fl);
 for(let [a,c] of [[0,'#091e43'],[.36,'#244575'],[.66,dawn?'#be8c91':'#786996'],[.87,'#eb8b77'],[1,'#f5b08c']])g.addColorStop(a,c);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 let [mx,my,md]=position(cam.position.x-14,cam.position.y+28,cam.position.z-100),r=fl*.056;
 if(md>0&&mx>-w&&mx<2*w){
 let a=ctx.createRadialGradient(mx,my,r*.65,mx,my,r*6);a.addColorStop(0,'#ffe782');a.addColorStop(.18,'#ffbc657a');a.addColorStop(1,'#ff954900');ctx.fillStyle=a;ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#fff4cb';ctx.beginPath();ctx.arc(mx,my,r,0,6.29);ctx.fill()}
 let yaw=Math.atan2(-e[2],e[10]);
 for(let j=0;j<165;j++){let a=j*7.5432,c=cos(a-yaw);if(c<.44)continue;let x=hw+fl*sin(a-yaw)/c,y=hor-fl*(.19+.56*(.5+.5*sn(j*.812)))/c;ctx.fillStyle='rgba(255,240,215,'+(.51+.32*sn(j+t))+')';ctx.fillRect(x,y,j%3?1.2:2,j%3?1.2:2)}
 for(let j=0;j<45;j++){
 let a=j*2.414+.0008*t,c=cos(a-yaw);if(c<.47)continue;let x=hw+fl*sin(a-yaw)/c,y=hor-fl*(.075+.156*(1+sn(j*1.59)))/c;
 let d=fl*(.031+.012*sn(j*4.1));ctx.fillStyle=j%3?'#433b643d':'#ffa98344';ctx.beginPath();
 for(let k=0;k<15;k++){let u=k/7-1;ctx.lineTo(x+u*d*5.5,y-(1-u*u)*d*(.7+.27*sn(k*6.71+j)+.21*sn(k*21+j)))}
 ctx.closePath();ctx.fill()
 }
 return mx
 }
 function sea(mx,dawn,boat,ang,speed){
 texture.set(pix);
 const e=m.elements,cs=e[0],si=e[8],cp=e[5],sp=e[6],cy=cam.position.y,cx=cam.position.x,cz=cam.position.z;
 let nx=qual===0?94:151,ny=qual===0?76:108,P=new Float32Array((nx+1)*8),zf=.83,sf=sin(ang),cf=cos(ang);
 for(let j=0;j<=ny;j++){
 let d=zf*pow(435,j/ny),offset=(hw+4)*(d*cp+cy*sp+1)/fl;
 let row=(j%2)*(nx+1)*4,prev=((j+1)%2)*(nx+1)*4;
 for(let i=0;i<=nx;i++){
 let u=(i/nx*2-1)*offset,x=cx+d*si+u*cs,z=cz-d*cs+u*si;
 let wave=.28*sn(.32*x+.21*z+t*1.55)+.167*sn(.53*z-.165*x-1.88*t)+.085*sn(.75*x+.78*z+2.04*t)+.34*sn(.135*x-.108*z-.84*t);
 let iz=1/(cp*d+sp*(cy-wave)),sx=hw+fl*u*iz,sy=hh+fl*(cp*(cy-wave)-sp*d)*iz;
 let k=row+i*4,l=prev+i*4;P[k]=sx;P[k+1]=sy;P[k+2]=iz;P[k+3]=wave;if(i===0||j===0)continue;
 if(sy>h+4&&P[l+1]>h)continue;
 const slope=(wave-P[k-1])/(offset*2/nx),slopeZ=(wave-P[l+3])/(d*.056);
 let ch=sn(x*1.37+z*2.8-t*1.66),noise=.4*ch+.6*sn(x*4+z*3+t),v=.53+.49*wave+.73*slope+.73*slopeZ+.097*noise;
 let col=rgb(max(3,9+12*v),max(22,41+60*v+dawn*19),max(41,62+60*v+dawn*13));
 let ry=min(h-1,max(0,2*hor-sy+fl*(slopeZ*.19+noise*.025)))|0,rx=min(w-1,max(0,sx+fl*(.15*slope+.015*ch)))|0;
 let reflected=texture[ry*w+rx];col=tint(col,reflected,min(.7,.106+d*.003+max(0,.35*slopeZ)));
 let dis=abs(sx-mx+fl*(.37*slope+.04*ch));
 if(dis<fl*.31&&d>7){let q=max(0,1-dis/(.29*fl));col=tint(col,rgb(255,185,112),q*q*(.23+.52*max(0,noise+.7*slopeZ))*min(1,d*.044));if(dis<fl*.041&&ch>.45)col=rgb(255,224,161)}
 let ax=x-boat.x,az=z-boat.z,u1=abs(ax*cf+az*sf),u2=-ax*sf+az*cf;
 if(u1<2&&abs(u2)<4.4)col=tint(col,0xff201610,.62);
 if(abs(u1-(1.68+u2*.29+.5*noise))<.98&&u2> -3&&u2<17)col=tint(col,0xffebe0b6,min(.83,(speed*.072+.054)*(1-u2*.04)*(.91+.34*ch)));
 if(wave+noise*.21>.77)col=tint(col,0xfff4e6c0,.49);
 col=tint(col,fog,min(1,d*d*.000013));
 tri(sx,sy,iz,P[k-4],P[k-3],P[k-2],P[l],P[l+1],P[l+2],col);
 tri(P[l-4],P[l-3],P[l-2],P[k-4],P[k-3],P[k-2],P[l],P[l+1],P[l+2],tint(col,0xff683a04,.033+.077*abs(slopeZ)));
 }}
 }
 function lightsDraw(lights,beam,rain,spray){
 ctx.globalCompositeOperation='lighter';
 let {x,y,z}=beam.position,[bx,by,bd]=position(x,y,z);
 if(bd>0&&bd<221){
 for(let dir of [-1,1]){let a=beam.rotation.y,ex=x+dir*cos(a)*118,ez=z-dir*sin(a)*118,[tx,ty,td]=position(ex,y-9,ez);if(td<0)continue;
 let rad=fl*9/td,g=ctx.createLinearGradient(bx,by,tx,ty);g.addColorStop(0,dir>0?'#ffce784e':'#ffdc881e');g.addColorStop(1,'#ffdb7b00');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(bx,by-1);ctx.lineTo(tx,ty-rad);ctx.lineTo(tx,ty+rad);ctx.lineTo(bx,by+1);ctx.fill()}
 }
 for(let {sp,scale,strength} of lights){
 if(!sp.visible||!sp.parent.visible)continue;
 tmp.setFromMatrixPosition(sp.matrixWorld);let [x,y,d]=position(tmp.x,tmp.y,tmp.z);if(x<0||x>=w||y<0||y>=h||d<.2||d>164||zbuf[(y|0)*w+(x|0)]>1/(d-.95))continue;
 let r=scale*fl/d*.41,k=strength*min(1,1.41-d*.008),hex='#'+sp.material.color.getHexString();
 let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,hex+'af');g.addColorStop(.25,hex+'39');g.addColorStop(1,hex+'00');ctx.globalAlpha=k;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
 }
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 if(spray.visible){let p=spray.geometry.attributes.position.array;ctx.fillStyle='#ddfffbbf';for(let i=0;i<p.length;i+=3){let [x,y,d]=position(p[i],p[i+1],p[i+2]);if(d>0&&x>=0&&x<w&&y<h&&y>0&&zbuf[(y|0)*w+(x|0)]<1.08/d){let s=min(6,fl*.065/d);ctx.fillRect(x,y,s,s*.74)}}}
 if(rain.visible){ctx.strokeStyle='#c3eeff44';ctx.beginPath();for(let i=0;i<163;i++){let x=(i*211.123+t*23)%w,y=(i*i*4.3374+t*690)%h;ctx.moveTo(x,y);ctx.lineTo(x-1.5,y+11)}ctx.stroke()}
 }
 return {soft:true,setPixelRatio(){},setSize,quality(q){qual=q},paint(camera,scenery,boat,beam,lights,rain,spray,time,dawn,angle,speed){
 cam=camera;t=time;fl=hh*camera.projectionMatrix.elements[5];m.copy(cam.matrixWorldInverse);scenery.updateMatrixWorld();boat.updateMatrixWorld();let mx=sky(dawn);
 frame=ctx.getImageData(0,0,w,h);pix=new Uint32Array(frame.data.buffer);zbuf.fill(0);scenery.traverseVisible(meshDraw);boat.traverseVisible(meshDraw);
 sea(mx,dawn,boat.position,angle,speed);ctx.putImageData(frame,0,0);lightsDraw(lights,beam,rain,spray)
 }}
}
