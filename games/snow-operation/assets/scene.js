'use strict';

function poly(points,color){
  ctx.beginPath();
  points.forEach(([x,y],index)=>index ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath();
  ctx.fillStyle=color;
  ctx.fill();
}

function panel(points,color){
  poly(points.map(([x,y])=>[x*width,y*height]),color);
}

function line(x1,y1,x2,y2,color,size=1){
  ctx.beginPath();
  ctx.moveTo(x1,y1);
  ctx.lineTo(x2,y2);
  ctx.strokeStyle=color;
  ctx.lineWidth=size;
  ctx.stroke();
}

function drawScene(){
  const sky=ctx.createLinearGradient(0,0,0,height);
  sky.addColorStop(0,'#345e72');
  sky.addColorStop(.6,'#9ec4d0');
  sky.addColorStop(1,'#c6e2e7');
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,width,height);
  panel([[0,.35],[.19,.19],[.29,.28],[.44,.13],[.61,.31],[.78,.16],[1,.32],[1,.56],[0,.56]],'#6e97ab');
  panel([[.19,.19],[.25,.245],[.194,.227],[.154,.229]],'#c3e0e7');
  panel([[.44,.13],[.53,.223],[.46,.201],[.421,.193],[.372,.207]],'#d5eaf0');
  panel([[.78,.16],[.86,.218],[.79,.205],[.73,.208]],'#c3e0e7');
  panel([[0,.49],[1,.49],[1,1],[0,1]],'#a8c3cc');
  for(const x of [-.6,-.15,.2,.5,.8,1.15,1.6]) line(width*.5,height*.46,x*width,height,'#6e929f',1);
  for(const y of [.55,.63,.74,.89]) line(0,y*height,width,y*height,'#7e9daa',1);
  panel([[.31,.31],[.69,.31],[.69,.53],[.31,.53]],'#335367');
  panel([[.34,.33],[.66,.33],[.66,.52],[.34,.52]],'#142f42');
  panel([[.365,.345],[.635,.345],[.635,.365],[.365,.365]],'#80dbc9');
  panel([[0,.34],[.24,.39],[.24,.55],[0,.65]],'#355568');
  panel([[0,.30],[.24,.36],[.24,.39],[0,.34]],'#83a7b5');
  panel([[1,.34],[.76,.39],[.76,.55],[1,.65]],'#355568');
  panel([[1,.30],[.76,.36],[.76,.39],[1,.34]],'#83a7b5');
  panel([[0,.62],[.28,.57],[.34,.65],[0,.78]],'#476775');
  panel([[1,.62],[.72,.57],[.66,.65],[1,.78]],'#476775');
  panel([[0,.60],[.28,.55],[.28,.57],[0,.62]],'#c5dee5');
  panel([[1,.60],[.72,.55],[.72,.57],[1,.62]],'#c5dee5');
  for(let i=0;i<22;i++){
    const x=((i*137+now*.021)%width);
    const y=((i*71+now*.031)%height);
    ctx.fillStyle='#f1ffff77';
    ctx.fillRect(x,y,1+i%2,1+i%2);
  }
}

function arenaPoint(x,depth){
  return [width*x,height*(.74-depth*.28)];
}

function botPosition(target,age){
  const side=entryX[target.lane];
  const phase=age*(.00145+(state?.wave || 0)*.00032)+target.lane*1.75;
  const travel=Math.min(1,age/540);
  return {
    x:Math.max(.08,Math.min(.92,side+(Math.sin(phase)*.25+Math.sin(phase*.54)*.07)*travel)),
    depth:1.02+Math.cos(phase*.81+target.lane)*.25*travel
  };
}

function guardPose(target, preview=false){
  const age=Math.max(0,now-target.born);
  const warning=!preview && !!target.aim;
  const {x:worldX,depth}=preview ? {x:.5,depth:1.17} : botPosition(target,age);
  const [x,y]=arenaPoint(worldX,depth);
  const stride=warning?0:Math.sin(age*.017)*10;
  const size=scale*(1.18-depth*.18);
  return {x,y:y-Math.abs(stride)*size*.28+(warning?9*size:0),stride,warning,
    size, worldX, depth};
}

