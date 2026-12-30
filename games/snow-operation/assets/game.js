'use strict';
const $ = id => document.getElementById(id);
const canvas = $('scene');
const ctx = canvas.getContext('2d');
const capacity = 5;
const objective = 9;
const waveLanes = [[1,0,2],[2,1,0],[0,2,1]];
const entryX = [.19,.50,.81];
const playerRadius=.057;
const projectileSpeed=1.48;
const reticle = {x:0,y:0,visible:false};
const moveKeys = {KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'};
const heldKeys = new Set();
const heldPointers = new Map();
let width,height,scale,state,now=0,lastFrame=0;

function camera(){
  const zoom=1+(state?.depth || 0)*.72;
  const centerX=width*(state?.x ?? .5);
  return {zoom, x:width*.5-centerX*zoom, y:height*.48*(1-zoom)};
}

function walk(dt){
  if(state.covered)return;
  const held=new Set([...Array.from(heldKeys,key=>moveKeys[key]),...heldPointers.values()]);
  const side=Number(held.has('right'))-Number(held.has('left'));
  const forward=Number(held.has('up'))-Number(held.has('down'));
  const factor=side && forward ? Math.SQRT1_2 : 1;
  state.x=Math.max(.11,Math.min(.89,state.x+side*dt*factor*.49));
  state.depth=Math.max(0,Math.min(1,state.depth+forward*dt*factor*.85));
}

function resize(){
  const {width:w,height:h}=canvas.getBoundingClientRect();
  width=w;
  height=h;
  scale=Math.min(w/700,h/490);
  const ratio=Math.min(devicePixelRatio,2);
  canvas.width=Math.round(w*ratio);
  canvas.height=Math.round(h*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);
}
new ResizeObserver(resize).observe(canvas);
resize();

function status(message,tone=''){
  $('status').textContent=message;
  $('status').dataset.tone=tone;
}

function hud(){
  $('health').textContent=state.hp;
  $('clock').textContent=Math.max(0,Math.ceil((state.end-now)/1000))+'초';
  $('score').textContent=state.kills+' / '+objective;
  $('reload').hidden=state.weapon==='knife';
  $('weapon').textContent=state.weapon==='knife'?'칼 → 총':'총 → 칼';
  $('weapon').setAttribute('aria-label',state.weapon==='knife'?'총으로 바꾸기':'칼로 바꾸기');
  $('kill').hidden=now>=state.killUntil;
  $('reload').textContent=state.reloadUntil ? '재장전 중…' : '재장전 · '+state.ammo+'/'+capacity;
}

function beginWave(){
  state.targets=[];
  state.queue=waveLanes[state.wave].slice();
  state.nextSpawn=now+500;
  status('웨이브 '+(state.wave+1)+' / 3');
}

function start(){
  now=performance.now();
  state={active:true,end:now+60000,hp:100,ammo:capacity,kills:0,wave:0,
    covered:false,reloadUntil:0,shotAt:-1000,damageUntil:0,targets:[],effects:[],shots:[],
    x:.5,depth:0,weapon:'gun',killUntil:0};
  heldKeys.clear();
  heldPointers.clear();
  reticle.visible=false;
  $('overlay').hidden=true;
  $('hud').hidden=$('status').hidden=$('controls').hidden=false;
  $('kill').hidden=true;
  $('cover').setAttribute('aria-pressed','false');
  $('cover').textContent='엄폐';
  document.querySelector('main').classList.add('playing');
  beginWave();
  hud();
}

function finish(title,description){
  state.active=false;
  $('controls').hidden=$('status').hidden=true;
  $('title').textContent=title;
  $('description').textContent=description;
  $('keys').hidden=true;
  $('start').textContent='다시 시작';
  $('overlay').hidden=false;
  document.querySelector('main').classList.remove('playing');
  $('start').focus();
  if(now<state.killUntil){
    const finished=state;
    setTimeout(()=>{if(state===finished)$('kill').hidden=true;},1100);
  }
}

function toggleCover(){
  if(!state?.active)return;
  state.covered=!state.covered;
  $('cover').setAttribute('aria-pressed',String(state.covered));
  $('cover').textContent=state.covered?'엄폐 해제':'엄폐';
  status(state.covered?'엄폐 중 · 적 공격 차단':'사격 가능',state.covered?'good':'');
}

function selectWeapon(weapon){
  if(!state?.active || state.weapon===weapon)return;
  state.weapon=weapon;
  state.shotAt=now-260;
  status(weapon==='knife'?'칼 장착 · 경비에게 가까이 가서 공격하세요.':'총 장착');
  hud();
}

function reload(){
  if(!state?.active || state.weapon==='knife' || state.reloadUntil || state.ammo===capacity)return;
  state.reloadUntil=now+850;
  status(state.ammo===0?'자동 재장전 중':'재장전 중');
  hud();
}

function fire(screenX,screenY){
  if(!state?.active)return;
  const knife=state.weapon==='knife';
  if(!knife && state.reloadUntil)return;
  if(now-state.shotAt<(knife?330:145))return;
  if(state.covered){status('엄폐를 해제하면 공격할 수 있어요.');return;}
  if(!knife && !state.ammo){reload();return;}
  state.shotAt=now;
  if(!knife)state.ammo--;
  const view=camera();
  const x=(screenX-view.x)/view.zoom;
  const y=(screenY-view.y)/view.zoom;
  const target=state.targets.find(candidate=>{
    const {x:cx,y:cy,stride,size}=guardPose(candidate);
    const dx=(x-cx)/size;
    const dy=(y-cy)/size;
    const helmet=dy>=-53 && dy<-27 && Math.abs(dx)<=16;
    const torso=dy>=-27 && dy<=12 && Math.abs(dx)<=30;
    const legs=dy>12 && dy<=55 &&
      (Math.abs(dx-(-13+stride))<=12 || Math.abs(dx-(13-stride))<=12);
    return helmet || torso || legs;
  });
  const pose=target && guardPose(target);
  if(knife && (!pose || Math.hypot(pose.worldX-state.x,pose.depth-state.depth)>.23)){
    status('칼이 닿지 않아요. 경비 앞으로 더 가까이 가세요.');
    return;
  }
  if(target){
    target.hp=Math.max(0,target.hp-(knife?2:1));
    state.effects.push({x,y,start:now,kill:target.hp===0});
    if(!target.hp){
      state.targets=state.targets.filter(candidate=>candidate!==target);
      state.kills++;
      state.killUntil=now+1100;
      $('killText').textContent=(knife?'칼 킬':'킬')+' · '+state.kills+'/'+objective;
      status('경비 제압','good');
      if(state.kills===objective)finish('작전 성공','경비 9명을 모두 제압했어요.');
    }else status('명중 · 한 발 더!','good');
  }
  if(!knife && state.ammo===0)reload();
  hud();
}

function launchShot(target){
  const pose=guardPose(target);
  const aim=target.aim;
  const distance=Math.hypot(aim.x-pose.worldX,aim.depth-pose.depth);
  const dx=distance>.001?(aim.x-pose.worldX)/distance:0;
  const dz=distance>.001?(aim.depth-pose.depth)/distance:-1;
  state.shots.push({x:pose.worldX,depth:pose.depth,dx,dz,left:Math.max(.28,distance+.39)});
}

function updateShots(dt){
  const remaining=[];
  for(const shot of state.shots){
    const advance=Math.min(shot.left,dt*projectileSpeed);
    const px=state.x-shot.x;
    const pz=state.depth-shot.depth;
    const projection=Math.max(0,Math.min(advance,px*shot.dx+pz*shot.dz));
    const distance=Math.hypot(px-projection*shot.dx,pz-projection*shot.dz);
    if(distance<playerRadius){
      if(state.covered)status('엄폐 성공 · 경비의 공격을 막았어요.','good');
      else{
        state.hp=Math.max(0,state.hp-20);
        state.damageUntil=now+320;
        status('피격 · 탄의 경로에서 벗어나세요!','danger');
        if(!state.hp){hud();finish('작전 실패','주황색 조준선이 보이면 옆으로 움직여 피하세요.');return false;}
      }
      continue;
    }
    shot.x+=shot.dx*advance;
    shot.depth+=shot.dz*advance;
    shot.left-=advance;
    if(shot.left>0)remaining.push(shot);
  }
  state.shots=remaining;
  return true;
}

function update(dt){
  if(!state?.active)return;
  if(now>=state.end){hud();finish('시간 초과','제압한 경비 '+state.kills+' / '+objective);return;}
  if(state.reloadUntil && now>=state.reloadUntil){
    state.reloadUntil=0;
    state.ammo=capacity;
    if(state.weapon==='gun')status('재장전 완료','good');
  }
  if(state.queue.length && now>=state.nextSpawn){
    const maxHp=state.wave===0?1:2;
    state.targets.push({lane:state.queue.shift(),born:now,hp:maxHp,maxHp,fires:now+2650-220*state.wave});
    state.nextSpawn=now+(state.wave===2?720:980);
  }
  if(!state.targets.length && !state.queue.length){
    state.wave++;
    beginWave();
  }
  for(const target of state.targets){
    if(!target.aim && now>=target.fires-670){
      target.aim={x:state.x,depth:state.depth};
      status('경비가 조준 중 · 탄의 경로에서 벗어나세요!','danger');
    }
    if(now>=target.fires){
      launchShot(target);
      target.aim=null;
      target.fires=now+2550;
    }
  }
  if(!updateShots(dt))return;
  state.effects=state.effects.filter(effect=>now-effect.start<300);
  hud();
}

function pointerPosition(event){
  const rect=canvas.getBoundingClientRect();
  return [event.clientX-rect.left,event.clientY-rect.top];
}
canvas.addEventListener('pointermove',event=>{
  if(event.pointerType==='touch')return;
  [reticle.x,reticle.y]=pointerPosition(event);
  reticle.visible=true;
});
canvas.addEventListener('pointerleave',()=>{reticle.visible=false;});
canvas.addEventListener('pointerup',event=>{
  if(event.button!==0 || !event.isPrimary)return;
  fire(...pointerPosition(event));
});
$('cover').onclick=toggleCover;
$('reload').onclick=reload;
$('weapon').onclick=()=>selectWeapon(state.weapon==='gun'?'knife':'gun');
$('start').onclick=start;
document.querySelectorAll('[data-move]').forEach(button=>{
  button.addEventListener('pointerdown',event=>{
    event.preventDefault();
    heldPointers.set(event.pointerId,button.dataset.move);
    button.setPointerCapture(event.pointerId);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    button.addEventListener(type,event=>heldPointers.delete(event.pointerId));
  }
});
window.addEventListener('keydown',event=>{
  if(!state?.active)return;
  if(moveKeys[event.code]){
    event.preventDefault();
    heldKeys.add(event.code);
  }else if(['Space','KeyR','Digit1','Digit2','KeyQ'].includes(event.code)){
    event.preventDefault();
    if(event.repeat)return;
    if(event.code==='Space')toggleCover();
    else if(event.code==='KeyR')reload();
    else if(event.code==='KeyQ')selectWeapon(state.weapon==='gun'?'knife':'gun');
    else selectWeapon(event.code==='Digit1'?'gun':'knife');
  }
});
window.addEventListener('keyup',event=>heldKeys.delete(event.code));
window.addEventListener('blur',()=>{
  heldKeys.clear();
  heldPointers.clear();
});
function frame(timestamp){
  now=timestamp;
  const dt=Math.max(0,Math.min(50,now-lastFrame))/1000;
  if(state?.active)walk(dt);
  lastFrame=now;
  update(dt);
  drawView();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
