{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,fine=matchMedia('(hover:hover)').matches;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;

/* ---------- The opening: a noise image that wears down and heals ----------
   Each frame is made from the frame before it. Blocks of the picture are dragged along with the
   pointer, red, green and blue at slightly different speeds, and a little of the original noise
   is mixed back in. Moving lowers that share, resting raises it. */
const cv=$('#noise'),gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
let frame=()=>{},hush=0;
if(gl){
  const V=`#version 300 es
in vec2 p;out vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0,1);}`;
  const N=`
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float field(vec2 u,vec2 r,float t,float sd){vec2 p=(u-.5)*vec2(r.x/r.y,1.)*1.55+sd;
 vec2 q=vec2(fbm(p+t*.05),fbm(p+vec2(5.2,1.3)-t*.04));vec2 w=vec2(fbm(p+2.6*q+vec2(1.7,9.2)+t*.03),fbm(p+2.6*q+vec2(8.3,2.8)));
 float f=fbm(p+2.9*w);f=smoothstep(.24,.8,f);f=pow(f,1.7)*1.25;
 float g=h(floor(u*r*.62)+sd);f+=(g-.5)*(.16+.55*f);
 return clamp(f*mix(.45,1.,smoothstep(.0,.55,u.y)),0.,1.);}`;
  const A=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D s;uniform vec2 r,m,v;uniform float t,l,k,sd,first;${N}
void main(){
 vec2 a=vec2(r.x/r.y,1.);float z=r.y/34.;vec2 c=(floor(u*r/z)+.5)*z/r;
 float big=h(floor(c*r/z/3.)+floor(t*.7));vec2 d=(mix(u,c,.8)-m)*a;
 float near=exp(-dot(d,d)*mix(7.,20.,big));vec2 f=v*near*mix(.5,1.35,h(c*91.));
 float b=floor(u.y*46.),q=h(vec2(b,floor(t*1.3)));f.x+=step(1.-.2*l,q)*(h(vec2(b,3.))-.5)*.012*l;
 f.y+=(fbm(c*5.+t*.1)-.48)*.0035*l;
 vec3 e=vec3(texture(s,u-f).r,texture(s,u-f*1.25).g,texture(s,u-f*1.55).b);
 float y=field(u,r,t,sd);o=vec4(mix(e,vec3(y),max(first,k)),1.);}`;
  const B=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D s;uniform float dim;
void main(){vec3 c=texture(s,u).rgb;float y=dot(c,vec3(.33));c=mix(vec3(y),c,1.7);c*=mix(.42,1.,smoothstep(.04,.52,u.y))*mix(.38,1.,smoothstep(1.,.84,u.y));o=vec4(clamp(c,0.,1.)*dim+.035,1.);}`;
  const prog=f=>{const P=gl.createProgram();for(const [k,s] of [[gl.VERTEX_SHADER,V],[gl.FRAGMENT_SHADER,f]]){const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);gl.attachShader(P,x)}gl.bindAttribLocation(P,0,'p');gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P)||'shader');const U={};for(const n of ['s','r','m','v','t','l','k','sd','first','dim'])U[n]=gl.getUniformLocation(P,n);return {P,U}};
  try{
    const a=prog(A),b=prog(B),float=gl.getExtension('EXT_color_buffer_float');gl.getExtension('OES_texture_float_linear');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    let T=[],W=0,H=0,first=1,seed=Math.random()*40,scale=1;
    const size=()=>{const w=cv.clientWidth,h=cv.clientHeight,k=Math.min(devicePixelRatio||1,1.5,1700/Math.max(w,h))*scale;W=cv.width=Math.max(2,w*k|0);H=cv.height=Math.max(2,h*k|0);
      T.forEach(x=>{gl.deleteTexture(x.t);gl.deleteFramebuffer(x.f)});T=[0,1].map(()=>{const t=gl.createTexture(),f=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);
        float?gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,W,H,0,gl.RGBA,gl.HALF_FLOAT,null):gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT],[gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT]])gl.texParameteri(gl.TEXTURE_2D,k,v);
        gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return {t,f}});first=1};
    size();let rw;addEventListener('resize',()=>{clearTimeout(rw);rw=setTimeout(size,150)});
    let L=.0,mx=.7,my=.5,tx=.7,ty=.5,moved=-1e4,slow=0;
    const at=e=>{const q=cv.getBoundingClientRect();tx=(e.clientX-q.left)/q.width;ty=1-(e.clientY-q.top)/q.height;moved=performance.now()};
    addEventListener('pointermove',at,{passive:true});
    const top=$('#top');top.addEventListener('pointerdown',e=>{at(e);L=clamp(L+.35)});
    /* easter egg: every letter you type shakes the picture; Enter grows a new one */
    addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||scrollY>innerHeight*.6)return;if(e.key.length===1&&e.key!==' '){L=clamp(L+.22);mx=Math.random();my=Math.random();tx=mx+(Math.random()-.5)*.5;ty=my+(Math.random()-.5)*.2;moved=performance.now()}else if(e.key==='Enter'&&document.activeElement===document.body)seed=Math.random()*40});
    frame=(now,dt)=>{if(scrollY>innerHeight*1.02)return;const s=Math.min(3,dt/16.7);
      if(now-moved>2600&&!calm){const q=now/1000;tx=.5+.42*Math.sin(q*.53)*Math.cos(q*.17);ty=.55+.36*Math.sin(q*.41+1.3)}   /* it wanders alone when nobody moves it */
      const ox=mx,oy=my,e=1-Math.pow(.86,s);mx=lerp(mx,tx,e);my=lerp(my,ty,e);const vx=clamp(mx-ox,-.05,.05),vy=clamp(my-oy,-.05,.05),sp=Math.hypot(vx,vy);
      L=clamp(L+sp*1.1*s,0,1);L*=Math.pow(.985,s);
      gl.viewport(0,0,W,H);gl.useProgram(a.P);gl.bindFramebuffer(gl.FRAMEBUFFER,T[1].f);gl.bindTexture(gl.TEXTURE_2D,T[0].t);
      gl.uniform2f(a.U.r,W,H);gl.uniform2f(a.U.m,mx,my);gl.uniform2f(a.U.v,vx,vy);gl.uniform1f(a.U.t,calm?1:now/1000);gl.uniform1f(a.U.l,calm?0:L);gl.uniform1f(a.U.k,1-Math.pow(1-lerp(.022,.005,Math.min(1,L*1.6)),s));gl.uniform1f(a.U.sd,seed);gl.uniform1f(a.U.first,first);gl.drawArrays(gl.TRIANGLES,0,3);first=0;T.reverse();
      gl.useProgram(b.P);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,T[0].t);gl.uniform1f(b.U.dim,(1-.75*clamp(scrollY/innerHeight))*(1-.5*hush));gl.drawArrays(gl.TRIANGLES,0,3);
      if(dt>30&&++slow>50&&scale>.45){scale*=.72;slow=0;size()}};   /* slower machines get a smaller picture, not a slower one */
  }catch(e){console.warn(e)}
}

