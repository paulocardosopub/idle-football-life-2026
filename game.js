import * as THREE from 'three';

const $ = (s) => document.querySelector(s);
const state = JSON.parse(localStorage.getItem('ifl2026-state') || 'null') || {money:1250,xp:120,fame:8,stamina:86,health:94,training:true,sessionXp:0,sessionMoney:0};
let mode='training',matchTime=0,matchSpeed=1,home=0,away=0,lastEvent=-1;
const save=()=>localStorage.setItem('ifl2026-state',JSON.stringify(state));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fmt=(v)=>Math.floor(v).toLocaleString('pt-BR');

function updateUI(){
  $('#money').textContent=fmt(state.money); $('#xp').textContent=fmt(state.xp); $('#fame').textContent=fmt(state.fame);
  $('#staminaLabel').textContent=`${Math.floor(state.stamina)}/100`; $('#staminaInline').textContent=Math.floor(state.stamina); $('#staminaBar').style.width=`${state.stamina}%`;
  $('#healthLabel').textContent=`${Math.floor(state.health)}/100`; $('#healthBar').style.width=`${state.health}%`;
  $('#sessionXp').textContent=state.sessionXp; $('#sessionMoney').textContent=state.sessionMoney;
  $('#toggleTraining').innerHTML=state.training?'<span>Ⅱ</span> PAUSAR TREINO':'<span>▶</span> RETOMAR TREINO';
}
function toast(text){const t=$('#toast');t.textContent=text;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2200)}

const renderer=new THREE.WebGLRenderer({canvas:$('#gameCanvas'),antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x101b18);scene.fog=new THREE.Fog(0x101b18,38,105);
const camera=new THREE.PerspectiveCamera(38,1,.1,200);camera.position.set(24,18,32);
scene.add(new THREE.HemisphereLight(0xbce9ff,0x18311c,2.2));
const sun=new THREE.DirectionalLight(0xffffff,3);sun.position.set(-16,28,14);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);

const world=new THREE.Group();scene.add(world);
const field=new THREE.Mesh(new THREE.PlaneGeometry(68,105),new THREE.MeshStandardMaterial({color:0x1f7436,roughness:.92}));field.rotation.x=-Math.PI/2;field.receiveShadow=true;world.add(field);
for(let i=-5;i<=5;i++){const stripe=new THREE.Mesh(new THREE.PlaneGeometry(68,9.45),new THREE.MeshBasicMaterial({color:i%2?0x257d3c:0x1f7135,transparent:true,opacity:.42}));stripe.rotation.x=-Math.PI/2;stripe.position.set(0,.012,i*9.5);world.add(stripe)}
const lineMat=new THREE.LineBasicMaterial({color:0xe7f2df});
function line(points,loop=false){const g=new THREE.BufferGeometry().setFromPoints(points.map(([x,z])=>new THREE.Vector3(x,.04,z)));const l=loop?new THREE.LineLoop(g,lineMat):new THREE.Line(g,lineMat);world.add(l)}
line([[-34,-52.5],[34,-52.5],[34,52.5],[-34,52.5]],true);line([[-34,0],[34,0]]);
const circlePts=[];for(let i=0;i<64;i++){const a=i/64*Math.PI*2;circlePts.push([9.15*Math.cos(a),9.15*Math.sin(a)])}line(circlePts,true);
line([[-20,-52.5],[-20,-36],[20,-36],[20,-52.5]]);line([[-20,52.5],[-20,36],[20,36],[20,52.5]]);
function goal(z,rot=0){const m=new THREE.MeshStandardMaterial({color:0xf4f4ee,roughness:.5});const g=new THREE.Group();const post=new THREE.CylinderGeometry(.12,.12,7.4,8);for(const x of [-3.65,3.65]){const p=new THREE.Mesh(post,m);p.position.set(x,3.7,0);p.castShadow=true;g.add(p)}const bar=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,7.3,8),m);bar.rotation.z=Math.PI/2;bar.position.y=7.4;g.add(bar);g.position.z=z;g.rotation.y=rot;world.add(g)}goal(-52.5);goal(52.5,Math.PI);
function stadium(){const mat=new THREE.MeshStandardMaterial({color:0x26332f,roughness:.8});for(const z of [-62,62]){const s=new THREE.Mesh(new THREE.BoxGeometry(78,9,11),mat);s.position.set(0,3,z);world.add(s)}for(const x of [-45,45]){const s=new THREE.Mesh(new THREE.BoxGeometry(11,9,112),mat);s.position.set(x,3,0);world.add(s)}for(const p of [[-39,14,-54],[39,14,-54],[-39,14,54],[39,14,54]]){const lamp=new THREE.PointLight(0xd9f4ff,55,60,1.5);lamp.position.set(...p);world.add(lamp)}}stadium();

