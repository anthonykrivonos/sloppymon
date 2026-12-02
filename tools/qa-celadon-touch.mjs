// QA only. Send touch PointerEvents to actual, hit-tested controls. Never call a game API.
// Native list containers are scrolled as a swipe would; no OS touchscreen, picker or momentum is emulated.
export function touchInput({win,doc,emit,assert,diag}) {
  const counts={tap:0,stickEngagements:0,stickUpdates:0,internalScrolls:0,observedKeydowns:0,regrips:0};
  let held=null;
  const size=()=>[win().innerWidth,win().innerHeight];
  const brief=e=>e?.getAttribute('data-fu')||e?.getAttribute('class')||e?.tagName;
  const rect=(e)=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(x=>Math.round(x*100)/100)};
  const rootOkay=()=>{const w=win(),d=doc(),r=d.querySelector('#game').getBoundingClientRect();
    const locked=Math.abs(w.scrollX)<1&&Math.abs(w.scrollY)<1&&Math.abs(r.x)<1&&Math.abs(r.y)<1&&Math.abs(r.width-w.innerWidth)<2&&Math.abs(r.height-w.innerHeight)<2;
    assert(locked,`Game surface moved: ${JSON.stringify([w.scrollX,w.scrollY,...rect(d.querySelector('#game')),...size()])}`);
  };
  function ptr(el,type,id,x,y,extra={}) {
    return el.dispatchEvent(new (win().PointerEvent)(type,{pointerType:'touch',pointerId:id,button:0,buttons:type==='pointerup'||type==='pointercancel'||type==='click'?0:1,isPrimary:id!==32,bubbles:true,cancelable:true,clientX:x,clientY:y,...extra}));
  }
  // Only touch an element when document.elementFromPoint returns it or one of its painted children.
  function findPoint(el,allowScroll=true) {
    assert(el&&!el.closest('[hidden],[inert]')&&!el.disabled,`Unavailable touch element ${brief(el)}`);
    const hotspot=el.matches('g[data-fu=town]')?el.querySelector('circle'):el;
    function propose() {
      const r=hotspot.getBoundingClientRect();let x0=Math.max(0,r.left),x1=Math.min(win().innerWidth,r.right),y0=Math.max(0,r.top),y1=Math.min(win().innerHeight,r.bottom);
      for(let p=hotspot.parentElement;p&&p!==doc().body;p=p.parentElement){const s=win().getComputedStyle(p),z=p.getBoundingClientRect();if(/^(hidden|clip|auto|scroll)$/.test(s.overflowY)){y0=Math.max(y0,z.top);y1=Math.min(y1,z.bottom);}if(/^(hidden|clip|auto|scroll)$/.test(s.overflowX)){x0=Math.max(x0,z.left); x1=Math.min(x1,z.right);}}
      if(x1-x0<2||y1-y0<2)return null;
      for(const a of [.5,.26,.74,.1,.9])for(const b of [.5,.26,.74,.1,.9]){const x=x0+(x1-x0)*a,y=y0+(y1-y0)*b,hit=doc().elementFromPoint(x,y);if(hit&&(el===hit||el.contains(hit)))return {hit,x,y};}return null;
    }
    let found=propose();if(!found&&allowScroll){for(let p=el.parentElement;p&&p!==doc().body;p=p.parentElement){if(!/^(auto|scroll)$/.test(win().getComputedStyle(p).overflowY)||p.scrollHeight<=p.clientHeight+1)continue;const a=hotspot.getBoundingClientRect(),b=p.getBoundingClientRect(),before=p.scrollTop;p.scrollBy({top:a.y+a.height/2-b.y-b.height/2,behavior:'instant'});if(Math.abs(before-p.scrollTop)>1){counts.internalScrolls++;emit('touch-list-scroll',{container:brief(p),before,after:p.scrollTop,for:brief(el),val:el.dataset.val||null,viewport:size()});}found=propose();if(found)break;}}
    if(!found){const rr=rect(el),hit=doc().elementFromPoint(Math.max(0,Math.min(win().innerWidth-1,rr[0]+rr[2]/2)),Math.max(0,Math.min(win().innerHeight-1,rr[1]+rr[3]/2)));throw Error('Not touch-reachable '+brief(el)+':'+(el.dataset.val||'')+' rect='+rr+' hit='+brief(hit)+' viewport='+size());}
    rootOkay(); return found;
  }
  function tap(el,op,val) {
    const {hit,x,y}=findPoint(el); counts.tap++;
    emit('click',{op,...(val===undefined?{}:{val}),input:'touch-hit-test',x,y,targetBox:rect(el),hit:brief(hit),viewport:size()});
    ptr(hit,'pointerdown',21,x,y); ptr(hit,'pointerup',21,x,y); ptr(hit,'click',21,x,y);
    rootOkay();
  }
  function move(sx,sz,room) {
    if(!sx&&!sz){if(held){ptr(win(),'pointerup',31,held.x,held.y);ptr(win(),'pointerup',32,held.bx,held.by);held=null;}return;}
    // A real blur/visibility reset releases the game's contacts. Do not assume a prior
    // pointerdown is still held after Continue or focus changes; re-grip the visible pad.
    if(held&&!doc().querySelector('.fu-touch-run').classList.contains('held')){move(0,0,room);counts.regrips++;}
    const yaw=room?0:diag().camera.yaw;
    if(held&&held.sx===sx&&held.sz===sz&&Math.abs(held.yaw-yaw)<1e-9)return;
    const stick=doc().querySelector('.fu-stick'),b=doc().querySelector('.fu-touch-run'),r=stick.getBoundingClientRect(),L=Math.hypot(sx,sz),d=r.width*.395;
    const x=r.left+r.width/2+d*(Math.cos(yaw)*sx-Math.sin(yaw)*sz)/L,y=r.top+r.height/2+d*(Math.sin(yaw)*sx+Math.cos(yaw)*sz)/L;
    if(!held){const hit=doc().elementFromPoint(x,y);assert(hit&&stick.contains(hit),'Pad not hit-testable on contact');const bp=findPoint(b,false);assert(r.width>=44&&r.height>=44&&b.getBoundingClientRect().height>=44,'Pad or B smaller than 44 CSS pixels');ptr(stick,'pointerdown',31,x,y);ptr(bp.hit,'pointerdown',32,bp.x,bp.y);assert(b.classList.contains('held'),'B did not engage');held={bx:bp.x,by:bp.y};counts.stickEngagements++;}
    else ptr(stick,'pointermove',31,x,y);
    Object.assign(held,{x,y,sx,sz,yaw});counts.stickUpdates++;
  }
  function observe(){win().addEventListener('keydown',e=>{counts.observedKeydowns++;emit('unexpected-keydown',{code:e.code})},true);}
  function dragCamera(dx,dy){const can=doc().querySelector('#world'),{hit,x,y}=findPoint(can,false);assert(hit===can,'Camera drag covered');ptr(can,'pointerdown',41,x,y);const a=diag().camera;ptr(can,'pointermove',42,x+dx+12,y+dy+5);const other=diag().camera;assert(other.yaw===a.yaw&&other.pitch===a.pitch,'A second pointer hijacked the camera');ptr(can,'pointermove',41,x+dx,y+dy);ptr(can,'pointercancel',41,x+dx,y+dy);const end=diag().camera;ptr(can,'pointermove',41,x+dx+24,y+dy+5);const after=diag().camera;assert(after.yaw===end.yaw&&after.pitch===end.pitch,'Cancelled drag stuck');return {yaw0:a.yaw,pitch0:a.pitch,yaw1:end.yaw,pitch1:end.pitch};}
  function guards(){const w=win(),c=doc().querySelector('#world'),{x,y}=findPoint(c,false);const touch=(id,dy)=>new w.Touch({identifier:id,target:c,clientX:x,clientY:y+dy});
    const send=(type,touches)=>{const e=new w.TouchEvent(type,{touches,targetTouches:touches,changedTouches:touches,bubbles:true,cancelable:true});c.dispatchEvent(e);return e.defaultPrevented};
    send('touchstart',[touch(51,0)]);const pan=send('touchmove',[touch(51,28)]),pinch=send('touchmove',[touch(51,8),touch(52,32)]);send('touchend',[]);
    const dd=new w.MouseEvent('dblclick',{bubbles:true,cancelable:true,clientX:x,clientY:y});c.dispatchEvent(dd);const gesture=new w.Event('gesturechange',{bubbles:true,cancelable:true});c.dispatchEvent(gesture);
    rootOkay();assert(pan&&pinch&&dd.defaultPrevented&&gesture.defaultPrevented,'Unprotected field gesture');return {pan,pinch,doubleTap:dd.defaultPrevented,gestureChange:gesture.defaultPrevented,scale:w.visualViewport?.scale};}
  return {tap,move,observe,dragCamera,guards,counts,size,rootOkay,rect};
}