/* ---------- Scroll ---------- */
let lenis=null;if(!calm&&window.Lenis)lenis=new Lenis({lerp:.085,wheelMultiplier:.95});
/* a link lands with the project's name near the top, and the ground does not flicker through the projects on the way */
const main=$('#main');let locked=false,bg='#ffffff',ink='#0d0d0d';
const place=()=>{main.style.setProperty('--bg',bg);main.style.setProperty('--ink',ink)};
const spot=t=>{if(t.id==='top')return 0;if(t.id==='work')return innerHeight;const h=t.querySelector('h2')||t.querySelector('p')||t;return Math.max(0,h.getBoundingClientRect().top+scrollY-innerHeight*.17)};
const go=t=>{const y=spot(t),end=()=>{const d=spot(t);if(Math.abs(d-scrollY)>3)lenis?lenis.scrollTo(d,{immediate:true,force:true}):scrollTo(0,d);locked=false;place()};
  if(t.dataset.bg){locked=true;bg=t.dataset.bg;ink=t.dataset.ink}
  if(lenis){lenis.scrollTo(y,{duration:Math.min(2,1.1+Math.abs(y-scrollY)/14000),easing:x=>x<.5?8*x**4:1-(-2*x+2)**4/2,lock:true,onComplete:end});setTimeout(()=>{if(locked){locked=false;place()}},2600)}else{scrollTo(0,y);end()}};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]'),t=a&&$(a.getAttribute('href'));if(!t)return;e.preventDefault();try{history.replaceState(null,'',a.getAttribute('href'))}catch(x){}go(t)});
