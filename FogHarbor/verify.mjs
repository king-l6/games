import {drive,near,bearing,ship,delta,sites,memories} from './dist/world.js';
import fs from 'node:fs'
import assert from 'node:assert/strict'
let gates=JSON.parse(fs.readFileSync('dist/game.js','utf8').split('const gates=')[1].split(';')[0]);ship.menu=false;
for(let [j,[dx,dz]] of gates.entries()){
 let [ox,oz]=gates[j-1]||[0,211],a=Math.atan2(dx-ox,oz-dz),t={dx,dz},n=0;
 while(n++<1500){
 let err=delta(ship.yaw+.15*ship.rudder,bearing(t));
 drive(1/60,{up:Math.abs(err)<.92,right:err>.05,left:err<-.05});
 let across=(ship.x-dx)*Math.cos(a)+(ship.z-dz)*Math.sin(a),forward=(ship.x-dx)*Math.sin(a)-(ship.z-dz)*Math.cos(a);
 if(Math.abs(across)<9.45&&Math.abs(forward)<3.3)break
 }
 assert(n<1500,'unreachable gate '+j)
}
console.log('Race: passed all ten gates');
for(let [x,z] of [...memories,[0,211],[-161,-8],[-142,128],[98,144],[190,-15],[-211,52],[14,-242]])for(let target of sites){
Object.assign(ship,{x,z,yaw:1.212,speed:0,rudder:0,menu:false,auto:true,target});
for(let j=0;j<1800&&ship.auto;j++)drive(1/30,{});
assert(near(target)<15,'autopilot failed at '+target.name)}
console.log('Navigation: 30/30 routes arrived');
