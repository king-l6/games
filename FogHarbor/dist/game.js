import {placeGate,init,resize,ship,sites,memories,drive,draw,chart,near,bearing,depart,harbor,screen,clamp,delta,pi,tau} from './world.js';
import * as fx from './audio.js';
const $=x=>document.getElementById(x),on=(x,f)=>{if($(x))$(x).onclick=f},hide=(x,b=true)=>$(x).hidden=b,put=(x,t)=>$(x).textContent=t;
const paths={
 audio:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
 help:'M4 5h16M4 12h16M4 19h16M8 3v4m8 3v4m-8 3v4',full:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
 ship:'M12 3v5M7 10V6h10v4M3 12l9-4 9 4-3 6H6zM12 9v8M3 21q2-2 4 0t5 0 5 0 4 0',
 x:'M5 5l14 14M5 19L19 5',auto:'M12 2a10 10 0 1 1-.001 0M8 16l2-6 6-2-2 6z',view:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',book:'M5 5a2 2 0 0 1 2-2h12v18H7a2 2 0 0 1-2-2zM5 19a2 2 0 0 1 2-2h12M9 7h6m-6 4h4',pause:'M7 5v14M17 5v14',music:'M9 17V5l11-2v12M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0',flag:'M5 21V3m0 1q4-3 8 0t7 0v11q-3 3-7 0t-8 0'
};
function icon(name){return '<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'}
const btn=(id,label,c='')=>'<button id="'+id+'" class="'+c+'">'+label+'</button>',sep='<div class="sep"></div>',notice='<div class="notice" id="msg" role="status"></div>';
const canvas=$('ocean'),keymap={KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Space:'brake',ShiftLeft:'fast',ShiftRight:'fast'};
let keys={},modal='',quality=1,data,stored=false,drag=null,lastDrag=0,captionTimer=0,warningTimer=0,saveClock=0,mapClock=0,cache={},newgame=true;
let state={dial:916,tape:0,rate:1,id:-1,person:-1};
const defaultData=()=>({stage:0,x:0,z:211,yaw:-.315,found:[],ending:0});
function load(){try{let d=JSON.parse(localStorage.getItem('harborSaveV3'));if(d&&d.stage>=0&&d.stage<=3&&Array.isArray(d.found)){stored=true;return d}}catch{}return defaultData()}
function save(){if(ship.menu||race)return;data.x=ship.x;data.z=ship.z;data.yaw=ship.yaw;data.found=ship.found;try{localStorage.setItem('harborSaveV3',JSON.stringify(data));stored=true}catch{}}
function show(type,over,title,body,design='',allow=true){
 clearKeys();ship.paused=true;modal=type;$('panel').className=design;
 $('panel').innerHTML=(allow?'<button id="close" class="ic" aria-label="关闭">'+icon('x')+'</button>':'')+'<div class="kicker">'+over+'</div><h2 id="modalTitle">'+title+'</h2>'+body;
 hide('layer',false);$('panel').scrollTop=0;$('panel').querySelector('button')?.focus({preventScroll:true});on('close',close);fx.tick()
}
function close(){hide('layer');ship.paused=false;modal='';$('panel').innerHTML='';fx.tick();last=performance.now();if(!ship.menu)mission()}
function say(t,sec=4){clearTimeout(captionTimer);put('caption',t);captionTimer=setTimeout(()=>put('caption',''),sec*1000)}
function warn(t){clearTimeout(warningTimer);put('warn',t);warningTimer=setTimeout(()=>put('warn',''),2200)}
function toolbar(){for(let [id,s] of [['settings','help'],['sound',fx.sound?'audio':'mute'],['full','full'],['pause','pause']])$(id).innerHTML=icon(s);$('sound').title=fx.sound?'关闭声音':'开启声音';$('sound').setAttribute('aria-label',$('sound').title);$('view').innerHTML=icon('view')+(ship.view?'跟船':'船头');$('book').innerHTML=icon('book')+'日志';$('ticks').innerHTML='<i></i>'.repeat(25);autoLabel()}
function autoLabel(){let el=$('auto');el.classList.toggle('selected',!!ship.auto);el.innerHTML=icon('auto')+(ship.auto?'手动接管':'自动领航');el.title='F · 切换领航'}
function menu(){
 close();harbor();race=false;swapGate(-1);data=load();ship.found=data.found;document.body.classList.add('menu');hide('hud');hide('title',false);hide('foot',false);
 $('start').innerHTML=icon('ship')+(stored?(data.stage===3?'自由航行':'继续航行'):'开始航行');hide('restart',!stored);say('');toolbar()
}
function begin(fresh=false,isRace=false){
 fx.audio();if(fresh||isRace){data=defaultData();state={dial:916,tape:0,rate:1,id:-1,person:-1,choice:-1}}
 Object.assign(ship,{x:data.x,z:data.z,yaw:data.yaw,speed:0,rudder:0,found:data.found,orbit:0,pitch:.335,zoom:1,auto:false,view:0,dawn:data.stage===3?1:0});
 race=isRace;if(race)startRace();
 document.body.classList.remove('menu');hide('title');hide('foot');hide('hud',false);depart();close();mission();toolbar();
 if(!race)save();
 if(race)say('穿过金色航门。船动时开始计时。',4);
 else if(data.stage===0&&ship.z>197)say('今天我满十八岁。刚才，有人在妈妈的老频道里叫我「小满」。',6);
 else say(data.stage===3?'天亮了。还可以去找散落在海上的三只蓝光木箱。':'航行记录已恢复。',3);
 fx.chime()
}
function mission(){
 let j=data.stage,s=sites[j];if(race){raceHUD();return}
 ship.target=s||null;put('chapter',s?'夜航　'+(j+1)+' / 3':'天光　·　自由航行');put('mission',s?'驶向'+s.name:'雾港群岛');put('details',s?s.job:'回忆 '+ship.found.length+' / 3　·　日志可重看结局');
 hide('target',!s);hide('auto',!s);hide('book',false);autoLabel();hide('interact')
}
function pilot(){
 if(!ship.target||race||ship.menu||modal)return;if(near(ship.target)<=15){visit();return}
 ship.auto=!ship.auto;ship.orbit=0;autoLabel();fx.tick();say(ship.auto?'已开启领航，随时可以用方向键接管。':'已切换至手动驾驶。',2.4)
}
function camera(){ship.view=1-ship.view;ship.orbit=0;ship.pitch=.335;ship.zoom=1;toolbar();fx.tick()}
function settings(){
 show('help','FOG HARBOR　/　航海手册','驾驶指南',
 '<div class="datum"><b>W S　/　A D</b><span>前进、倒船　/　左右转舵</span></div><div class="datum"><b>Shift　/　空格</b><span>按住加速　/　刹船</span></div><div class="datum"><b>拖动　/　滚轮　/　C</b><span>环视、缩放、切换视角</span></div><div class="datum"><b>F　/　E　/　M</b><span>自动领航、调查、海图</span></div><small>手机可长按左右两侧的驾驶按钮。靠近金色标记后点调查，蓝光木箱藏着三段童年回忆。竞速航线需手动驾驶。</small>'+sep+
 '<strong>画面精度</strong><div class="row">'+['流畅','均衡','精细'].map((a,i)=>btn('q'+i,a,quality===i?'selected':'')).join('')+'</div><small>进度和竞速记录保存在本机浏览器。音乐、海浪和信号声可关闭，所有对白均以字幕呈现。</small><footer>'+btn('back','知道了','gold')+btn('music',fx.sound?'关闭声音':'开启声音')+'</footer>');
 on('back',close);on('music',()=>{fx.toggle();toolbar();settings()});[0,1,2].forEach(j=>on('q'+j,()=>{quality=j;resize(j);settings()}))
}
function pause(){
 if(ship.menu)return;save();show('pause','FOG HARBOR　/　暂停',race?'竞速暂停':'靠一会儿岸吧',
 '<p>'+(race?'计时已暂停。':stored?'当前航程已保存，可从这里继续。':'当前浏览器无法保存进度，请保持此页开启。')+'</p><footer>'+btn('resume','继续航行','gold')+btn('how','驾驶指南')+btn('home','回到主画面')+'</footer>');
 on('resume',close);on('how',settings);on('home',menu)
}
const lines=[
 ['口袋里的海','小时候我把贝壳塞进爸爸的雨衣口袋。这样他去值夜班，就能听见海了。爸爸说好，谁也没提醒我，爸爸是去海上值夜班。'],
 ['两下','妈妈在玻璃后面播音，我不能进去。她问我还醒着吗，我就用指节轻轻敲两下。等她下班时，我往往已经在门边的椅子上睡着了。'],
 ['第十七根蜡烛','去年生日，爸爸花了一下午修收音机。我说谁还听这个。他把工具一件件收回去，只问了一句，明年还回来吗？']
];