addEventListener('load',()=>{const t=location.hash.length>1&&document.getElementById(location.hash.slice(1));if(t)setTimeout(()=>go(t),200)});

const seen=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');seen.unobserve(e.target)}}),{rootMargin:'0px 0px -9% 0px'});
$$('figure,.up').forEach(x=>seen.observe(x));
/* the whole page takes the ground of the project you are in */
const ground=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting&&!locked){bg=e.target.dataset.bg;ink=e.target.dataset.ink;place()}}),{rootMargin:'-55% 0px -44% 0px'});
$('#work').dataset.bg='#ffffff';$('#work').dataset.ink='#0d0d0d';$$('[data-bg]').forEach(x=>ground.observe(x));

const scene=$('.scene'),gens=$$('.gens img'),names=$$('.g span');
const figs=$$('figure[data-d]').map(el=>({el,d:+el.dataset.d,y:0})),pin=$('.pin'),st=$$('.states img');let pinT=0,pinH=1,scT=0,scH=1,vh=innerHeight,narrow=false;
const measure=()=>{vh=innerHeight;narrow=innerWidth<701;figs.forEach(f=>f.el.style.transform='');figs.forEach(f=>{const r=f.el.getBoundingClientRect();f.mid=r.top+scrollY+r.height/2});const r=pin.getBoundingClientRect();pinT=r.top+scrollY;pinH=r.height-vh;const c=scene.getBoundingClientRect();scT=c.top+scrollY;scH=c.height-vh};
new ResizeObserver(measure).observe(main);addEventListener('load',measure);

/* ---------- Film: plays only while you can see it, click to pause ---------- */
const film=$('.film video');let paused=calm;if(calm)film.controls=true;else{new IntersectionObserver(es=>{if(es[0].isIntersecting&&!paused)film.play().catch(()=>{film.controls=true});else film.pause()},{threshold:.15}).observe(film);film.addEventListener('click',()=>{paused=!film.paused;paused?film.pause():film.play()})}

/* ---------- Index pictures ---------- */
const peek=$('#peek'),links=$$('#work a');let px=0,py=0,qx=0,qy=0,on=false;
if(fine&&!calm){peek.innerHTML=links.map(a=>`<img src="${a.dataset.p}" alt="">`).join('');const im=[...peek.children];
  $('#work').addEventListener('pointermove',e=>{qx=e.clientX;qy=e.clientY},{passive:true});
  links.forEach((a,i)=>{a.addEventListener('pointerenter',e=>{if(!on){px=e.clientX;py=e.clientY}on=true;peek.classList.add('on');im.forEach((x,j)=>x.classList.toggle('on',i===j))});a.addEventListener('pointerleave',()=>{on=false;peek.classList.remove('on')})})}

/* ---------- Cursor: a text caret ----------
   It takes the size of the text under it, leans with speed like an italic, fills up into a block over links,
   and blinks at rest. What you type appears beside it. */