function guard(target,preview=false){
  const {x,y,stride,warning,size:bodyScale}=guardPose(target,preview);
  const shape=(vertices,color)=>poly(vertices.map(([dx,dy])=>[x+dx*bodyScale,y+dy*bodyScale]),color);
  ctx.beginPath();
  ctx.ellipse(x,y+57*bodyScale,32*bodyScale,7*bodyScale,0,0,Math.PI*2);
  ctx.fillStyle='#112e4470';
  ctx.fill();
  shape([[-20,5],[-4,5],[-5+stride,49],[-22+stride,49]],'#273545');
  shape([[4,5],[20,5],[21-stride,49],[5-stride,49]],'#35475b');
  shape([[-23+stride,44],[-4+stride,44],[-3+stride,55],[-26+stride,55]],'#162839');
  shape([[4-stride,44],[22-stride,44],[25-stride,55],[3-stride,55]],'#162839');
  shape([[-24,-26],[-36,-10],[-30,8+stride*.6],[-18,4+stride*.6],[-18,-15]],'#546579');
  shape([[24,-26],[35,-14],[31,7-stride*.6],[19,5-stride*.6],[17,-18]],'#415668');
  shape([[-23,-26],[23,-26],[21,12],[-20,12]],warning?'#e48b66':'#889fa9');
  shape([[-14,-23],[14,-23],[16,7],[-16,7]],'#405769');
  shape([[-15,-20],[-8,-20],[-8,5],[-15,5]],warning?'#ffd59a':'#afe5df');
  shape([[8,-20],[15,-20],[15,5],[8,5]],warning?'#ffd59a':'#afe5df');
  shape([[-15,-46],[-10,-53],[11,-53],[16,-47],[15,-30],[-15,-30]],'#26394d');
  shape([[-12,-45],[12,-45],[12,-36],[-12,-36]],'#e1ad8b');
  shape([[-14,-45],[14,-45],[14,-41],[-14,-41]],'#152638');
  shape([[-21,-14],[-11,-18],[26,-18],[28,-11],[5,-6],[-16,-6]],'#1a2d3f');
  if(!preview){
    ctx.fillStyle='#122b3c';
    ctx.fillRect(x-23*bodyScale,y-65*bodyScale,46*bodyScale,4*bodyScale);
    ctx.fillStyle=warning?'#fd9d77':'#a0f1df';
    ctx.fillRect(x-23*bodyScale,y-65*bodyScale,46*bodyScale*target.hp/target.maxHp,4*bodyScale);
  }
}

function drawAttacks(){
  for(const target of state.targets){
    if(!target.aim)continue;
    const pose=guardPose(target);
    const [x,y]=arenaPoint(target.aim.x,target.aim.depth);
    line(pose.x,pose.y-10,x,y,'#ff9e697d',2);
    ctx.beginPath();
    ctx.ellipse(x,y,Math.max(10,width*.037),Math.max(4,height*.012),0,0,Math.PI*2);
    ctx.strokeStyle='#ff986b';
    ctx.stroke();
  }
  for(const shot of state.shots){
    const [x,y]=arenaPoint(shot.x,shot.depth);
    const [tailX,tailY]=arenaPoint(shot.x-shot.dx*.12,shot.depth-shot.dz*.12);
    line(x,y,tailX,tailY,'#ff9869',Math.max(3,scale*5));
    ctx.fillStyle='#fff2b3';
    ctx.fillRect(x-3,y-3,6,6);
  }
}

function drawRadar(){
  if(!state?.active)return;
  const w=Math.min(88,width*.23), h=66, x=width-w-12, y=height*.21;
  ctx.fillStyle='#102433e8';
  ctx.fillRect(x,y,w,h);
  ctx.strokeStyle='#83b7c9';
  ctx.strokeRect(x,y,w,h);
  const dot=(px,pz,color,r)=>{
    ctx.beginPath();
    ctx.arc(x+px*w,y+h-Math.max(0,Math.min(1.38,pz))/1.38*h,r,0,Math.PI*2);
    ctx.fillStyle=color;
    ctx.fill();
  };
  for(const target of state.targets){
    const pose=guardPose(target);
    dot(pose.worldX,pose.depth,'#ffa778',3);
  }
  for(const shot of state.shots)dot(shot.x,shot.depth,'#ffe5a3',2);
  dot(state.x,state.depth,'#99f8e4',4);
}

