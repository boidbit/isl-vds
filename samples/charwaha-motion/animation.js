// Original procedural animation. Canvas units are half-resolution portrait pixels.
const W = 540, H = 960, ink = '#352821', sand = '#d6a575';
const sin = Math.sin, cos = Math.cos, pi = Math.PI;
function ease(t,a,b){const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)}
function hash(i){const n=sin(i*93.731+7.1)*43758.54;return n-Math.floor(n)}
function path(c,d,fill,stroke=ink,width=1.6){
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
}
function oval(c,x,y,rx,ry,col,rot=0){c.beginPath();c.ellipse(x,y,rx,ry,rot,0,2*pi);c.fillStyle=col;c.fill()}
function gradient(c,y1,y2,stops){const g=c.createLinearGradient(0,y1,0,y2);for(const [s,col] of stops)g.addColorStop(s,col);return g}
function line(c,x,y,a,b,color,width){c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke()}
function coat(c,d,color,n,seed){
  path(c,d,color);c.save();c.clip(new Path2D(d));
  for(let i=0;i<n;i++){const x=hash(i+seed)*260-130,y=hash(i+seed+1000)*500-320;
    line(c,x,y,x+6+hash(i)*9,y-12,'rgba(56,33,27,.23)',.85)}
  c.restore()
}
function face(c,t,lift){
  c.save();c.translate(0,-227+sin(t*2)*1.3);c.rotate((-.075+.12*lift));
  const skin='#ba7954';
  path(c,'M-18 11 Q-21 35 -27 44 Q-4 65 26 42 L15 7Z','#976047');
  oval(c,-39,-10,8,13,skin); oval(c,38,-11,7,13,'#88513d');
  path(c,'M-40 -43 Q-18 -71 21 -52 Q45 -45 37 -9 L33 12 Q23 34 4 39 Q-17 41 -31 20 Q-40 5 -40 -43Z',skin);
  path(c,'M-34 -36 Q-20 -49 0 -49 Q12 -46 13 -32 Q6 -23 8 -5 L2 4 L-8 -1 L-18 4 L-32 0Z','#d49a72',null);
  const gaze=ease(t,2.25,3.2), blink=1-.97*Math.exp(-((t-2.35)**2)/.003);
  for(const [x,k] of [[-17,1],[22,.8]]){
    c.save();c.translate(x,-16);c.scale(k,blink);
    path(c,'M-11 0 Q-4 -8 6 -5 Q11 -3 12 0 Q1 6 -11 0Z','#ead6ae',ink,1.1);
    oval(c,1+gaze*4,-1-gaze,3.7,4.2,'#49362a');oval(c,2+gaze*4,-2-gaze,1,1,'#faf0d1');c.restore();
    path(c,`M${x-12} -24 q10 -6 22 -3`,null,'#473228',3.2);
  }
  path(c,'M4 -21 Q3 -9 1 -2 Q3 2 11 0 M-28 -7 l8 3 M18 4 l9 -4',null,'#834e39',1.4);
  path(c,'M-36 -5 Q-30 12 -19 12 Q-6 5 2 11 Q11 5 22 9 Q31 10 36 -4 Q39 20 22 35 L9 43 L0 41 L-6 44 Q-32 36 -36 11Z','#493b32');
  path(c,'M-12 17 Q-1 12 9 16 L17 16 Q5 23 -11 19Z','#a87658',null);
  for(let i=0;i<33;i++){const x=hash(i)*54-27,y=21+hash(i+90)*9;line(c,x,y,x-2,y+4,'#846c54',1)}
  path(c,'M-39 -27 Q-55 -43 -39 -61 Q-31 -79 -1 -83 Q29 -84 43 -65 Q56 -48 37 -32 Q16 -41 -7 -36 Q-24 -31 -39 -27Z','#d5ba8c');
  path(c,'M-43 -47 Q-5 -41 34 -65 Q37 -69 40 -65 Q32 -45 -6 -37 L-36 -30Z','#b49770');
  path(c,'M-39 -59 Q-8 -51 23 -73 M-30 -68 Q-7 -60 8 -70 M-29 -35 Q8 -41 33 -53',null,'#816c52',1.8);
  path(c,'M-37 -58 Q-14 -56 0 -63',null,'#f8dfb0',3);
  c.restore()
}
function shepherd(c,t){
  const lift=ease(t,2.8,4.6),step=sin(t*6)* (1-ease(t,1.3,2.0)),breathe=sin(t*2.4)*1.6;
  oval(c,0,5,83,9,'rgba(68,43,34,.19)');
  for(const [x,phase] of [[-17,-1],[21,1]]){
    c.save();c.translate(x+step*phase*10,-Math.max(0,step*phase)*11);
    path(c,'M-9 -42 L8 -42 L7 -13 Q9 -9 16 -6 Q25 -3 23 1 Q16 5 -8 2 Q-14 1 -12 -8Z','#bc815a');
    path(c,'M9 -4 q5 1 6 5 M15 -4 q5 2 5 4',null,'#805943',1);c.restore();
  }
  c.save();c.translate(0,breathe-Math.abs(step)*3);
  const flutter=sin(t*4)*5;
  coat(c,`M-23 -199 Q-56 -190 -55 -146 L-40 -117 Q-45 -68 -55 -24 Q-14 -13 47 -25 Q35 -90 36 -129 Q54 -164 30 -191Z`,'#b39469',230,200);
  path(c,'M-20 -184 Q-31 -125 -37 -29 L-19 -25 Q-13 -96 -8 -157Z','#947456',null);
  path(c,'M-48 -119 Q-7 -105 37 -121 L38 -108 Q-5 -92 -46 -106Z','#6f5845');
  path(c,`M-21 -197 Q-58 -193 -59 -160 L${-53+flutter} -75 L-29 -90 Q-28 -143 11 -183Z`,'#637263');
  path(c,`M-45 -173 Q-52 -136 ${-48+flutter} -91 M-39 -167 Q-44 -136 -40 -115`,null,'#a3a287',2);
  path(c,'M-47 -151 Q-64 -129 -55 -110 L-34 -81 Q-27 -78 -22 -86 Q-40 -114 -42 -122Z','#957656');
  path(c,'M-17 -100 Q-14 -80 -24 -47 M-5 -91 Q0 -60 -4 -33 M19 -93 Q29 -69 32 -42 M4 -176 Q18 -171 28 -151',null,'#8a6a4f',1.4);
  path(c,'M-51 -26 Q-5 -15 43 -27 M-41 -105 Q-12 -97 21 -105',null,'#e0bd88',1.3);
  face(c,t,lift);
  // Wrist, staff and fingers share a pivot. The elbow bends as the wrist lifts.
  const wx=65+13*sin(lift*pi),wy=-124-54*lift;
  path(c,`M25 -187 Q52 -192 53 -162 Q53 -148 59 -144 L${wx-3} ${wy-8} L${wx+11} ${wy+6} Q51 -116 41 -124 Q25 -141 20 -164Z`,'#af8c62');
  c.save();c.translate(wx,wy);c.rotate(.28-.36*lift);
  const wood='M0 131 Q-3 55 0 0 Q5 -78 5 -121 Q5 -151 -12 -151 Q-27 -151 -24 -134';
  path(c,wood,null,ink,10);path(c,wood,null,'#996c43',6);path(c,wood,null,'#c99d64',1.4);
  for(let i=0;i<7;i++)line(c,-4,-11+i*3,4,-13+i*3,'#dbc393',1.7);
  c.restore();
  oval(c,wx,wy+1,10,8,'#b97e55',-.35);
  for(let i=0;i<3;i++)path(c,`M${wx-4} ${wy-4+i*4} q6 -4 12 -2`,null,'#754d37',1.2);
  c.restore()
}
function herd(c,t,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);oval(c,0,2,40,4,'#b08a67');
  for(let i=0;i<4;i++){const x=(i<2?-21:19)+i%2*5;const d=sin(t*4+i*pi*.8)*5;path(c,`M${x} -23 l${d} 13 l${-d*.4} 11`,null,ink,3)}
  oval(c,-2,-29,27,15,'#e4d1ac');c.save();c.translate(20,-32);c.rotate(.24+sin(t*2)*.24);
  path(c,'M-5 2 Q-1 -12 7 -17 L18 -14 L22 -4 L15 0 L8 -2 L3 8Z','#ceb58d');
  path(c,'M7 -16 q-4 -13 -12 -8',null,ink,2.4);oval(c,12,-12,1.5,1.5,ink);c.restore();c.restore()
}
function desert(c,t){
  const tilt=ease(t,.35,1.95),tight=ease(t,2.65,3.25),up=ease(t,3.55,4.8);
  const scale=5.4-3.45*tilt+1.18*tight;
  const targetY=-14-154*tilt-12*tight-98*up;
  const targetX=9+30*tight+18*up;
  const horizon=225-targetY*.92;
  c.fillStyle=gradient(c,0,H,[[0,'#69929a'],[.4,'#e6c79f'],[.77,'#edc18c'],[1,'#bc8b60']]);c.fillRect(0,0,W,H);
  oval(c,409+11*tilt,horizon-133,44,44,'#ffdf9e');
  for(let j=0;j<3;j++){c.beginPath();c.moveTo(-10,H);
    for(let x=-10;x<=551;x+=8){let p=x+tilt*(10+j*15);c.lineTo(x,horizon+j*67+sin(p/(79+j*12)+j)*29+sin(p/37+j)*7)}
    c.lineTo(554,H);c.closePath();c.fillStyle=['#aa9680','#c8a17b',sand][j];c.fill()}
  for(let i=0;i<110;i++){const x=hash(i)*650-55-tilt*18,y=horizon+154+hash(i+40)*520;
    line(c,x,y,x+3+hash(i+6)*12,y-1,'rgba(122,81,54,.28)',1)}
  for(let i=0;i<4;i++)herd(c,t+i,35+i*126+sin(t*.5+i)*4,horizon+177+i%2*14,.46+i%2*.13);
  c.save();c.translate(270,490);c.scale(scale,scale);c.translate(-targetX,-targetY);shepherd(c,t);
  for(let i=0;i<30;i++){const phase=t-0.32-hash(i)*.2;
    if(phase>0 && phase<.78){const k=phase/.78;c.globalAlpha=(1-k)*.67;
      oval(c,15+(hash(i+30)-.5)*83*k,2-30*Math.sin(k*pi)*hash(i+71),1.1+1.9*k,1.1,'#9c7956')}}
  c.restore();
  for(let i=0;i<46;i++){const x=(hash(i+500)*630+t*(10+i%9))%620-40,y=hash(i+400)*900+sin(t+i)*6;
    oval(c,x,y,1+i%2,.8,'rgba(255,226,168,.59)')}
}
const towers=[
  [0,0,11,9,86],[-19,8,9,10,48],[20,5,12,10,63],
  [-32,-8,12,13,69],[29,-14,10,12,79],[-9,-24,8,9,57],
  [-47,10,13,9,43],[46,-3,14,9,40],[4,-40,14,12,50],
];
function city(c,t){
  const u=ease(t,0,4.8),angle=-.25+.91*u,dist=51+27*u;
  const eye=[sin(angle)*dist,13+34*u,cos(angle)*dist];
  const pitch=Math.atan2(64-eye[1],dist), focal=590;
  function project([x,y,z]){
    const dx=x-eye[0],dy=y-eye[1],dz=z-eye[2],forward=-dx*sin(angle)-dz*cos(angle);
    const depth=forward*cos(pitch)+dy*sin(pitch);
    return [W*.5+focal*(dx*cos(angle)-dz*sin(angle))/depth,
      H*.48-focal*(dy*cos(pitch)-forward*sin(pitch))/depth];
  }
  function poly(points,color){
    const xy=points.map(project);c.beginPath();xy.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    c.closePath();c.fillStyle=color;c.fill();c.strokeStyle='#41545a';c.lineWidth=1.1;c.stroke()
  }
  function edge(a,b,color,width){line(c,...project(a),...project(b),color,width)}
  c.fillStyle=gradient(c,0,H,[[0,'#477686'],[.6,'#c8c5ac'],[1,'#e9be87']]);c.fillRect(0,0,W,H);
  oval(c,365-60*u,220+100*u,49,49,'#f6d89e');
  for(let i=0;i<14;i++){const x=hash(i)*650-40-42*u,y=hash(i+93)*430;
    path(c,`M${x} ${y} q32 -6 48 -4 q25 -12 63 -5 q36 -3 62 6Z`,'rgba(248,222,184,.35)',null)}
  const sorted=towers.map((p,i)=>({p,i})).sort((a,b)=>(a.p[0]-b.p[0])*sin(angle)+(a.p[1]-b.p[1])*cos(angle));
  for(const {p:[x,z,w,d,full],i} of sorted){
    const h=full*(.64+.36*ease(t,i===0?.15:.45+i*.09,2.9+i*.09));
    const tiers=i===0?3:2;
    for(let tier=0;tier<tiers;tier++){
      const ratio=1-tier*.23,hw=w*ratio/2,hd=d*ratio/2;
      const low=tier===0?0:h*(tier===1?.73:.89),high=h*(tier===tiers-1?1:tier===0?.73:.89);
      const corners=[[x-hw,z-hd],[x+hw,z-hd],[x+hw,z+hd],[x-hw,z+hd]];
      for(let side=0;side<4;side++){
        const [ax,az]=corners[side],[bx,bz]=corners[(side+1)%4];
        if((bz-az)*(eye[0]-ax)-(bx-ax)*(eye[2]-az)<=0)continue;
        const glass=side===2?'#779499':side===3?'#566e79':'#486573';
        poly([[ax,low,az],[bx,low,bz],[bx,high,bz],[ax,high,az]],glass);
        for(let k=1;k<6;k++){const f=k/6;edge([ax+(bx-ax)*f,low,az+(bz-az)*f],[ax+(bx-ax)*f,high,az+(bz-az)*f],'#afbab0',.9)}
        for(let floor=low+2;floor<high;floor+=2.3)edge([ax,floor,az],[bx,floor,bz],'#3f5963',1);
        edge([ax,low,az],[ax,high,az],'#e5bd86',2.2);
      }
      if(eye[1]>high)poly(corners.map(([a,b])=>[a,high,b]),'#bea883');
      if(tier===tiers-1 && i===0){edge([x,h,z],[x,h+9,z],'#465258',2.6)}
    }
  }
}
export function drawFrame(c,frame){
  c.save();c.scale(c.canvas.width/W,c.canvas.height/H);c.lineJoin='round';c.lineCap='round';
  const t=frame/30;
  if(t<4.8)desert(c,t);else city(c,t-4.8);
  const flare=1-Math.min(1,Math.abs(t-4.8)/.17);
  if(flare>0){c.fillStyle=`rgba(255,225,167,${flare*.66})`;c.fillRect(0,0,W,H)}
  c.restore()
}