let cursor=()=>{};
if(fine&&!calm){
  const cu=document.createElement('div');cu.id='cur';cu.setAttribute('aria-hidden','true');cu.innerHTML='<i></i><span></span>';document.body.append(cu);const [bar,say]=cu.children,rootEl=document.documentElement;
  let X=0,Y=0,ox=0,lean=0,w=2,hh=26,W=2,H=26,on=false,still=0,press=0,said='',quiet=0;
  /* over a picture the line is black or white, whichever stands out from the spot below it */
  const maps=new WeakMap(),shade=im=>{let m=maps.get(im);if(!m){if(!im.complete||!im.naturalWidth)return '';const w=48,h=Math.max(1,Math.round(48*im.naturalHeight/im.naturalWidth)),c=document.createElement('canvas');c.width=w;c.height=h;
      try{const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,w,h);m={w,h,d:x.getImageData(0,0,w,h).data}}catch(e){return ''}maps.set(im,m)}
    const r=im.getBoundingClientRect(),i=(clamp((Y-r.top)/r.height*m.h|0,0,m.h-1)*m.w+clamp((X-r.left)/r.width*m.w|0,0,m.w-1))*4;return m.d[i]*.3+m.d[i+1]*.59+m.d[i+2]*.11>140?'#000':'#fff'};
  /* only real text counts: the pointer has to be on the lines, not on the empty box around them */
  const under=t=>{const link=t.closest?.('a,button,video'),img=t.closest?.('.m,.film,.states,.gens,#top')&&!(link&&link.tagName==='A');let s=0;const el=link&&link.tagName==='A'?(link.querySelector('span')||link):t;
    if(!img&&[...el.childNodes].some(n=>n.nodeType===3&&n.data.trim()))s=parseFloat(getComputedStyle(el).fontSize);
    const A=link&&link.tagName==='A';H=s?clamp(s*1.12,20,170):26;W=A?clamp(s*.5,10,60):H>70?3:2;
    const tone=!A&&t.tagName==='IMG'?shade(t):'';
    cu.className=(A?'block':tone?'':img||link?'pic':'')+(on?' on':'');cu.style.setProperty('--c',tone||(img||link?'#fff':ink));cu.style.setProperty('--b',img||link?'transparent':bg)};
  addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;if(!on){on=true;ox=e.clientX;rootEl.classList.add('nocur')}X=e.clientX;Y=e.clientY;still=performance.now();under(e.target)},{passive:true});
  let sc;addEventListener('scroll',()=>{if(!on||sc)return;sc=setTimeout(()=>{sc=0;const t=document.elementFromPoint(X,Y);if(t)under(t)},90)},{passive:true});
  rootEl.addEventListener('pointerleave',()=>{on=false;cu.classList.remove('on');rootEl.classList.remove('nocur')});
  addEventListener('pointerdown',()=>{press=1});
  addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||!on)return;if(e.key==='Backspace')said=said.slice(0,-1);else if(e.key.length===1&&e.key!==' ')said=(said+e.key).slice(-24);else return;say.textContent=said;quiet=still=performance.now();say.classList.add('on')});
  cursor=(now,dt)=>{if(!on)return;const f=dt/16.7,e=1-Math.pow(.78,f),v=(X-ox)/f;ox=X;lean+=(clamp(v*.55,-24,24)-lean)*(1-Math.pow(.84,f));press*=Math.pow(.86,f);w+=(W-w)*e;hh+=(H-hh)*e;
    if(said&&now-quiet>1500){say.classList.remove('on');if(now-quiet>2000){said='';say.textContent=''}}
    cu.style.transform=`translate3d(${X}px,${Y}px,0)`;bar.style.width=w.toFixed(2)+'px';bar.style.height=hh.toFixed(2)+'px';
    bar.style.transform=`translate(-50%,-50%) skewX(${(-lean).toFixed(2)}deg) scaleY(${(1-press*.45).toFixed(3)})`;
    bar.style.opacity=now-still>700&&(now-still-700)%1060<480?0:1};
}

let prev=performance.now();
const loop=now=>{const dt=Math.min(100,now-prev);prev=now;lenis&&lenis.raf(now);frame(now,dt);angel(now,dt);cursor(now,dt);
  const y=scrollY;
  if(!calm&&!narrow)for(const f of figs){const o=f.mid-y-vh/2;if(Math.abs(o)<vh*1.6)f.el.style.transform=`translate3d(0,${(o*f.d).toFixed(1)}px,0)`}
  const q=clamp((y-pinT)/pinH)*(st.length-1)*1.08;st.forEach((s,i)=>{if(i)s.style.opacity=clamp((q-(i-1)-.35)/.3)});
  const z=clamp((y-scT)/scH)*2.9-.45;gens.forEach((s,i)=>{const o=clamp((z-(i-1)-.3)/.4);if(i)s.style.opacity=o});
  names.forEach((s,i)=>{const o=i?clamp((z-(i-1)-.3)/.4):1,x=i<2?clamp((z-i-.3)/.4):0,k=o*o*(3-2*o),q=x*x*(3-2*x);s.style.transform=`translateY(${((1-k)-q)*110}%)`});
  if(fine){const e=1-Math.pow(.9,dt/16.7);px=lerp(px,qx,e);py=lerp(py,qy,e);peek.style.transform=`translate3d(${((px/innerWidth-.5)*innerWidth*.05).toFixed(1)}px,${py.toFixed(1)}px,0) translate(0,-50%) rotate(${clamp((qy-py)*.03,-6,6)}deg)`}
  requestAnimationFrame(loop)};