function drawView(){
  const view=camera();
  if(view.x>0 || view.x+width*view.zoom<width)drawScene();
  ctx.save();
  ctx.translate(view.x,view.y);
  ctx.scale(view.zoom,view.zoom);
  drawScene();
  if(state){
    drawAttacks();
    [...state.targets].sort((a,b)=>guardPose(b).depth-guardPose(a).depth).forEach(target=>guard(target));
    for(const effect of state.effects){
      const progress=(now-effect.start)/300;
      if(progress<0 || progress>=1) continue;
      for(let i=0;i<6;i++){
        const angle=i*Math.PI/3;
        const spread=13+progress*31;
        ctx.fillStyle=effect.kill?'#c3fff1':'#fff0aa';
        ctx.globalAlpha=1-progress;
        ctx.fillRect(effect.x+Math.cos(angle)*spread,effect.y+Math.sin(angle)*spread,4,4);
      }
      ctx.globalAlpha=1;
    }
  }else{
    guard({lane:1,born:0},true);
  }

  ctx.restore();
  if(state?.covered){
    panel([[0,.69],[.09,.64],[.91,.64],[1,.69],[1,1],[0,1]],'#183343');
    panel([[0,.69],[.09,.64],[.91,.64],[1,.69],[1,.72],[0,.72]],'#658c9b');
    panel([[.04,.77],[.96,.77],[.96,.79],[.04,.79]],'#446674');
  }else if(state?.weapon==='knife'){
    const swipe=Math.max(0,1-(now-state.shotAt)/245);
    const angle=-.22-swipe*1.12;
    const size=Math.min(width,height)*.48;
    ctx.save();
    ctx.translate(width*.69,height*.9);
    ctx.rotate(angle);
    const shape=(points,color)=>poly(points.map(([x,y])=>[x*size,y*size]),color);
    shape([[-.10,.42],[-.14,.08],[.02,-.06],[.14,.36]],'#486477');
    shape([[-.065,.09],[-.035,-.13],[.065,-.13],[.083,.12],[-.01,.2]],'#182b3c');
    shape([[-.10,-.12],[.11,-.12],[.10,-.08],[-.10,-.08]],'#70bcb4');
    shape([[-.068,-.12],[-.014,-.57],[.078,-.43],[.055,-.12]],'#a2d5e1');
    shape([[-.014,-.57],[.078,-.43],[.055,-.12],[.015,-.12]],'#f2fdff');
    ctx.restore();
  }else{
    const kick=state && now-state.shotAt<90 ? .025 : 0;
    panel([[.54,1],[.59,.91+kick],[.68,.87+kick],[.79,1]],'#55798b');
    panel([[.61,.90+kick],[.56,.77+kick],[.60,.735+kick],[.69,.75+kick],[.78,.92+kick],[.79,1],[.70,1]],'#1b2b3b');
    panel([[.56,.77+kick],[.60,.735+kick],[.69,.75+kick],[.75,.86+kick],[.66,.855+kick]],'#586f83');
    panel([[.6,.755+kick],[.615,.75+kick],[.645,.785+kick],[.631,.786+kick]],'#93ebdf');
    if(kick) panel([[.59,.75],[.565,.70],[.58,.712],[.586,.669],[.61,.707],[.633,.696],[.613,.753]],'#ffdf98');
  }
  if(state && now<state.damageUntil){
    const shade=ctx.createRadialGradient(width*.5,height*.48,width*.2,width*.5,height*.48,Math.max(width,height)*.66);
    shade.addColorStop(0,'#b8333c00');
    shade.addColorStop(1,'#b8333cce');
    ctx.fillStyle=shade;
    ctx.fillRect(0,0,width,height);
  }
  drawRadar();
  if(state?.active && reticle.visible){
    const {x,y}=reticle;
    line(x-9,y,x-3,y,'#f8ffff',2);
    line(x+3,y,x+9,y,'#f8ffff',2);
    line(x,y-9,x,y-3,'#f8ffff',2);
    line(x,y+3,x,y+9,'#f8ffff',2);
  }
}

