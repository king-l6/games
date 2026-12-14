let ctx,main,eng,eng2,engine,waves,hiss,key=0,next=0,music,timer;
let active=[];
export let sound=true;
export function audio(){
 if(!sound)return;
 if(ctx){ctx.resume().catch(()=>{});return}
 try{
 ctx=new (window.AudioContext||window.webkitAudioContext)();
 main=ctx.createGain();main.gain.value=.63;main.connect(ctx.destination);
 engine=ctx.createGain();engine.gain.value=0;engine.connect(main);
 eng=ctx.createOscillator();eng.type='triangle';eng.frequency.value=45;eng.connect(engine);eng.start();
 eng2=ctx.createOscillator();eng2.frequency.value=66;eng2.connect(engine);eng2.start();
 let buf=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
 let data=buf.getChannelData(0);for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1;
 function noise(f,q){let src=ctx.createBufferSource(),a=ctx.createGain(),filter=ctx.createBiquadFilter();src.buffer=buf;src.loop=true;filter.type='lowpass';filter.frequency.value=f;filter.Q.value=q;src.connect(filter);filter.connect(a);a.connect(main);a.gain.value=0;src.start();return a}
 waves=noise(615,-4);hiss=noise(4200,0);
 music=ctx.createGain();music.gain.value=1;music.connect(main);
 next=ctx.currentTime+.1;
 timer=setInterval(()=>{if(!sound||ctx.state!=='running')return;
 const score=[[146.83,220,293.66,349.23,440,523.25,440,349.23],[116.54,174.61,233.08,293.66,349.23,440,349.23,293.66],[130.81,196,261.63,329.63,392,523.25,587.33,392],[110,164.81,220,277.18,329.63,440,392,277.18]];
 if(next<ctx.currentTime)next=ctx.currentTime+.06;
 while(next<ctx.currentTime+.22){let p=key%8,a=score[(key>>3)%4];if(!p||p===3||p===4||p===6||key%17===2){note(a[p],next-ctx.currentTime,p?2.3:4.1,p?.045:.072,'sine',music,.076);note(a[p]*2,next-ctx.currentTime+.017,1.8,.014,'sine',music,.067)}key++;next+=.49}
 },100)
 }catch{}
}
export function toggle(){sound=!sound;if(sound)audio();if(ctx)main.gain.setTargetAtTime(sound?.63:0,ctx.currentTime,.045)}
function note(f,delay,len,gain=.1,type='sine',out=main,attack=.01){
 if(!ctx||!sound)return;
 let o=ctx.createOscillator(),a=ctx.createGain(),t=ctx.currentTime+Math.max(0,delay);
 o.type=type;o.frequency.value=f;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(gain,t+attack);a.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(a);a.connect(out);o.start(t);o.stop(t+len+.05);return o
}
export const tick=()=>note(785,0,.074,.039,'triangle'),chime=()=>[493.88,659.25,987.77].forEach((f,i)=>note(f,i*.137,1.27,.1)),knock=()=>{note(172,0,.24,.29,'triangle');note(360,0,.128,.119)};
export function signal(arr){note(744,0,.17,.16);note(744,.235,.17,.16);note(744,.47,.7,.19);play(arr,1,1.25)}
export function play(arr,rate=1,lag=0){active.forEach(o=>{try{o?.stop()}catch{}});active=[];arr.forEach((n,i)=>{let f=261.63*Math.pow(2,n/12)*rate;active.push(note(f,lag+i*.32/rate,1/rate,.15),note(f*2.003,lag+i*.32/rate,.42/rate,.042,'triangle'))})}
export function bed(v,modal,radio=false){
 if(!ctx||!sound)return;
 let t=ctx.currentTime,s=Math.min(1,Math.abs(v)/19);
 eng.frequency.setTargetAtTime(36+s*53+1.8*Math.sin(t*18),t,.085);eng2.frequency.setTargetAtTime(55+s*79,t,.089);
 engine.gain.setTargetAtTime(modal?0:s*.062,t,.09);waves.gain.setTargetAtTime((.072+.025*Math.sin(t*1.1)+s*.155)*(modal?.38:1),t,.33);
 music.gain.setTargetAtTime(modal?.17:1,t,.34);hiss.gain.setTargetAtTime(radio?.039:0,t,.12)
}
export function visibility(){if(ctx){if(document.hidden)ctx.suspend();else if(sound)ctx.resume()}}