requestAnimationFrame(loop);
/* the name is as wide as the window, whatever the typeface */
const name=$('#top h1'),fit=()=>{if(innerWidth<701){name.style.fontSize='';return}name.style.fontSize='100px';const w=[...name.querySelectorAll('span')].reduce((a,s)=>a+s.offsetWidth,0)+22;name.style.fontSize=Math.min((innerWidth-2*parseFloat(getComputedStyle($('#top')).paddingLeft))/w*100,innerHeight*.5)+'px'};
fit();addEventListener('resize',fit);document.fonts?.ready.then(fit);
requestAnimationFrame(()=>name.classList.add('in'));

/* ---------- Easter egg: anjinho means little angel ----------
   Type lilangel anywhere and the twelve letters of the name, and only those, build an angel that flies.
   A robe, o head, e face, o halo, i and j legs, d h n and P r n feathers. Letters are only moved, turned and
   scaled evenly, never squeezed or mirrored. */
const topEl=$('#top'),D2R=Math.PI/180;
const letters=[...name.querySelectorAll('b')].map((el,i)=>({el,i,c:el.textContent,x:0,y:0,r:0,s:1,cx:0,cy:0}));
let halo=0,free=false,beat=0,tilt=0,FX=0,FY=0,tgx=-1,tgy=0,tgt=-1e5,Z={W:1,H:1,em:1,ox:0,oy:0,S:1};
const put=l=>{l.el.style.transform=Math.abs(l.x)+Math.abs(l.y)+Math.abs(l.s-1)+Math.abs(l.r)<.02?'none':`translate3d(${l.x.toFixed(2)}px,${l.y.toFixed(2)}px,0) rotate(${l.r.toFixed(2)}deg) scale(${l.s.toFixed(4)})`};
const pen=document.createElement('canvas').getContext('2d');
const rest=()=>{const o=name.getBoundingClientRect(),t=topEl.getBoundingClientRect(),st=getComputedStyle(name),em=parseFloat(st.fontSize);
  letters.forEach(l=>{l.el.style.transform='none'});pen.font=`${st.fontWeight} 200px ${st.fontFamily}`;
  letters.forEach(l=>{const r=l.el.getBoundingClientRect(),m=pen.measureText(l.c);l.cx=r.left-o.left+r.width/2;l.cy=r.top-o.top+r.height/2;
    /* where the ink sits inside its box, in ems */
    l.w=(m.actualBoundingBoxRight+m.actualBoundingBoxLeft)/200;l.h=(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)/200;l.dx=((m.actualBoundingBoxRight-m.actualBoundingBoxLeft)/2)/200-r.width/em/2;l.dy=((m.fontBoundingBoxAscent-m.fontBoundingBoxDescent)-(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent))/400});
  letters.forEach(put);Z={W:t.width,H:t.height,em,ox:o.left-t.left,oy:o.top-t.top,S:Math.min(t.width/3.45,t.height/2.5)}};
setTimeout(()=>{name.classList.add('free');rest();free=true},calm?50:1900);addEventListener('resize',()=>{if(free){halo=0;setTimeout(rest,60)}});document.fonts?.ready.then(()=>{if(free)rest()});
const fly=()=>{if(!free||halo)return;rest();halo=performance.now();beat=0;FX=Z.W/2;FY=Z.H*.55;tgt=-1e5};
topEl.addEventListener('click',()=>{if(halo&&performance.now()-halo>500)halo=0});
topEl.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;tgx=e.clientX;tgy=e.clientY;tgt=performance.now()},{passive:true});
let spelt='';addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.key.length>1)return;spelt=(spelt+e.key.toLowerCase()).slice(-8);if(spelt!=='lilangel')return;spelt='';
  if(scrollY<innerHeight*.05)fly();else if(lenis)lenis.scrollTo(0,{duration:1.6,onComplete:fly});else{scrollTo(0,0);fly()}});