function makePlayer(color,accent=0xffffff){const g=new THREE.Group();const skin=new THREE.MeshStandardMaterial({color:0xb87449,roughness:.8});const kit=new THREE.MeshStandardMaterial({color,roughness:.65});const shorts=new THREE.MeshStandardMaterial({color:accent,roughness:.7});const head=new THREE.Mesh(new THREE.SphereGeometry(.34,14,10),skin);head.position.y=2.25;head.castShadow=true;g.add(head);const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.36,.72,5,10),kit);torso.position.y=1.45;torso.castShadow=true;g.add(torso);for(const x of [-.2,.2]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.58,3,7),shorts);leg.position.set(x,.55,0);leg.castShadow=true;g.add(leg)}g.userData={phase:Math.random()*6,baseX:0,baseZ:0};world.add(g);return g}
const hero=makePlayer(0xb81e2b,0xffffff);hero.scale.setScalar(1.12);hero.position.set(-5,0,-12);
const team=[],opponents=[];for(let i=0;i<7;i++){const p=makePlayer(0xb81e2b,0xffffff);p.position.set((i%4-1.5)*12,0,(Math.floor(i/4)*22)-2);team.push(p);const o=makePlayer(0x235fa8,0x142943);o.position.set((i%4-1.5)*12+5,0,(Math.floor(i/4)*-22)+4);opponents.push(o)}
const ball=new THREE.Mesh(new THREE.SphereGeometry(.32,18,12),new THREE.MeshStandardMaterial({color:0xf6f3e9,roughness:.5}));ball.castShadow=true;ball.position.set(-2,.35,-9);world.add(ball);
const shadow=new THREE.Mesh(new THREE.CircleGeometry(.44,16),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.3}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.025;world.add(shadow);

const clock=new THREE.Clock();let shotT=0,cameraMode='tv',lastTick=0;
function resize(){const c=$('#gameCanvas'),w=c.clientWidth,h=c.clientHeight;if(c.width!==w*renderer.getPixelRatio()||c.height!==h*renderer.getPixelRatio()){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}}
function setCamera(t){cameraMode=t;document.querySelectorAll('.camera').forEach(b=>b.classList.toggle('active',b.dataset.camera===t))}
document.querySelectorAll('.camera').forEach(b=>b.onclick=()=>setCamera(b.dataset.camera));

const matchEvents=[
  [8,'POSSE DE BOLA','Seu time começa tocando com paciência.'],[17,'BOA JOGADA','Você domina, gira e encontra espaço.'],[25,'CHANCE CLARA','Chute colocado no canto!'],[36,'PRESSÃO RIVAL','A defesa afasta o cruzamento perigoso.'],[45,'INTERVALO','Tudo igual no primeiro tempo.'],[58,'GOL!','Você aparece entre os zagueiros e manda para a rede!'],[72,'CONTRA-ATAQUE','Velocidade pela ponta e passe em profundidade.'],[84,'DEFESAÇA','O goleiro salva o empate.'],[90,'APITO FINAL','A torcida comemora uma grande atuação.']
];
function startMatch(){if(state.stamina<20){toast('Você precisa descansar antes da partida.');return}mode='match';state.training=false;matchTime=0;matchSpeed=1;home=0;away=0;lastEvent=-1;$('#trainingOverlay').classList.add('hidden');$('#matchOverlay').classList.remove('hidden');$('#matchScore').classList.remove('hidden');$('#sceneMode').textContent='PARTIDA AO VIVO';$('#homeScore').textContent=0;$('#awayScore').textContent=0;setCamera('tv');toast('A bola está rolando!')}
function endMatch(){mode='result';home=Math.max(home,1);state.stamina=clamp(state.stamina-24,0,100);state.health=clamp(state.health-5,0,100);const won=home>away,earned=won?850:520,xp=won?140:95;state.money+=earned;state.xp+=xp;state.fame+=won?2:1;save();updateUI();$('#finalScore').textContent=`${home} — ${away}`;$('#resultTitle').textContent=won?'VITÓRIA!':home===away?'EMPATE':'FIM DE JOGO';$('#resultSummary').textContent=home>away?'Uma atuação decisiva diante da torcida.':'Uma partida disputada até o último minuto.';$('#matchRating').textContent=home>away?'7,8':'6,9';$('#matchXp').textContent=`+${xp}`;$('#matchMoney').textContent=`+ R$ ${earned}`;$('#resultModal').classList.remove('hidden')}
function resetScene(){mode='training';state.training=true;$('#trainingOverlay').classList.remove('hidden');$('#matchOverlay').classList.add('hidden');$('#matchScore').classList.add('hidden');$('#sceneMode').textContent='TREINO AO VIVO';$('#resultModal').classList.add('hidden');setCamera('tv');updateUI()}