function log(){
 let j=data.stage;
 const info=(j>0?'<p><strong>西岸电台</strong>　92.2 MHz<br>台标声是「短、短、长」。广播里还有一段五音旋律。</p>':'<p>失联八年的频道又响了。先去西岸修好接收机，记下台标和旋律。</p>')+
 (j>1?'<p><strong>南屿音库</strong>　1990 年 10 月 10 日<br>母带 B 和今晚的五个音完全吻合。乘船顺序写在北塔交接本里。</p>':'')+
 (j>2?'<p><strong>北塔灯室</strong>　值班员周渡<br>灯室里留着我和爸爸的那场生日广播。</p>':'');
 show('log','SHIP’S LOG　/　航程记录','航海日志',info+sep+'<strong>漂流木箱　'+ship.found.length+' / 3</strong><small>海图中蓝色光点是木箱。靠近后自动打捞。</small>'+ship.found.map(i=>'<p>「'+lines[i][0]+'」</p><small>'+lines[i][1]+'</small>').join('')+'<footer>'+btn('back','继续航行','gold')+btn('map','查看海图')+(j===3?btn('redo','重看结局'):'')+'</footer>');
 on('back',close);on('map',map);on('redo',()=>ending(data.ending))
}
function drawMap(el,full){
 const ctx=el.getContext('2d'),n=el.width,k=n/(full?535:555);
 ctx.clearRect(0,0,n,n);ctx.save();ctx.translate(n/2,n/2);ctx.scale(k,k);ctx.beginPath();ctx.arc(0,0,268,0,tau);ctx.clip();
 ctx.fillStyle='#0d2a3b';ctx.fillRect(-280,-280,560,560);ctx.lineWidth=full?1:2;
 ctx.strokeStyle='#93dedb25';ctx.beginPath();for(let i=-250;i<=250;i+=50){ctx.moveTo(i,-270);ctx.lineTo(i,270);ctx.moveTo(-270,i);ctx.lineTo(270,i)}ctx.stroke();
 const disc=(x,z,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,z,r,0,tau);ctx.fill()};
 chart().forEach(([x,z,r],j)=>{disc(x,z,r+5,'#569b9840');disc(x,z,r,j<3?'#569287':'#2b5560')});
 let dest=ship.target;if(dest){ctx.strokeStyle='#ffd480cb';ctx.lineWidth=full?2.3:4;ctx.setLineDash([8,8]);ctx.beginPath();ctx.moveTo(ship.x,ship.z);ctx.lineTo(dest.dx,dest.dz);ctx.stroke();ctx.setLineDash([])}
 if(!race)memories.forEach(([x,z],i)=>{if(!ship.found.includes(i)){disc(x,z,full?8:14,'#70ecff38');disc(x,z,full?4:8,'#73edff')}});
 if(race)gates.forEach(([x,z],i)=>disc(x,z,full?5:8,i<gate?'#8cb7bd':i===gate?'#ffe68e':'#ffc24c80'));
 ctx.textAlign='center';ctx.font='bold 20px sans-serif';ctx.fillStyle='#fff1cc';ctx.fillText('N',0,-238);
 sites.forEach((s,j)=>{disc(s.dx,s.dz,full?6:12,dest===s?'#ffc16c':'#bce9d9');if(full){ctx.fillStyle='#fff5d4';ctx.fillText(s.name,s.x,s.z+6)}});
 ctx.translate(ship.x,ship.z);ctx.rotate(ship.yaw);if(!full)ctx.scale(1.74,1.74);ctx.beginPath();ctx.moveTo(0,-16);ctx.lineTo(10,12);ctx.lineTo(0,8);ctx.lineTo(-10,12);ctx.closePath();ctx.strokeStyle='#051c29';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='white';ctx.fill();ctx.restore()
}
function map(){
 show('map','NAUTICAL CHART　/　雾港群岛','航海图','<canvas id="large" class="chartbox" width="790" height="790"></canvas><p class="note">'+(race?'金色亮点为下一道航门，白色船标指向你的航向。':'白色是你，蓝点是漂流木箱，金色虚线指向本次目的地。')+'</p><footer>'+btn('back','返回航行','gold')+(!race&&ship.target?btn('navigate','领航至'+ship.target.name):'')+'</footer>');
 drawMap($('large'),true);on('back',close);on('navigate',()=>{close();ship.auto=false;pilot()})
}
function visit(){
 if(race||!ship.target||near(ship.target)>15||modal)return;
 ship.auto=false;ship.speed=0;ship.rudder=0;say('');save();[radio,tapes,finale][data.stage]()
}
function stageDone(j){
 data.stage=j;ship.auto=false;ship.speed=0;close();save();fx.chime();
 say(j===1?'我把五个音记在手背上。南屿的老音库，应该还存着她的带子。':'北塔的灯转了过来。有人还在等我。',4.4)
}
const motif=[0,7,4,9,7],songs=[[0,7,4,7,9],motif,[0,4,7,9,7]];
function radio(){
 show('radio','西岸电台　/　接收室','失而复得的频道',
 '<p>雨水洇开了旧标签。拨盘下面有一行妈妈的铅笔字。</p><p class="note">小满，先找报潮台 <strong>91.6 MHz</strong>。从那里向右数六小格，就是咱们的频道。每格 0.1 MHz。</p>'+
 '<div class="rad"><b id="freq"></b>　MHz<div class="row">'+btn('minus','−','small')+'<input id="dial" aria-label="频率" type="range" min="910" max="930" step="1" value="'+state.dial+'">'+btn('plus','＋','small')+'</div></div>'+notice+'<footer>'+btn('lock','锁定信号','gold')+btn('hint','提示','textbtn')+'</footer>','room');
 function update(v){state.dial=clamp(v,910,930);$('dial').value=state.dial;put('freq',(state.dial/10).toFixed(1));put('msg',state.dial===916?'报潮台　「今夜潮高一点六米。」':state.dial===922?'信号稳定　·　听见了熟悉的旋律。':Math.abs(state.dial-922)<3?'沙沙声里夹着音乐。':'只剩下断续的电流声。');fx.tick()}
 $('dial').oninput=e=>update(+e.target.value);on('minus',()=>update(state.dial-1));on('plus',()=>update(state.dial+1));update(state.dial);
 on('hint',()=>put('msg','从 91.6 开始，加上六个 0.1。也可以用加减键微调。'));on('lock',()=>{if(state.dial!==922){put('msg','没有收到她的声音。再核对小格的方向和数量。');return}
 fx.signal(motif);show('reception','西岸电台　/　FM 92.2','小满，听得见吗？','<p class="story">「这里是雾港电台。小满，听得见吗？要是还醒着，就照老规矩，敲两下。」</p><p>台标响了三声，<strong>短、短、长</strong>。一小段八音盒的旋律过后，只剩下海浪。</p><p class="note">南屿还存着她的三卷母带。去那里，比一比八音盒的旋律。</p><footer>'+btn('next','去南屿音库','gold')+btn('again',icon('music')+'重听旋律')+'</footer>','room');
 on('again',()=>fx.play(motif));on('next',()=>stageDone(1))
 })
}
const trace=(a,r=1,c='')=>'<div class="trace '+c+'">'+a.map(v=>'<i style="height:'+((9+v*3)*r)+'px"></i>').join('')+'</div>';
function tapes(){
 show('tapes','南屿音库　/　开盘机','哪一卷留着她的晚安？','<small>对比五个音的高低和节奏。旧带有两种带速，放慢一半时，音高也会下降。静音时可比较柱形。</small>'+
 '<div class="row">'+['A　10.03','B　10.10','C　10.17'].map((n,i)=>btn('t'+i,n)).join('')+'</div><div class="row">'+btn('slow','9.5 cm/s')+btn('fast','19 cm/s')+'</div>'+
 '<small>今晚的广播</small>'+trace(motif,1,'ref')+'<small>当前母带</small><div id="bars"></div><div class="row">'+btn('ref',icon('music')+'听广播')+btn('sample',icon('music')+'听母带')+'</div>'+notice+'<footer>'+btn('match','确认母带','gold')+btn('hint','提示','textbtn')+'</footer>');
 const ratio=()=>state.rate===(state.tape===1?0:1)?1:state.rate?2:.5;
 function update(play=true){['t0','t1','t2'].forEach((id,i)=>$(id).classList.toggle('selected',state.tape===i));$('slow').classList.toggle('selected',!state.rate);$('fast').classList.toggle('selected',!!state.rate);$('bars').innerHTML=trace(songs[state.tape],ratio()===2?1.55:ratio());put('msg','');if(play)fx.play(songs[state.tape],ratio())}
 for(let j=0;j<3;j++)on('t'+j,()=>{state.tape=j;update()});
 on('slow',()=>{state.rate=0;update()});on('fast',()=>{state.rate=1;update()});on('sample',()=>update());on('ref',()=>fx.play(motif));update(false);
 on('hint',()=>put('msg','先看起伏顺序，最后一个音比第四个低。再切换带速，让两排柱子等高。'));
 on('match',()=>{if(state.tape!==1||state.rate!==0){put('msg',state.tape===1?'旋律的起伏对了，但节奏太快。试试另一档带速。':'第三个音或最后两个音对不上。换一卷试试。');return}
 fx.chime();show('letter','南屿音库　/　1990.10.10','带盒里有一张便条','<p class="story">「给十八岁的小满。要是我那时还在医院，麻烦替我播一次。灯亮的时候，她就知道往哪儿开了。」</p><p>一周后，妈妈就走了。那年我十岁，连船舵都够不着。</p><p class="note">今晚的台标是短、短、长。北塔灯室里，有全港的值班记录。</p><footer>'+btn('next','去北塔灯室','gold')+'</footer>');
 on('next',()=>stageDone(2))})
}
function finale(){
 show('finale','北塔灯室　/　交接簿','是谁按下了播放键？','<p class="note">今晚三个站各留一人。每段播音开头，机器会先发本站台标。只能由本站值班员装带。</p><small>接收记录　短 · 短 · 长</small><div class="datum"><b>西岸　长 · 短 · 短</b><span>南屿　短 · 长 · 短</span></div><div class="datum"><b>北塔　短 · 短 · 长</b></div><small>广播是从哪里发出的？</small><div class="row">'+['西岸','南屿','北塔'].map((x,i)=>btn('site'+i,x)).join('')+'</div>'+sep+
 '<p class="note">值班船由西岸开出，先靠南屿，再去北塔。夏青和周渡上了船。夏青在第一站下船，许鹭留在西岸。</p><small>谁播放了这卷录音？</small><div class="row">'+['夏青','周渡','许鹭'].map((x,i)=>btn('who'+i,x)).join('')+'</div>'+notice+'<footer>'+btn('solve','提交推断','gold')+btn('hint','提示','textbtn')+'</footer>');
 function sel(){for(let i=0;i<3;i++){$('site'+i).classList.toggle('selected',i===state.id);$('who'+i).classList.toggle('selected',i===state.person)}}
 for(let i=0;i<3;i++){on('site'+i,()=>{state.id=i;sel();fx.tick()});on('who'+i,()=>{state.person=i;sel();fx.tick()})}sel();
 on('hint',()=>put('msg','把第三声最长的台标圈出来。再想想，船到第二站时谁还在船上。'));
 on('solve',()=>{if(state.id<0||state.person<0)return put('msg','请选择一个播出地点和一名值班员。');if(state.id!==2)return put('msg','这个台标和今晚的接收记录不同。对照长音的位置。');if(state.person!==1)return put('msg','地点对了。看看值班船靠过南屿后，船上还剩下谁。');fx.chime();choice()})
}
function choice(){
 show('endingChoice','1998.10.17　/　北塔','爸爸摘下了耳机。','<p class="story">「你妈写的是十八岁。我算了好几遍，怕弄错日子。」</p><p>爸爸叫周渡，守了半辈子灯塔。他把话筒推过来。我才看见，那张泛黄的节目单上，妈妈给我留了十五秒。</p><p class="note">在这十五秒里，你想怎么回答？</p><footer>'+btn('twice','照老规矩，敲两下','gold')+btn('night','对全港说晚安')+'</footer>','room');
 let count=0;on('twice',()=>{fx.knock();if(!count++){put('twice','再敲一下');return}ending(1)});on('night',()=>ending(2))
}
function ending(id){
 const one=id===1,all=ship.found.length===3;
 data.stage=3;data.ending=id;ship.target=null;ship.dawn=1;save();
 show('end','尾声　/　'+(one?'玻璃的另一边':'雾港的早晨'),one?'咚。咚。':'这里是雾港电台。',
 '<p class="story">'+(one?'我在话筒上敲了两下。爸爸听完，笑着摇摇头。「你小时候可没这么轻。」':'「这里是雾港电台。我是小满。还在海上的各位，晚安。」')+'</p><p>'+(one?'原来她在磁带末尾也敲了两下。时隔八年，四声轻响挨在一起，中间正好隔着一次呼吸。':'远处一艘夜班渡轮鸣了两声笛。爸爸把台灯转向我，把第二天的天气预报递了过来。')+'</p>'+
 (all?'<p class="note">隐藏回忆　·　雨衣口袋<br>他掏出一枚被磨得发亮的贝壳。「这个还你。你也开始值夜班了。」</p>':'<small>已打捞 '+ship.found.length+' / 3 段回忆。集齐后从日志重看结局，还有一小段故事。</small>')+'<footer>'+btn('free','自由航行','gold')+btn('other','另一个回答')+btn('home','主画面','textbtn')+'</footer>','',false);
 fx.play([0,7,4,9,7,12],.8);on('free',()=>{close();say('雨停了。你可以继续探索这片海。')});on('other',choice);on('home',menu)
}
let race=false,gate=-1,elapsed=0,running=false,best=0;
const gates=[[-11,174],[-11,136],[21,109],[34,70],[66,39],[53,1],[41,-38],[15,-64],[-6,-105],[20,-124]];
function swapGate(i){
 gate=i;if(gate<0){placeGate(null);return}
 let [dx,dz]=gates[i],[ox,oz]=i?gates[i-1]:[0,211];ship.target={dx,dz,name:'航门 '+(i+1)};placeGate(dx,dz,Math.atan2(dx-ox,oz-dz))
}
function timeText(t){return Math.floor(t/60).toString().padStart(2,'0')+':'+(t%60).toFixed(2).padStart(5,'0')}
function startRace(){running=false;elapsed=0;try{best=+localStorage.getItem('harborTrialV2')||0}catch{}swapGate(0)}
function raceHUD(){
 hide('target',false);hide('auto');hide('book');hide('interact');put('chapter','计时赛　·　航门 '+(gate+1)+' / '+gates.length);put('mission',timeText(elapsed));put('details',best?'个人最佳 '+timeText(best):'穿过金色航门')
}
function raceTick(dt){
 if(!running&&Math.abs(ship.speed)>.08){running=true;say('')}
 if(running)elapsed+=dt;
 put('mission',timeText(elapsed));
 let [gx,gz]=gates[gate], [lastX,lastZ]=gate?gates[gate-1]:[0,211],ang=Math.atan2(gx-lastX,lastZ-gz);
 let ahead=(ship.x-gx)*Math.sin(ang)-(ship.z-gz)*Math.cos(ang),cross=(ship.x-gx)*Math.cos(ang)+(ship.z-gz)*Math.sin(ang);
 if(Math.abs(cross)<9.45&&Math.abs(ahead)<3.3){
  fx.chime();if(gate+1<gates.length){swapGate(gate+1);raceHUD();return}
  running=false;const record=!best||elapsed<best;if(record){best=elapsed;try{localStorage.setItem('harborTrialV2',best)}catch{}}
  show('time','航门　10 / 10',record?'新的个人纪录':'抵达终点','<p class="story">本次用时　'+timeText(elapsed)+'</p><p>个人最佳　'+timeText(best)+'</p><footer>'+btn('again','再跑一圈','gold')+btn('home','主画面')+'</footer>','',false);
  on('again',()=>begin(false,true));on('home',menu)
 }
}
function hud(dt){
 mapClock+=dt;saveClock+=dt;
 if(mapClock>.09){mapClock=0;drawMap($('mini'),false);let h=(ship.yaw*180/pi%360+360)%360;put('heading',['北','东北','东','东南','南','西南','西','西北'][Math.round(h/45)%8]+'　'+Math.floor(h).toString().padStart(3,'0')+'°');put('knots',(Math.abs(ship.speed)*1.94384).toFixed(1))}
 if(saveClock>3){saveClock=0;save()}
 if(!race){memories.forEach(([x,z],i)=>{
 if(!ship.found.includes(i)&&Math.hypot(x-ship.x,z-ship.z)<7.8){ship.found.push(i);save();fx.chime();say('打捞到「'+lines[i][0]+'」，在日志里读一读。');mission()}
 })}else raceTick(dt);
 if(ship.warn)warn(ship.warn);
 if(!ship.target)return;
 let d=near(ship.target),arrival=d<=15&&!race;
 if(arrival&&$('interact').hidden){fx.chime();say('');$('interact').innerHTML='调查'+ship.target.name+'　<kbd>E</kbd>'}
 hide('interact',!arrival);hide('target',arrival);
 if(!arrival){
 let [x,y,visible]=screen(ship.target.dx,race?12:5.8,ship.target.dz),diff=delta(ship.yaw+ship.orbit,bearing(ship.target)),r=innerWidth<650?77:90;
 let off=!visible||x<r||x>innerWidth-r||Math.abs(diff)>1.46;
 if(!visible||Math.abs(diff)>1.46)x=diff>0?innerWidth:0;
 $('target').style.left=clamp(x,r,innerWidth-r)+'px';$('target').style.top=clamp(visible?y:innerHeight*.48,innerHeight*.32,innerHeight*.66)+'px';
 put('loc',(off?(diff>0?'右转　':'左转　'):ship.target.name+'　')+Math.round(d)+' m')
 }
}
function clearKeys(){keys={};drag=null;document.querySelectorAll('[data-key]').forEach(b=>b.classList.remove('down'))}
function wire(){
 on('start',()=>begin());on('sprint',()=>begin(false,true));$('sprint').innerHTML=icon('flag')+'计时赛';
 on('restart',()=>{show('restart','重新启程','从第一夜开始？','<p>这会覆盖当前故事存档，计时赛纪录保留。</p><footer>'+btn('yes','重新航行','gold')+btn('no','取消')+'</footer>');on('yes',()=>begin(true));on('no',close)});
 on('settings',settings);on('pause',pause);on('view',camera);on('book',log);on('chart',map);on('interact',visit);on('auto',pilot);
 on('sound',()=>{fx.toggle();fx.tick();toolbar()});if(!document.fullscreenEnabled)hide('full');
 on('full',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{settings()}});
 window.addEventListener('resize',()=>resize(quality));
 document.addEventListener('visibilitychange',()=>{fx.visibility();if(document.hidden){clearKeys();if(!modal&&!ship.menu)pause();save()}last=performance.now()});
 window.addEventListener('pagehide',save);window.addEventListener('blur',clearKeys);
 window.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 if(modal){if(e.code==='Escape'&&$('close'))close();if(e.key==='Tab'){let a=[...$('panel').querySelectorAll('button,input')];if((e.shiftKey&&document.activeElement===a[0])||(!e.shiftKey&&document.activeElement===a.at(-1))){e.preventDefault();a[e.shiftKey?a.length-1:0].focus()}}return}
 if(ship.menu)return;
 let k=keymap[e.code];if(k){keys[k]=true;e.preventDefault();return}
 if(e.repeat)return;
 let action={KeyF:pilot,KeyE:visit,KeyC:camera,KeyM:map,Escape:pause,KeyJ:race?null:log}[e.code];if(action){e.preventDefault();action()}
 });
 window.addEventListener('keyup',e=>{let k=keymap[e.code];if(k)keys[k]=false});
 document.querySelectorAll('[data-key]').forEach(b=>{
 let k=b.dataset.key;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys[k]=true;b.classList.add('down')};
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{keys[k]=false;b.classList.remove('down')}
 });
 canvas.onpointerdown=e=>{if(ship.menu||modal)return;drag={x:e.clientX,y:e.clientY,a:ship.orbit,p:ship.pitch,id:e.pointerId};canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;ship.orbit=drag.a-(e.clientX-drag.x)*.007;ship.pitch=clamp(drag.p+(e.clientY-drag.y)*.004,.10,1.16)};
 canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;lastDrag=performance.now()};
 canvas.onwheel=e=>{if(ship.menu)return;e.preventDefault();ship.zoom=clamp(ship.zoom+e.deltaY*.001,.78,1.85) };
}
let last=performance.now(),lastFrame=0;
function frame(now){
 requestAnimationFrame(frame);
 if(document.hidden||now-lastFrame<(modal?73:ship.menu?32:0))return;
 let dt=clamp((now-last)/1000,0,.16);last=lastFrame=now;
 if(!ship.menu&&!modal){
 if(!drag&&now-lastDrag>1500&&Math.abs(ship.speed)>1)ship.orbit=delta(0,ship.orbit)*Math.exp(-dt*3.8);
 let was=ship.auto,steps=Math.max(1,Math.ceil(dt/.02));for(let i=0;i<steps;i++)drive(dt/steps,keys);if(was!==ship.auto)autoLabel()
 }
 draw(dt);
 if(!ship.menu&&!modal)hud(dt);
 fx.bed(ship.menu?0:ship.speed,!!modal,modal==='radio'&&state.dial!==922&&state.dial!==916)
}
try{init(canvas);wire();menu();hide('loading');requestAnimationFrame(frame)}catch(err){$('loading').innerHTML='<p>海面加载失败，请刷新重试。</p>'+btn('retry','重新加载');on('retry',()=>location.reload());console.error(err)}