/* the body plan, in ems around the shoulders: [x, y, turn, size] */
const plan=()=>{const f=calm?.35:Math.sin(beat)+.18*Math.sin(beat*2+.5),g=calm?.3:Math.sin(beat-.6),k=calm?0:Math.sin(beat-1.5),P=[];
  /* each wing is a jointed arm; the letters hang from it like feathers, big at the shoulder and small at the tip */
  const wing=(side,ids)=>{let X=.31,Y=-.12;const turn=[21+19*f,15+25*g,8+31*k];
    ids.forEach(([i,size],n)=>{const l=letters[i],t=turn[n]*D2R,w=l.w*size+.105,c=Math.cos(t),s=Math.sin(t),H=l.h*size/2;
      P[i]=[side*(X+c*w/2+s*H),Y-s*w/2+c*H,-side*turn[n],size];X+=c*w;Y-=s*w})};
  wing(-1,[[2,.86],[10,.72],[6,.66]]);wing(1,[[0,.86],[3,.9],[9,.66]]);
  P[5]=[0,.3,0,1.02];P[4]=[0,-.31,0,.62];P[1]=[.004,-.31,-14,.27];P[11]=[0,-.655+.02*k,0,.36];
  P[8]=[-.13,.9,8+7*k,.46];P[7]=[.13,.93,-8+7*k,.46];return P};

const angel=(now,dt)=>{if(!free||scrollY>innerHeight)return;const f=dt/16.7,t=now-halo;if(halo&&(t>30000||scrollY>innerHeight*.35))halo=0;const up=!!halo;
  hush+=((up?1:0)-hush)*(1-Math.pow(.965,f));if(!calm)beat+=dt*.005;
  let plans,co=1,si=0;
  if(up){plans=plan();
    /* it wanders, and comes to look at your pointer */
    const follow=now-tgt<2500&&t>2200,m=Z.S*1.62,wx=follow?tgx:Z.W*(.5+.24*Math.sin(t*.00042)),wy=follow?tgy:Z.H*(.52+.07*Math.sin(t*.00083)),ex=calm?Z.W/2:clamp(wx,Math.min(m,Z.W/2),Math.max(Z.W-m,Z.W/2)),ey=calm?Z.H*.54:clamp(wy,Math.min(Z.S*.95,Z.H/2),Math.max(Z.H-Z.S*1.2,Z.H*.52)),q=1-Math.pow(.982,f),vx=(ex-FX)*q;
    FX+=vx;FY+=(ey-FY)*q;tilt+=(clamp(vx/f/Z.S*2600,-24,24)-tilt)*(1-Math.pow(.95,f));co=Math.cos(tilt*D2R);si=Math.sin(tilt*D2R)}
  const lift=calm?0:Math.cos(beat-.3)*Z.S*.05;
  for(const l of letters){let x=0,y=0,r=0,s=1;
    if(up&&t>l.i*55){const [X,Y,R,A]=plans[l.i];s=A*Z.S/Z.em;r=R+tilt;const u=r*D2R,c=Math.cos(u),n=Math.sin(u),px=l.dx*Z.em*s,py=l.dy*Z.em*s;
      x=FX-Z.ox+(X*co-Y*si)*Z.S-l.cx-(px*c-py*n);y=FY+lift-Z.oy+(X*si+Y*co)*Z.S-l.cy-(px*n+py*c)}
    /* a slow gathering, then a tight body */
    const g=calm?1:up?1-Math.pow(lerp(.94,.72,clamp((t-l.i*55-500)/1500)),f):1-Math.pow(.91+.003*l.i,f);
    l.x+=(x-l.x)*g;l.y+=(y-l.y)*g;l.r+=(r-l.r)*g;l.s+=(s-l.s)*g;put(l)}};
console.log('Pedro Anjinho\nPress Enter on the opening to grow a new image. Any other key shakes it.');
}
