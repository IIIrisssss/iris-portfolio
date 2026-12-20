import {backgroundValue,gradientValue,paintBackground,parseBackground} from './background-css.js?v=crisp-preview';
import {cssRgba} from './palette.js';

const initialStops = () => [
  {color:['#ff00ae',30],position:0},
  {color:['#530072',0],position:40},
  {color:['#360069',0],position:70},
  {color:['#ff8800',40],position:100},
];
const clamp = (value,max)=>Math.min(max,Math.max(0,value));

export function backgroundEditor(onEdit,notify) {
  const root = document.createElement('div');
  root.className = 'bg-editor';
  root.innerHTML = `
    <div class="bg-modes" role="group" aria-label="背景类型">
      <button class="compact-button" type="button" data-mode="solid">纯色</button>
      <button class="compact-button" type="button" data-mode="gradient">线性渐变</button>
    </div>
    <div class="bg-base"></div>
    <div class="bg-gradient-settings" hidden>
      <div class="bg-gradient-card">
      <div class="bg-angle">角度 <input type="range" min="0" max="360" step="1" aria-label="渐变角度滑杆"><input type="number" min="0" max="360" step="any" aria-label="渐变角度"><span>°</span></div>
      <div class="bg-angle-presets" aria-label="预设角度">
        ${[0,90,144,180].map(angle=>`<button type="button" class="compact-button" data-angle="${angle}">${angle}°</button>`).join('')}
      </div>
      </div>
      <div class="bg-gradient-card">
      <div class="bg-stops-header"><span>渐变色标</span><button type="button" class="compact-button" data-action="add">＋ 添加色标</button></div>
      <div class="bg-gradient-track" role="group" aria-label="拖动渐变色标"><div class="bg-stop-rail"></div></div>
      <div class="bg-stops"></div>
      <div class="bg-stop-actions"><button type="button" class="compact-button" data-action="reset">重置渐变</button></div>
      </div>
    </div>
    <label class="bg-css-label">CSS 背景值<textarea rows="3" spellcheck="false" placeholder="rgba(…) 或 linear-gradient(…)"></textarea></label>
    <p class="bg-error" role="status" hidden></p>
    <div class="bg-css-actions">
      <button type="button" class="compact-button" data-action="apply">应用 CSS</button>
      <button type="button" class="compact-button" data-action="copy">复制背景值</button>
    </div>
    <details class="bg-extra"><summary>其他导出格式</summary><div class="bg-css-actions">
      <button type="button" class="compact-button" data-action="css">复制 CSS 规则</button>
      <button type="button" class="compact-button" data-action="json">复制 JSON</button>
      <button type="button" class="compact-button" data-action="png">下载背景 PNG</button>
    </div></details>
  `;
  const find = selector=>root.querySelector(selector);
  const css = find('textarea');
  const error = find('.bg-error');
  const range = find('.bg-angle input[type=range]');
  const angleInput = find('.bg-angle input[type=number]');
  let state;
  let savedStops;
  let dirty = false;
  let activeStop = 0;

  function colorControls(name,value,change) {
    const block = document.createElement('div');
    block.className = 'color-row bg-color';
    block.innerHTML = `<span>${name}</span><div class="color-inputs">
      <input type="color" aria-label="${name}取色">
      <input type="text" maxlength="7" aria-label="${name}色值" spellcheck="false">
      <span class="opacity-input"><input type="number" min="0" max="100" step="any" aria-label="${name}不透明度"><span aria-hidden="true">%</span></span>
    </div>`;
    const [picker,hex,alpha] = block.querySelectorAll('input');
    picker.value = value[0];
    hex.value = value[0].toUpperCase();
    alpha.value = value[1];
    picker.addEventListener('input',()=>{
      hex.value = picker.value.toUpperCase();
      change([picker.value,value[1]]);
    });
    hex.addEventListener('input',()=>{
      const entered = /^#?[\da-f]{6}$/i.test(hex.value) ? '#'+hex.value.replace(/^#/,'').toLowerCase() : null;
      if (!entered) return;
      picker.value = entered;
      change([entered,value[1]]);
    });
    hex.addEventListener('blur',()=>{hex.value=value[0].toUpperCase();});
    alpha.addEventListener('input',()=>{
      if (alpha.value!=='' && Number.isFinite(alpha.valueAsNumber)) change([value[0],clamp(alpha.valueAsNumber,100)]);
    });
    alpha.addEventListener('blur',()=>{alpha.value=value[1];});
    return block;
  }

  function commit() {
    dirty = false;
    error.hidden = true;
    css.removeAttribute('aria-invalid');
    updateCss();
    onEdit(structuredClone(state));
  }

  function updateCss() {
    const value = backgroundValue(state);
    if (!dirty) css.value = value;
    if (state.stops) {
      const track = find('.bg-gradient-track');
      const adjustedPosition = percent=>`calc(${percent}% + ${1-percent/50} * var(--track-radius))`;
      const gradient = gradientValue({...state,angle:90},adjustedPosition);
      track.style.backgroundImage = `${gradient}, linear-gradient(${cssRgba(state.base)},${cssRgba(state.base)})`;
      for (const [index,handle] of [...find('.bg-stop-rail').children].entries()) {
        const stop = state.stops[index];
        handle.style.left = stop.position+'%';
        handle.style.setProperty('--stop-color',stop.color[0]);
        handle.setAttribute('aria-valuenow',String(stop.position));
        handle.title = `色标 ${index+1} · 位置 ${stop.position}%`;
      }
    }
  }

  function drawControls() {
    const gradient = !!state.stops;
    for (const button of root.querySelectorAll('[data-mode]')) {
      button.setAttribute('aria-pressed',String((button.dataset.mode==='gradient')===gradient));
    }
    find('.bg-gradient-settings').hidden = !gradient;
    find('.bg-base').replaceChildren(colorControls('底色',state.base,color=>{
      state.base.splice(0,2,...color);
      commit();
    }));
    range.value = angleInput.value = state.angle;
    drawStops();
    updateCss();
  }

  function drawSelectedStop() {
    const list = find('.bg-stops');
    list.replaceChildren();
    if (!state.stops) return;
    const stop = state.stops[activeStop];
    const element = colorControls(`色标 ${activeStop+1}`,stop.color,color=>{
      stop.color.splice(0,2,...color);
      commit();
    });
    element.querySelector('.opacity-input').title = '色标不透明度';
    const opacity = document.createElement('small');
    opacity.className = 'bg-opacity-label';
    opacity.textContent = '不透明度';
    element.querySelector('.opacity-input').prepend(opacity);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'compact-button bg-remove-stop';
    remove.textContent = '移除选中色标';
    remove.disabled = state.stops.length<=2;
    remove.addEventListener('click',()=>{
      state.stops.splice(activeStop,1);
      activeStop = Math.min(activeStop,state.stops.length-1);
      drawStops();
      commit();
    });
    list.append(element);
    const actions = find('.bg-stop-actions');
    actions.querySelector('.bg-remove-stop')?.remove();
    actions.append(remove);
  }

  function drawStops() {
    const track = find('.bg-stop-rail');
    track.replaceChildren();
    activeStop = Math.min(activeStop,Math.max(0,(state.stops?.length || 0)-1));
    for (const [index,stop] of (state.stops || []).entries()) {
      const handle = document.createElement('button');
      handle.type = 'button';
      handle.className = 'bg-stop-handle';
      handle.setAttribute('role','slider');
      handle.setAttribute('aria-label',`色标 ${index+1} 位置`);
      handle.setAttribute('aria-valuemin','0');
      handle.setAttribute('aria-valuemax','100');
      handle.classList.toggle('selected',index===activeStop);
      const select = ()=>{
        if (activeStop===index) return;
        activeStop = index;
        [...track.children].forEach((node,i)=>node.classList.toggle('selected',i===index));
        drawSelectedStop();
      };
      const move = position=>{
        stop.position = +clamp(position,100).toFixed(2);
        commit();
      };
      let dragging;
      handle.addEventListener('focus',select);
      handle.addEventListener('click',select);
      handle.addEventListener('pointerdown',event=>{
        if (event.button!==0) return;
        select();
        dragging = {id:event.pointerId,x:event.clientX,position:stop.position,width:track.getBoundingClientRect().width};
        handle.setPointerCapture(event.pointerId);
      });
      handle.addEventListener('pointermove',event=>{
        if (dragging?.id===event.pointerId) move(dragging.position+(event.clientX-dragging.x)*100/dragging.width);
      });
      handle.addEventListener('lostpointercapture',()=>{dragging=null;});
      handle.addEventListener('keydown',event=>{
        const step = event.shiftKey?10:1;
        const changes = {ArrowLeft:-step,ArrowDown:-step,ArrowRight:step,ArrowUp:step};
        if (!(event.key in changes) && !['Home','End'].includes(event.key)) return;
        event.preventDefault();
        move(event.key==='Home'?0:event.key==='End'?100:stop.position+changes[event.key]);
      });
      track.append(handle);
    }
    drawSelectedStop();
  }

  function setAngle(value,source) {
    if (!Number.isFinite(value)) return;
    state.angle = clamp(value,360);
    if (source!==range) range.value = state.angle;
    if (source!==angleInput) angleInput.value = state.angle;
    commit();
  }
  range.addEventListener('input',()=>setAngle(range.valueAsNumber,range));
  angleInput.addEventListener('input',()=>setAngle(angleInput.valueAsNumber,angleInput));
  angleInput.addEventListener('blur',()=>{angleInput.value=state.angle;});

  async function copyText(value) {
    try {
      await navigator.clipboard.writeText(value);
      notify('已复制背景配置');
    } catch {
      const output = document.getElementById('palette-copy-text');
      output.value = value;
      document.getElementById('palette-copy-dialog').showModal();
      output.select();
    }
  }

  function applyCss() {
    try {
      state = parseBackground(css.value);
      activeStop=0;
      savedStops = state.stops || null;
      drawControls();
      commit();
    } catch (failure) {
      error.textContent = failure instanceof SyntaxError ? 'JSON 格式有误，请检查后再应用。' : failure.message;
      error.hidden = false;
      css.setAttribute('aria-invalid','true');
    }
  }
  css.addEventListener('input',()=>{dirty=true;error.hidden=true;css.removeAttribute('aria-invalid');});
  css.addEventListener('keydown',event=>{
    if (event.key==='Enter' && (event.metaKey || event.ctrlKey)) {event.preventDefault();applyCss();}
  });

  root.addEventListener('click',event=>{
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.angle) setAngle(Number(button.dataset.angle));
    if (button.dataset.mode && button.getAttribute('aria-pressed')==='false') {
      if (button.dataset.mode==='gradient') state.stops = savedStops || initialStops();
      else {savedStops=state.stops;state.stops=null;}
      drawControls();
      commit();
    }
    switch (button.dataset.action) {
      case 'apply': applyCss(); break;
      case 'reset': state.angle=144;state.stops=initialStops();activeStop=0;drawControls();commit();break;
      case 'add': {
        const sorted = [...state.stops].sort((a,b)=>a.position-b.position);
        const anchors = [{...sorted[0],position:0},...sorted,{...sorted.at(-1),position:100}];
        let gap = 0, value = 50, color = sorted[0].color;
        for (let i=1;i<anchors.length;i++) {
          const distance = anchors[i].position-anchors[i-1].position;
          if (distance<=gap) continue;
          gap = distance;
          value = +(anchors[i-1].position+distance/2).toFixed(2);
          color = anchors[i-1].color;
        }
        activeStop = state.stops.push({color:[...color],position:value})-1;
        drawControls();commit();break;
      }
      case 'copy': copyText(backgroundValue(state));break;
      case 'css': copyText(`.page-bg {\n  background: ${backgroundValue(state)};\n}`);break;
      case 'json': copyText(JSON.stringify({background_color:backgroundValue(state)},null,2));break;
      case 'png': {
        const canvas = Object.assign(document.createElement('canvas'),{width:780,height:1688});
        paintBackground(canvas.getContext('2d'),state,canvas.width,canvas.height);
        const link = document.createElement('a');
        link.download = 'feed-banner-background.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
        break;
      }
    }
  });
  return {
    element:root,
    set(value) {
      state = structuredClone(value);
      activeStop = 0;
      savedStops = null;
      dirty = false;
      error.hidden = true;
      css.removeAttribute('aria-invalid');
      drawControls();
    },
  };
}