function animate(){requestAnimationFrame(animate);resize();const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
  if(mode==='training'){
    shotT=(shotT+dt*(state.training?1:0))%4;const phase=shotT/4;hero.position.set(-7+phase*11,0,-15+Math.sin(phase*Math.PI)*2);hero.rotation.y=.15;ball.position.set(hero.position.x+1.2,.32+Math.abs(Math.sin(phase*12))*.3,hero.position.z+1.6);if(phase>.72){const f=(phase-.72)/.28;ball.position.set(2+f*10,.35+Math.sin(f*Math.PI)*3,-12-f*32)}
    if(state.training&&performance.now()-lastTick>3000&&state.stamina>0){state.xp+=3;state.money+=12;state.sessionXp+=3;state.sessionMoney+=12;state.stamina=clamp(state.stamina-.6,0,100);lastTick=performance.now();save();updateUI()}
    team.forEach((p,i)=>{p.visible=i<3;p.position.set(5+i*5,0,-4+i*5)});opponents.forEach(p=>p.visible=false);
  }else if(mode==='match'){
    matchTime+=dt*1.65*matchSpeed;const minute=Math.min(90,Math.floor(matchTime));$('#matchClock').textContent=`${String(minute).padStart(2,'0')}:${String(Math.floor((matchTime%1)*60)).padStart(2,'0')}`;
    team.forEach((p,i)=>{p.visible=true;p.position.x=Math.sin(t*.45+i)*23+(i%3-1)*5;p.position.z=Math.cos(t*.32+i*1.7)*35-6});opponents.forEach((p,i)=>{p.visible=true;p.position.x=Math.sin(t*.4+i+1)*22;p.position.z=Math.cos(t*.3+i*1.4)*34+7});hero.position.x=Math.sin(t*.6)*18;hero.position.z=Math.cos(t*.46)*31;ball.position.lerp(new THREE.Vector3(Math.sin(t*.75)*24,.34+Math.abs(Math.sin(t*5))*.25,Math.cos(t*.55)*40),.055);shadow.position.set(ball.position.x,.025,ball.position.z);
    const idx=matchEvents.findIndex(e=>minute<=e[0]);const current=idx<0?matchEvents.length-1:idx;if(current!==lastEvent){lastEvent=current;const e=matchEvents[current];$('#matchEventType').textContent=e[1];$('#matchEvent').textContent=e[2];if(e[0]===58&&home===0){home=1;$('#homeScore').textContent=home}if(e[0]===36&&away===0&&Math.random()>.45){away=1;$('#awayScore').textContent=away}if(e[0]===84&&Math.random()>.5){home++;$('#homeScore').textContent=home}}
    if(matchTime>=90)endMatch();
  }
  shadow.position.x=ball.position.x;shadow.position.z=ball.position.z;
  [...team,...opponents,hero].forEach(p=>{p.children.slice(2).forEach((leg,j)=>leg.rotation.x=Math.sin(t*5+p.userData.phase+j*Math.PI)*.38)});
  const target=mode==='match'?ball.position:hero.position;
  if(cameraMode==='tv')camera.position.lerp(new THREE.Vector3(35,27,42),.025);else if(cameraMode==='campo')camera.position.lerp(new THREE.Vector3(target.x+8,5,target.z+13),.04);else camera.position.lerp(new THREE.Vector3(hero.position.x+3.5,3.4,hero.position.z+6),.06);
  camera.lookAt(target.x,1,target.z);renderer.render(scene,camera)
}

$('#toggleTraining').onclick=()=>{state.training=!state.training;toast(state.training?'Treino retomado. Vamos!':'Treino pausado.');updateUI();save()};
$('#playMatch').onclick=startMatch;$('#speedMatch').onclick=()=>{matchSpeed=matchSpeed===1?2:1;$('#speedMatch').textContent=matchSpeed===2?'1× VELOCIDADE':'2× VELOCIDADE'};$('#skipMatch').onclick=()=>{matchTime=89.8};$('#closeResult').onclick=resetScene;
document.querySelectorAll('.routine').forEach(b=>b.onclick=()=>{if(b.dataset.action==='sleep'){state.stamina=clamp(state.stamina+35,0,100);toast('Boa noite de sono: +35 estamina.')}else if(b.dataset.action==='gym'){if(state.money<80){toast('R$ insuficiente para a academia.');return}state.money-=80;state.health=clamp(state.health+12,0,100);toast('Treino regenerativo: +12 saúde.')}else toast('A cidade será expandida no próximo capítulo.');save();updateUI()});
document.querySelectorAll('.nav-item').forEach(b=>b.onclick=()=>{document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));b.classList.add('active');if(b.dataset.page==='partidas')startMatch();else if(b.dataset.page==='treinos'){if(mode!=='training')resetScene();toast('Centro de treinamento aberto.')}else if(b.dataset.page!=='inicio')toast('Este setor entra no próximo capítulo da carreira.')});
updateUI();animate();
