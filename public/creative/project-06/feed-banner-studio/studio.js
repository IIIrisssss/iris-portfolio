import {backgroundEditor} from './background-editor.js?v=import-progress';
import {backgroundValue} from './background-css.js?v=crisp-preview';
import {loadDesign, loadImage, defaultCopy, slotlessCopy, prepareCopy, renderBanner, screens, highlightedAmounts, sampleThumbnail, slotThumbnail} from './banner.js?v=crisp-preview';
import {defaultPalette, editableColors, modes, layouts, presets, imagePreset, cssRgba} from './palette.js';
import {mediaType, isZip, extractMedia} from './media-files.js?v=import-progress';
import {videoVisual} from './alpha-video.js?v=crisp-preview';
import {videoFormat, exportItem, exportOverview, bundle} from './export.js?v=import-progress';

const $ = id => document.getElementById(id);
const preview = $('preview');
const previewContext = preview.getContext('2d',{alpha:false});

const iconPaths = {
  brand:'<rect x="3" y="4" width="18" height="16" rx="4"/><path d="M9 9l6 3-6 3z"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 5V4H4v12h1"/>',
  sparkle:'<path d="M12 3c1 5 3 7 8 9-5 1-7 3-8 9-1-6-3-8-8-9 5-2 7-4 8-9Z"/>',
  download:'<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5 9-5Zm9 9-9 5-9-5m18 4-9 5-9-5"/>',
  upload:'<path d="M12 16V4m-4 4 4-4 4 4M4 16v4h16v-4"/>',
  phone:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M10 18h4"/>',
  eye:'<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>',
  'eye-off':'<path d="m3 3 18 18M10 6.2a11 11 0 0 1 2-.2c6.5 0 10 6 10 6a13 13 0 0 1-2.3 2.8M6.2 7.3C3.5 9.2 2 12 2 12s3.5 6 10 6c1.6 0 3-.4 4.2-1"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  frame:'<path d="M8 3H4v4m12-4h4v4M4 17v4h4m12-4v4h-4"/><rect x="8" y="6" width="8" height="12" rx="1"/>',
  settings:'<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="8" cy="7" r="2" fill="white"/><circle cx="15" cy="12" r="2" fill="white"/><circle cx="10" cy="17" r="2" fill="white"/>',
  reset:'<path d="M4 10a8 8 0 1 1 2 8m-2-13v5h5"/>',
  chevron:'<path d="m7 10 5 5 5-5"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v6m4-6v6"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  left:'<path d="m15 6-6 6 6 6"/>',
  right:'<path d="m9 6 6 6-6 6"/>',
  pause:'<path d="M9 5v14m6-14v14" stroke-width="3"/>',
  play:'<path d="m8 5 11 7-11 7z"/>',
  image:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="9" r="1.5"/><path d="m4 17 5-4 3 2 4-5 4 5"/>',
  grip:'<path d="M9 5h.1M15 5h.1M9 12h.1m6.9 0h.1M9 19h.1m6.9 0h.1" stroke-width="3"/>',
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${iconPaths[name]}</svg>`;
}
function fillIcons(root = document) {
  for (const element of root.querySelectorAll('[data-icon]')) element.innerHTML = icon(element.dataset.icon);
}
fillIcons();

const sample = {id:'sample',name:'US Feed Banner 示例',type:'image',image:null};
const materials = [];
let active = sample;
let selectedVideo;
let videoFrame;
let selection = 0;
let nextId = 0;
let dragged;
let ready = false;
let fatalAssets = [];
let exportController;
const drafts = {slotted:{...defaultCopy},slotless:{...slotlessCopy}};
const paletteEdits = new Map();
const backgroundEdits = new Map();
let layout = 'slotted';
let theme = 'dark';
let copy = drafts[layout];
let colors = defaultPalette(theme,layout);
const overlays = {background:null,icon:null};
let showSampleBackground = true;
let backgroundVisible = true;
let backgroundRevision = 0;
const defaultThumbnails = {};
let phonePrepared = prepareCopy(previewContext,copy);
let tabletPrepared = prepareCopy(previewContext,copy,'tablet');
let toastTimer;

function toast(message, duration = 4200) {
  const notice = $('toast');
  clearTimeout(toastTimer);
  notice.textContent = message;
  notice.hidden = false;
  toastTimer = setTimeout(() => {notice.hidden=true;},duration);
}

function currentBackground() {
  return backgroundEdits.get(layout+theme) || {base:colors.background,angle:144,stops:null};
}

function design(target='phone') {
  return {
    background:backgroundVisible?overlays.background?.image:null,backgroundStyle:currentBackground(),showSampleBackground:showSampleBackground&&backgroundVisible,useCustomBackground:backgroundEdits.has(layout+theme),icon:overlays.icon?.image,colors,
    prepared:target==='phone'?phonePrepared:tabletPrepared,layout,theme,device:target,
  };
}

function render() {
  const visual = selectedVideo || active.image;
  for (const entry of comparisons) {
    if (stage.dataset.focus && stage.dataset.focus!==entry.pane.dataset.screen && entry.painted) continue;
    renderBanner(entry.canvas,design(entry.pane.dataset.screen),visual,active.alphaMode);
    entry.painted = true;
  }
}

function frameLoop() {
  render();
  syncPlayback();
  if (!selectedVideo || selectedVideo.paused) return;
  if (selectedVideo.requestVideoFrameCallback) videoFrame = selectedVideo.requestVideoFrameCallback(frameLoop);
  else videoFrame = requestAnimationFrame(frameLoop);
}

function cancelVideoFrame() {
  if (selectedVideo?.cancelVideoFrameCallback) selectedVideo.cancelVideoFrameCallback(videoFrame);
  else cancelAnimationFrame(videoFrame);
  videoFrame = undefined;
}

function makeVideo(url, loop = false) {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.loop = loop;
  video.preload = loop ? 'auto' : 'metadata';
  video.src = url;
  return video;
}

function releaseVideo(video) {
  if (!video) return;
  video.pause();
  video.removeAttribute('src');
  video.load();
}

async function readAsset(file,path=file.webkitRelativePath || file.name) {
  const type = mediaType(file);
  if (!type) throw new Error('素材格式不支持');
  const url = URL.createObjectURL(file);
  const resource = {id:`media-${++nextId}`,name:file.name,type,url,path};
  try {
    if (type === 'image') {
      resource.image = await loadImage(url);
      resource.thumbnail = url;
      try {resource.autoAccent = imagePreset(resource.image);}
      catch {resource.autoAccent = null;}
      return resource;
    }
    const video = makeVideo(url);
    try {
      await new Promise((resolve,reject) => {
        const timeout = setTimeout(() => reject(new Error('视频读取超时')),12000);
        const finish = error => {
          clearTimeout(timeout);
          if (error) reject(error);
          else resolve();
        };
        video.addEventListener('loadeddata',()=>finish(),{once:true});
        video.addEventListener('error',()=>finish(new Error('无法解码视频')),{once:true});
        video.preload = 'auto';
      });
      if (!Number.isFinite(video.duration) || video.duration <= 0) throw new Error('无法读取视频时长');
      resource.alphaMode = 'packed';
      resource.duration = video.duration;
      resource.thumbnail = videoThumbnail(video, resource.alphaMode);
      return resource;
    } finally {releaseVideo(video);}
  } catch(error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

function videoThumbnail(video, mode) {
  const visual = videoVisual(video,mode);
  const width = visual.videoWidth || visual.width;
  const height = visual.videoHeight || visual.height;
  const canvas = Object.assign(document.createElement('canvas'),{width:180,height:Math.max(1,Math.round(180*height/width))});
  canvas.getContext('2d').drawImage(visual,0,0,canvas.width,canvas.height);
  return canvas.toDataURL('image/png');
}

async function addFiles(pendingFiles) {
  const progress = $('import-progress');
  const row = document.createElement('div');
  row.className = 'import-job';
  row.innerHTML = '<span role="status">正在扫描素材</span><progress aria-label="素材导入进度"></progress>';
  const [status,bar] = row.children;
  progress.append(row);
  progress.hidden = false;
  const update = (message,done,total)=>{
    status.textContent = message;
    if (total) {bar.max=total;bar.value=done;}
    else bar.removeAttribute('value');
  };
  try {
    await importFiles(await pendingFiles,update);
  } finally {
    row.remove();
    progress.hidden = !progress.childElementCount;
  }
}

async function importFiles(files,update) {
  if (!files.length) {toast('未找到可导入的图片或视频');return;}
  const ticket = ++selection;
  const imported = [];
  const errors = [];
  const supported = [];
  let ignored = 0;
  for (const file of files) {
    if (isZip(file)) {
      update(`正在解包 ${file.name}`);
      try {
        const result = await extractMedia(file,(done,total)=>update(`解包 ${done} / ${total} · ${file.name}`,done,total));
        supported.push(...result.files);
        errors.push(...result.errors.map(({path,message})=>`${path}（${message}）`));
        ignored += result.skipped;
      } catch {
        errors.push(`${file.name}（无法读取 ZIP）`);
      }
    } else if (mediaType(file)) supported.push({file});
    else ignored++;
  }
  let completed = 0;
  if (supported.length) update(`导入 0 / ${supported.length}`,0,supported.length);
  for (let index=0;index<supported.length;index+=4) {
    const block = supported.slice(index,index+4);
    const results = await Promise.allSettled(block.map(({file,path})=>readAsset(file,path).finally(()=>{
      update(`导入 ${++completed} / ${supported.length}`,completed,supported.length);
    })));
    results.forEach((result,i) => {
      if (result.status === 'fulfilled') imported.push(result.value);
      else errors.push(block[i].path || block[i].file.name);
    });
  }
  materials.push(...imported);
  if (imported.length && ticket === selection) select(imported[0]);
  else list();
  const parts = [];
  if (imported.length) parts.push(`已导入 ${imported.length} 项`);
  if (ignored) parts.push(`跳过 ${ignored} 个其他文件`);
  if (errors.length) parts.push(`${errors.length} 项无法读取（${errors.slice(0,2).join('、')}）`);
  toast(parts.join('，') || '未找到可导入的图片或视频',errors.length ? 7000 : 4200);
}

function readEntry(entry) {
  if (entry.isFile) return new Promise((resolve,reject)=>entry.file(file=>resolve([file]),reject));
  if (!entry.isDirectory) return Promise.resolve([]);
  return new Promise((resolve,reject) => {
    const reader = entry.createReader();
    const children = [];
    const next = () => reader.readEntries(batch => {
      if (batch.length) {children.push(...batch);next();return;}
      Promise.all(children.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true})).map(readEntry))
        .then(groups=>resolve(groups.flat()),reject);
    },reject);
    next();
  });
}

async function droppedFiles(transfer) {
  const entries = [...transfer.items].filter(item=>item.kind==='file').map(item=>item.webkitGetAsEntry?.());
  const fallback = [...transfer.files];
  if (!entries.length || entries.some(entry=>!entry)) return fallback;
  try {return (await Promise.all(entries.map(readEntry))).flat();}
  catch {return fallback;}
}

function dropZone(node, handler, scanInsideHandler = false) {
  node.addEventListener('dragover',event => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    node.classList.add('over');
  });
  node.addEventListener('dragleave',event => {
    if (!node.contains(event.relatedTarget)) node.classList.remove('over');
  });
  node.addEventListener('drop',async event => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    event.stopPropagation();
    node.classList.remove('over');
    const files = droppedFiles(event.dataTransfer);
    handler(scanInsideHandler?files:await files);
  });
}

window.addEventListener('dragover',event=>{if(event.dataTransfer.types.includes('Files')) event.preventDefault();});
window.addEventListener('drop',event=>{if(event.dataTransfer.types.includes('Files')) event.preventDefault();});
dropZone($('library-drop'),addFiles,true);
dropZone($('stage-body'),addFiles,true);
for (const [button,input] of [['choose-files','files'],['choose-folder','folder']]) {
  $(button).addEventListener('click',event=>{event.stopPropagation();$(input).click();});
  $(input).addEventListener('change',event=>{
    const files = [...event.target.files];
    if(input==='folder') files.sort((a,b)=>a.webkitRelativePath.localeCompare(b.webkitRelativePath,undefined,{numeric:true}));
    addFiles(files);
    event.target.value='';
  });
}
$('library-drop').addEventListener('click',()=>$('files').click());
$('library-drop').addEventListener('keydown',event=>{
  if (event.target === event.currentTarget && ['Enter',' '].includes(event.key)) {event.preventDefault();$('files').click();}
});

function remove(item) {
  const index = materials.indexOf(item);
  if (index < 0) return;
  materials.splice(index,1);
  if (item === active) select(materials[index] || materials.at(-1) || sample);
  else list();
  URL.revokeObjectURL(item.url);
}

function items() {
  return materials.length ? materials : [sample];
}

function formatTime(seconds) {
  const time = Math.max(0,Math.floor(seconds || 0));
  return `${Math.floor(time/60)}:${String(time%60).padStart(2,'0')}`;
}

function makeThumb(item, className) {
  if (!item.thumbnail) return null;
  const thumbnail = document.createElement('img');
  thumbnail.className = className;
  thumbnail.draggable = false;
  thumbnail.alt = '';
  thumbnail.src = item.thumbnail;
  return thumbnail;
}

function list() {
  const fragment = document.createDocumentFragment();
  for (const item of items()) {
    const row = document.createElement('div');
    row.className = `asset-row${active === item ? ' active' : ''}`;
    row.dataset.id = item.id;
    row.tabIndex = 0;
    row.role = 'button';
    row.setAttribute('aria-pressed',String(active === item));
    row.title = item.path || item.name;
    row.innerHTML = '<span class="grip" data-icon="grip"></span><div class="asset-details"><strong></strong><small></small></div>';
    const thumb = makeThumb(item,'asset-thumb');
    if (thumb) row.insertBefore(thumb,row.lastChild);
    const metadata = item === sample ? 'Figma 示例 · 图片' : item.type === 'video' ? `视频 · ${formatTime(item.duration)}${item.alphaMode==='packed' ? ' · Alpha' : ''}` : '图片';
    row.querySelector('strong').textContent = item.name;
    row.querySelector('small').textContent = metadata;
    row.addEventListener('click',()=>select(item));
    row.addEventListener('keydown',event=>{
      if (['Enter',' '].includes(event.key) && event.target===row) {
        event.preventDefault();
        select(item);
        $('asset-list').querySelector(`[data-id="${item.id}"]`)?.focus();
      }
      if (['ArrowUp','ArrowDown'].includes(event.key) && event.altKey && item!==sample) {
        event.preventDefault();
        const index=materials.indexOf(item);
        const target=materials[index+(event.key==='ArrowUp'?-1:1)];
        if (target) {
          reorder(item,target,event.key==='ArrowDown');
          $('asset-list').querySelector(`[data-id="${item.id}"]`)?.focus();
        }
      }
    });
    if (item !== sample) {
      row.draggable = true;
      const button = document.createElement('button');
      button.className='asset-remove';
      button.type='button';
      button.setAttribute('aria-label',`移除 ${item.name}`);
      button.innerHTML='<span data-icon="close"></span>';
      button.addEventListener('click',event=>{event.stopPropagation();remove(item);});
      row.append(button);
      row.addEventListener('dragstart',event=>{
        dragged=item;
        event.dataTransfer.effectAllowed='move';
        event.dataTransfer.setData('text/plain',item.id);
        row.classList.add('dragging');
      });
      const onBottom = event => event.clientY > row.getBoundingClientRect().top + row.offsetHeight/2;
      row.addEventListener('dragover',event=>{
        if (!dragged || dragged===item) return;
        event.preventDefault();
        event.dataTransfer.dropEffect='move';
        row.classList.toggle('insert-before',!onBottom(event));
        row.classList.toggle('insert-after',onBottom(event));
      });
      const reset = () => row.classList.remove('insert-before','insert-after');
      row.addEventListener('dragleave',event=>{if(!row.contains(event.relatedTarget))reset();});
      row.addEventListener('drop',event=>{
        if (!dragged || dragged===item) return;
        event.preventDefault();
        reorder(dragged,item,onBottom(event));
        dragged=null;
      });
      row.addEventListener('dragend',()=>{
        dragged=null;
        for(const element of $('asset-list').children) element.classList.remove('dragging','insert-before','insert-after');
      });
    } else {
      row.querySelector('.grip').remove();
    }
    fragment.append(row);
  }
  fillIcons(fragment);
  $('asset-list').replaceChildren(fragment);
  $('asset-count').textContent=materials.length;
  $('clear-assets').hidden=!materials.length;
  const index=items().indexOf(active);
  $('active-name').textContent=active.name;
  $('media-index').hidden=active===sample;
  $('media-index').textContent=active===sample?'':`${index+1} / ${items().length} · ${active.type==='video'?'视频':'图片'}`;
  $('previous').disabled=index<=0;
  $('next').disabled=index>=items().length-1;
}

function reorder(item,target,after) {
  materials.splice(materials.indexOf(item),1);
  materials.splice(materials.indexOf(target)+(after?1:0),0,item);
  select(item);
}

function select(item) {
  selection++;
  if (active !== item) {
    cancelVideoFrame();
    releaseVideo(selectedVideo);
    selectedVideo = null;
    active = item;
    if (item.type === 'video') {
      const video = makeVideo(item.url,true);
      selectedVideo=video;
      video.addEventListener('loadeddata',render);
      video.addEventListener('seeked',render);
      video.addEventListener('playing',()=>{
        if (selectedVideo !== video) return;
        cancelVideoFrame();
        frameLoop();
      });
      video.addEventListener('pause',syncPlayback);
      video.play().catch(()=>{if(selectedVideo===video)syncPlayback();});
    }
  }
  list();
  syncSlots();
  syncColors();
  syncPlayback();
  render();
}

function step(delta) {
  const item = items()[items().indexOf(active)+delta];
  if (item) select(item);
}
$('previous').addEventListener('click',()=>step(-1));
$('next').addEventListener('click',()=>step(1));
$('clear-assets').addEventListener('click',()=>{
  const removed=materials.splice(0);
  select(sample);
  removed.forEach(item=>URL.revokeObjectURL(item.url));
});
let gesture;
let swipeHandled = false;
$('stage-body').addEventListener('pointerdown',event=>{
  swipeHandled = false;
  if (event.button !== 0 || event.target.closest('button')) return;
  gesture={id:event.pointerId,x:event.clientX,y:event.clientY};
  event.target.setPointerCapture(event.pointerId);
});
$('stage-body').addEventListener('pointerup',event=>{
  if (gesture?.id!==event.pointerId) return;
  const dx=event.clientX-gesture.x, dy=event.clientY-gesture.y;
  swipeHandled = Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy);
  if (swipeHandled) step(dx<0?1:-1);
  gesture=null;
});
$('stage-body').addEventListener('pointercancel',()=>{gesture=null;});

function syncPlayback() {
  $('playback').hidden=!selectedVideo;
  if (!selectedVideo) return;
  const mode = $('alpha-mode');
  if (mode.dataset.selection !== active.alphaMode) {
    mode.dataset.selection = active.alphaMode;
    for (const button of mode.querySelectorAll('button')) button.setAttribute('aria-pressed',String(button.dataset.mode===active.alphaMode));
  }
  const paused=selectedVideo.paused;
  const label=paused?'播放':'暂停';
  if ($('play').getAttribute('aria-label')!==label || !$('play').firstChild) {
    $('play').innerHTML=icon(paused?'play':'pause');
    $('play').setAttribute('aria-label',label);
  }
  $('seek').max=selectedVideo.duration || active.duration || 1;
  $('seek').value=selectedVideo.currentTime;
  $('seek').style.setProperty('--seek-position',`${selectedVideo.currentTime/Number($('seek').max)*100}%`);
  $('video-time').textContent=`${formatTime(selectedVideo.currentTime)} / ${formatTime(active.duration)}`;
}
$('play').addEventListener('click',()=>{
  if (selectedVideo.paused) selectedVideo.play().catch(()=>toast('无法播放此视频'));
  else selectedVideo.pause();
});
$('alpha-mode').addEventListener('click',event=>{
  const button=event.target.closest('button');
  if (!selectedVideo || !button || active.alphaMode===button.dataset.mode) return;
  active.alphaMode = button.dataset.mode;
  syncPlayback();
  if (selectedVideo.readyState>=2) active.thumbnail = videoThumbnail(selectedVideo,active.alphaMode);
  list();
  syncSlots();
  render();
});
$('seek').addEventListener('input',event=>{
  if (selectedVideo?.readyState) selectedVideo.currentTime=Number(event.target.value);
});

const slots = {
  hero:['主视觉','390 × 330 · 图片或视频'],
  background:['背景图（可选）','未添加 · 使用 CSS 背景'],
  icon:['卖点图标','80 × 80 · 图片'],
};
let pendingSlot = 'hero';
const slotControls = {};
async function assignSlot(key,files) {
  if (key === 'hero') return addFiles(files);
  const file = files.find(file=>mediaType(file)==='image');
  if (!file) {toast('请选择图片文件');return;}
  const previous=overlays[key];
  const revision = key==='background'?++backgroundRevision:null;
  try {
    const resource=await readAsset(file);
    if (overlays[key] !== previous || (revision!==null && revision!==backgroundRevision)) {URL.revokeObjectURL(resource.url);return;}
    overlays[key]=resource;
    if (key==='background') {showSampleBackground=false;backgroundVisible=true;}
    if (previous) URL.revokeObjectURL(previous.url);
    syncSlots();
    syncColors();
    render();
  } catch(error) {toast(error.message);}
}
for (const [key,[name,hint]] of Object.entries(slots)) {
  const slot=document.createElement('div');
  slot.className='slot';
  slot.innerHTML=`<div class="slot-thumb"></div><div class="slot-info"><strong>${name}</strong><small>${hint}</small></div><button class="slot-action" type="button">替换</button><button class="asset-remove" type="button" hidden aria-label="恢复默认${name}"><span data-icon="close"></span></button>`;
  const [replace,clear]=slot.querySelectorAll('button');
  replace.setAttribute('aria-label',`替换${name}`);
  if (key==='background') {
    clear.setAttribute('aria-label','移除背景图');
    clear.title = '移除背景图';
    clear.classList.add('background-image-clear');
    slot.classList.add('background-image-slot');
    const eye = document.createElement('button');
    eye.type = 'button';
    eye.className = 'background-image-eye icon-button';
    eye.addEventListener('click',()=>{
      backgroundVisible = !backgroundVisible;
      syncSlots();
      render();
    });
    slot.insertBefore(eye,clear);
  }
  replace.addEventListener('click',()=>{
    pendingSlot=key;
    $('slot-file').accept=key==='hero'?'image/*,video/*,.zip,application/zip,application/x-zip-compressed':'image/*';
    $('slot-file').click();
  });
  clear.addEventListener('click',()=>{
    if (overlays[key]) URL.revokeObjectURL(overlays[key].url);
    overlays[key]=null;
    if (key==='background') {
      ++backgroundRevision;
      showSampleBackground=false;
    }
    syncSlots();
    if (key==='background') replace.focus();
    syncColors();
    render();
  });
  dropZone(slot,files=>assignSlot(key,files),key==='hero');
  slotControls[key]={slot,clear,hint};
  $('visual-fields').append(slot);
}
fillIcons($('visual-fields'));
function syncSlots() {
  for(const [key,{slot,clear,hint}] of Object.entries(slotControls)) {
    slot.hidden = key==='icon' && layout==='slotless';
    const item=key==='hero'?active:overlays[key];
    const thumbnail = key==='background' && !showSampleBackground ? undefined : defaultThumbnails[key];
    const thumb=makeThumb(item || {thumbnail},'');
    slot.querySelector('.slot-thumb').replaceChildren(...(thumb?[thumb]:[]));
    if (!thumb) slot.querySelector('.slot-thumb').innerHTML=icon('image');
    const description=slot.querySelector('small');
    description.textContent=(item && item!==sample) ? item.name : key==='background' && showSampleBackground ? '示例背景' : hint;
    if (key==='background') {
      const action = slot.querySelector('.slot-action');
      const occupied = !!item || showSampleBackground;
      slot.classList.toggle('is-empty',!occupied);
      slot.classList.toggle('image-hidden',occupied&&!backgroundVisible);
      const eye = slot.querySelector('.background-image-eye');
      eye.hidden = !occupied;
      eye.innerHTML = icon(backgroundVisible?'eye':'eye-off');
      eye.title = backgroundVisible?'隐藏背景图':'显示背景图';
      eye.setAttribute('aria-label',eye.title);
      if (!backgroundVisible && occupied) description.textContent += ' · 已隐藏';
      action.innerHTML = occupied ? '替换' : `<span class="background-add-icon" aria-hidden="true">${icon('plus')}</span>添加背景图`;
      action.setAttribute('aria-label',occupied?'替换背景图':'添加背景图');
    }
    description.title=description.textContent;
    clear.hidden=key==='hero' || (!item && !(key==='background' && showSampleBackground));
  }
}
$('slot-file').addEventListener('change',event=>{
  assignSlot(pendingSlot,[...event.target.files]);
  event.target.value='';
});

const labels = {
  title:['主标题','最多 2 行'],
  benefit:['卖点标题','最多 1 行'],
  subtitle:['卖点副标题','最多 3 行'],
  plainSubtitle:['副标题','最多 1 行'],
  cancel:['取消按钮文字','最多 1 行'],
  primary:['主按钮文字','最多 1 行'],
};
const copyControls = {};
for (const [key,[name,limit]] of Object.entries(labels)) {
  const field=document.createElement('div');
  field.className='copy-field';
  const input=document.createElement(['title','subtitle','plainSubtitle'].includes(key)?'textarea':'input');
  input.id=`copy-${key}`;
  input.value=copy[key];
  input.maxLength=500;
  if (input.tagName==='TEXTAREA') input.rows=2;
  field.innerHTML=`<label for="${input.id}">${name}</label><p id="${input.id}-error" class="copy-feedback" hidden>${limit}。已超出，预览保留可显示的文字，请删减。</p>`;
  input.setAttribute('aria-describedby',`${input.id}-error`);
  field.insertBefore(input,field.lastChild);
  input.addEventListener('input',()=>{copy[key]=input.value;refreshCopy();});
  $('copy-fields').append(field);
  copyControls[key]={field,input,feedback:field.lastChild};
}

function relevant(key) {
  if (key==='plainSubtitle') return layout==='slotless';
  if (['benefit','subtitle','cardFill','cardStroke'].includes(key)) return layout==='slotted';
  return true;
}

function refreshCopy() {
  phonePrepared = prepareCopy(previewContext,copy);
  tabletPrepared = prepareCopy(previewContext,copy,'tablet',layout);
  const warnings = [];
  for (const [key,{field,input,feedback}] of Object.entries(copyControls)) {
    field.hidden = !relevant(key);
    const overflow = phonePrepared[key].overflow || tabletPrepared[key].overflow;
    field.classList.toggle('invalid',overflow);
    input.setAttribute('aria-invalid',String(overflow));
    feedback.hidden = !overflow;
    if (!field.hidden && overflow) warnings.push(labels[key][0]);
  }
  const notice = $('preview-warning');
  notice.hidden = !warnings.length;
  const message = warnings.length ? warnings.join('、')+'已超出显示范围' : '';
  if (notice.textContent !== message) notice.textContent = message;
  render();
}

const colorGroups = [
  {name:'主题色', rows:[['accent','主按钮与金额','主题色']]},
  {name:'主标题', rows:[
    ['title','文字颜色','主标题文字色'],
    ['plainSubtitle','副标题颜色','副标题颜色'],
  ]},
  {name:'卖点卡片', slotted:true, rows:[
    ['benefit','标题颜色','卖点标题颜色'], ['subtitle','副标题颜色','卖点副标题颜色'],
    ['cardFill','卡片底色','卖点卡片底色'], ['cardStroke','描边颜色','卖点卡片描边'],
  ]},
  {name:'按钮', sections:[
    {name:'取消按钮', rows:[['cancelFill','填充颜色','取消按钮底色'], ['cancel','文字颜色','取消按钮文字色']]},
    {name:'主按钮', rows:[['primary','文字颜色','主按钮文字色']]},
  ]},
  {name:'双箭头', rows:[['arrow','双箭头颜色','双箭头颜色']]},
  {name:'背景', isBackground:true},
];

const colorControls = {};
const colorSections = [];
function resolvedColors(item=active) {
  const suggested = item.autoAccent || overlays.background?.autoAccent;
  return defaultPalette(theme,layout,suggested,paletteEdits.get(layout+theme));
}
function editColor(key,value,edited) {
  const id = layout+theme;
  const edits = paletteEdits.get(id) || {};
  edits[key] = value;
  paletteEdits.set(id,edits);
  syncColors(edited);
  render();
}
const presetButtons = new Map();
for (const [value,name] of presets) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'preset-swatch';
  button.style.setProperty('--swatch',value);
  button.title = name+' '+value.toUpperCase();
  button.setAttribute('aria-label',button.title);
  button.setAttribute('aria-pressed','false');
  button.addEventListener('click',()=>editColor('accent',[value,100]));
  $('preset-swatches').append(button);
  presetButtons.set(value,button);
}
$('auto-accent').addEventListener('click',()=>{
  const edits = paletteEdits.get(layout+theme);
  if (edits) delete edits.accent;
  syncColors();
  render();
});
function makeColorRow([key,caption,label]) {
  const row = document.createElement('div');
  const mutable = editableColors.has(key);
  row.className = mutable?'color-row':'color-row is-locked';
  const title = mutable ? `<label class="color-label" for="pick-${key}">${caption}</label>` : `<span class="color-label">${caption}<span class="color-lock" title="由深浅模式设定" aria-label="由深浅模式设定">${icon('lock')}</span></span>`;
  row.innerHTML = title + (mutable ? `<div class="color-inputs">
    <input id="pick-${key}" type="color" aria-label="${label}">
    <input type="text" maxlength="7" aria-label="${label}十六进制值" spellcheck="false" autocomplete="off">
    <span class="opacity-input"><input type="number" min="0" max="100" step="1" aria-label="${label}不透明度"><span aria-hidden="true">%</span></span>
    </div>` : `<div class="color-inputs color-fixed" title="由深浅模式设定"><span class="fixed-swatch"></span><span class="fixed-hex"></span><span class="fixed-opacity"></span></div>`);
  const [picker,hex,opacity] = row.querySelectorAll('input');
  colorControls[key] = {row,picker,hex,opacity,label};
  if (!mutable) return row;
  picker.addEventListener('input',()=>editColor(key,[picker.value,colors[key][1]],picker));
  hex.addEventListener('input',()=>{
    const value = hex.value.startsWith('#') ? hex.value : `#${hex.value}`;
    if (/^#[\da-f]{6}$/i.test(value)) editColor(key,[value.toLowerCase(),colors[key][1]],hex);
  });
  hex.addEventListener('blur',()=>{hex.value=colors[key][0].toUpperCase();});
  opacity.addEventListener('input',()=>{
    if (opacity.value!=='' && Number.isFinite(opacity.valueAsNumber)) {
      editColor(key,[colors[key][0],Math.min(100,Math.max(0,opacity.valueAsNumber))],opacity);
    }
  });
  opacity.addEventListener('blur',()=>{opacity.value=colors[key][1];});
  return row;
}

const bgEditor = backgroundEditor(value=>{
  backgroundEdits.set(layout+theme,value);
  render();
},toast);
const colorPanel = $('color-fields');
for (const [index,group] of colorGroups.entries()) {
  const details = document.createElement('details');
  details.className = 'form-section color-group';
  details.name = 'color-category';
  details.open = index===0;
  details.innerHTML = `<summary><span>${group.name}</span><span data-icon="chevron"></span></summary>`;

  if (group.sections) {
    for (const section of group.sections) {
      const block = document.createElement('div');
      block.className = 'color-subgroup';
      const heading = document.createElement('h3');
      heading.textContent = section.name;
      block.append(heading,...section.rows.map(makeColorRow));
      details.append(block);
    }
  } else if (group.isBackground) details.append(bgEditor.element);
  else details.append(...group.rows.map(makeColorRow));
  colorPanel.append(details);
  colorSections.push({details,slotted:group.slotted});
}
fillIcons(colorPanel);

function syncColors(edited) {
  colors = resolvedColors();
  const mode = !paletteEdits.get(layout+theme)?.accent;
  $('auto-accent').setAttribute('aria-pressed',String(mode));
  for (const [value,button] of presetButtons) {
    button.setAttribute('aria-pressed',String(value===colors.accent[0]));
  }
  for (const {details,slotted} of colorSections) {
    details.hidden = !!slotted && layout==='slotless';
    if (details.hidden) details.open = false;
  }
  for (const [key,{row,picker,hex,opacity}] of Object.entries(colorControls)) {
    const [value,alpha] = colors[key];
    row.hidden = !relevant(key);
    if (picker) {
      if (picker!==edited) picker.value = value;
      if (hex!==edited) hex.value = value.toUpperCase();
      if (opacity!==edited) opacity.value = alpha;
    } else {
      row.querySelector('.fixed-swatch').style.backgroundColor = value;
      row.querySelector('.fixed-hex').textContent = value.toUpperCase();
      row.querySelector('.fixed-opacity').textContent = alpha+'%';
    }
  }
}
syncColors();
bgEditor.set(currentBackground());

function refreshVariant() {
  copy = drafts[layout];
  for (const [key,{input}] of Object.entries(copyControls)) input.value = copy[key];
  if (ready) sample.thumbnail = sampleThumbnail(layout,theme);
  syncColors();
  bgEditor.set(currentBackground());
  syncSlots();
  list();
  refreshCopy();
}
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const variantControls = [
  {group:$('layout-switch'),key:'layout',choose:value=>chooseVariant(value,theme)},
  {group:$('theme-switch'),key:'theme',choose:value=>chooseVariant(layout,value)},
];
const stage = $('stage-body');
const comparisons = [...stage.querySelectorAll('.device-pane')].map(pane=>({
  pane, viewport:pane.querySelector('.device-viewport'), frame:pane.querySelector('.device-frame'),
  canvas:pane.querySelector('canvas'), outgoing:pane.querySelector('.preview-outgoing'),
  screen:screens[pane.dataset.screen], fade:null,
}));

function sizePreviews() {
  const focused = comparisons.find(entry=>entry.pane.dataset.screen===stage.dataset.focus);
  const dimensions = (focused?[focused]:comparisons).map(entry=>{
    const {viewport,screen} = entry;
    const width = screen.width+2*screen.bezel;
    const height = screen.height+2*screen.bezel;
    return {entry,width,height,limit:Math.min(viewport.clientHeight-24,(viewport.clientWidth-14)*height/width)};
  });
  const sharedHeight = focused ? focused.viewport.clientHeight : stage.clientHeight*.84;
  const height = Math.max(0,Math.min(sharedHeight,...dimensions.map(item=>item.limit)));
  const pixelRatio = Math.min(devicePixelRatio || 1,3);
  for (const {entry,height:frameNativeHeight,width} of dimensions) {
    const {pane,screen,canvas} = entry;
    const scale = height/frameNativeHeight;
    pane.style.setProperty('--frame-width',`${width*scale}px`);
    pane.style.setProperty('--frame-height',`${height}px`);
    pane.style.setProperty('--frame-bezel',`${screen.bezel*scale}px`);
    pane.style.setProperty('--frame-radius',`${screen.radius*scale}px`);
    const pixelWidth = Math.max(1,Math.round(screen.width*scale*pixelRatio));
    if (canvas.width!==pixelWidth && height>0) {
      canvas.width = pixelWidth;
      canvas.height = Math.round(screen.height*pixelWidth/screen.width);
    }
  }
}

function setPreviewFocus(entry, restoreFocus = false) {
  const previous = comparisons.find(candidate=>candidate.pane.dataset.screen===stage.dataset.focus);
  if (previous===entry) return;
  const moving = entry || previous;
  if (!moving) return;
  const from = moving.frame.getBoundingClientRect();
  moving.zoomMotion?.cancel();
  moving.captionMotion?.cancel();
  stage.dataset.focus = entry?.pane.dataset.screen || '';
  for (const candidate of comparisons) {
    const selected = candidate===entry;
    const obscured = !!entry && !selected;
    candidate.pane.inert = obscured;
    candidate.frame.setAttribute('aria-pressed',String(selected));
    const name = candidate.pane.dataset.screen==='phone'?'手机':'平板';
    const label = selected?'返回双屏预览':`放大${name}预览`;
    candidate.frame.setAttribute('aria-label',label);
  }
  sizePreviews();
  render();
  if (restoreFocus) moving.frame.focus({preventScroll:true});
  if (motion.matches || !from.width) return;
  const to = moving.frame.getBoundingClientRect();
  if (!to.width) return;
  moving.zoomMotion = moving.frame.animate([
    {transform:`translate(${from.left-to.left}px,${from.top-to.top}px) scale(${from.width/to.width},${from.height/to.height})`},
    {transform:'none'},
  ],{duration:380,easing:'cubic-bezier(.22,.74,.26,1)'});
  moving.captionMotion = moving.pane.querySelector('figcaption').animate([
    {opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'},
  ],{duration:280,easing:'ease-out'});
}

for (const entry of comparisons) {
  entry.frame.addEventListener('keydown',event=>{
    if (!['Enter',' '].includes(event.key) || event.repeat) return;
    event.preventDefault();
    setPreviewFocus(stage.dataset.focus?null:entry,true);
  });
}
stage.addEventListener('click',event=>{
  if (swipeHandled || event.target.closest('button')) return;
  const frame = event.target.closest('.device-frame');
  if (!frame) setPreviewFocus(null);
  else setPreviewFocus(stage.dataset.focus?null:comparisons.find(entry=>entry.frame===frame));
});
document.addEventListener('keydown',event=>{
  if (event.key==='Escape' && stage.dataset.focus && !$('export-dialog').open && !$('palette-copy-dialog').open) setPreviewFocus(null,true);
});

function rememberPreview(entry) {
  const {frame,canvas,outgoing,fade} = entry;
  if (!ready || frame.hidden || motion.matches || typeof outgoing.animate!=='function') return false;
  const snapshot = Object.assign(document.createElement('canvas'),{width:canvas.width,height:canvas.height});
  const ctx = snapshot.getContext('2d',{alpha:false});
  ctx.drawImage(canvas,0,0);
  if (fade) {
    ctx.globalAlpha = Number(window.getComputedStyle(outgoing).opacity);
    ctx.drawImage(outgoing,0,0);
    fade.cancel();
  }
  outgoing.width = snapshot.width;
  outgoing.height = snapshot.height;
  outgoing.getContext('2d',{alpha:false}).drawImage(snapshot,0,0);
  outgoing.hidden = false;
  return true;
}

function dissolvePreview(entry) {
  const {outgoing} = entry;
  const animation = outgoing.animate([{opacity:1},{opacity:0}],{
    duration:300,easing:'cubic-bezier(.2,.72,.26,1)',fill:'forwards',
  });
  entry.fade = animation;
  animation.onfinish = ()=>{
    if (entry.fade!==animation) return;
    outgoing.hidden = true;
    animation.cancel();
    entry.fade = null;
  };
}

function chooseVariant(nextLayout,nextTheme) {
  if (nextLayout===layout && nextTheme===theme) return;
  const dissolves = comparisons.filter(entry=>!entry.pane.inert && rememberPreview(entry));
  layout = nextLayout;
  theme = nextTheme;
  for (const {group,key} of variantControls) {
    const value = key==='layout'?layout:theme;
    group.dataset.selection = value;
    for (const button of group.querySelectorAll('button')) button.setAttribute('aria-pressed',String(button.dataset[key]===value));
  }
  sizePreviews();
  refreshVariant();
  dissolves.forEach(dissolvePreview);
}
for (const {group,key,choose} of variantControls) {
  for (const button of group.querySelectorAll('button')) {
    button.addEventListener('click',()=>choose(button.dataset[key]));
  }
}

function configurationText(includeCopy) {
  const field = (label,value) => [label,value];
  const text = (label,value) => includeCopy ? field(label,value) : null;
  const color = (label,key) => field(label,cssRgba(colors[key]));
  const sections = [
    ['title（主标题）',[
      text('title文案（text）',copy.title),color('title颜色（color）','title'),color('title高亮颜色','highlight'),
    ]],
    ['highlight_title（主标题高亮）',[
      text('title文案高亮部分',highlightedAmounts(copy.title).join(' / ')),color('title高亮颜色','highlight'),
    ]],
    layout==='slotted' ? ['卖点资源区',[
      text('标题文案',copy.benefit),color('标题颜色','benefit'),text('副标题文案',copy.subtitle),
      color('副标题颜色','subtitle'),color('卖点卡片底色','cardFill'),
    ]] : ['副标题',[
      text('副标题文案',copy.plainSubtitle),color('副标题颜色','plainSubtitle'),
    ]],
    ['NotInterestButton（取消按钮）',[
      text('按钮文案（text）',copy.cancel),color('按钮背景色','cancelFill'),color('文案颜色','cancel'),
    ]],
    ['Button（主按钮）',[
      text('content文案（text）',copy.primary),color('content颜色（color）','primary'),
      color('按钮背景色（background_color）','primaryFill'),
    ]],
    ['背景配置',[field('background_color',backgroundValue(currentBackground()))]],
  ];
  const blocks = sections.map(([heading,fields])=>[
    '- '+heading,
    ...fields.filter(Boolean).map(([label,value])=>`  - ${label}：${value.replace(/\r?\n/g,'\n    ')}`),
  ].join('\n'));
  return `${modes[theme]} · ${layouts[layout]}\n\n${blocks.join('\n')}`;
}

async function copyConfiguration(includeCopy) {
  const value = configurationText(includeCopy);
  try {
    await navigator.clipboard.writeText(value);
    toast(includeCopy?'已复制配色与文案':'已复制所有配色');
  } catch {
    const field = $('palette-copy-text');
    field.value = value;
    $('palette-copy-dialog').showModal();
    field.select();
  }
}
$('copy-palette').addEventListener('click',()=>copyConfiguration(false));
$('copy-full-config').addEventListener('click',()=>copyConfiguration(true));

$('reset').addEventListener('click',()=>{
  drafts.slotted = {...defaultCopy};
  drafts.slotless = {...slotlessCopy};
  paletteEdits.clear();
  backgroundEdits.clear();
  ++backgroundRevision;
  showSampleBackground = true;
  backgroundVisible = true;
  for (const key of Object.keys(overlays)) {
    if (overlays[key]) URL.revokeObjectURL(overlays[key].url);
    overlays[key] = null;
  }
  refreshVariant();
  toast('已恢复默认参数');
});
for (const key of ['content','colors']) {
  $(`${key}-tab`).addEventListener('click',()=>{
    $('palette-actions').hidden = key!=='colors';
    for (const tab of ['content','colors']) {
      $(`${tab}-tab`).setAttribute('aria-selected',String(tab===key));
      $(`${tab}-pane`).hidden=tab!==key;
    }
  });
}
$('frame-toggle').addEventListener('click',event=>{
  const button=event.currentTarget;
  const enabled=button.getAttribute('aria-pressed')==='true';
  button.setAttribute('aria-pressed',String(!enabled));
  button.classList.toggle('is-on',!enabled);
  comparisons.forEach(({frame})=>frame.classList.toggle('frameless',enabled));
});
const previewResize = new ResizeObserver(()=>{
  sizePreviews();
  if (ready) render();
});
previewResize.observe(stage);
sizePreviews();

function exportOptions() {
  const targets=$('export-scope').value==='all'?items():[active];
  const mode=$('export-format').value;
  const hasVideo=targets.some(item=>mode==='video' || (mode==='auto' && item.type==='video'));
  const browserFormat=videoFormat();
  const blocked=hasVideo&&!browserFormat;
  const extension=browserFormat?.[1].toUpperCase();
  const notes=[`${targets.length} 项素材`];
  const overview = $('export-overview');
  const canOverview = targets.length>1 && !hasVideo;
  const includeOverview = canOverview && overview.checked;
  overview.disabled = !canOverview || !!exportController;
  if (targets.length>1) notes.push('打包为 ZIP');
  if (includeOverview) notes.push('总览每行最多 6 台');
  if (hasVideo && extension) notes.push(`${extension} 视频按原时长录制，请保持页面打开`);
  if (mode==='video' && targets.some(item=>item.type==='image')) notes.push('静态图按 3 秒导出');
  if (mode==='png' && targets.some(item=>item.type==='video')) notes.push($('export-scope').value==='current'?'视频使用预览当前帧':'视频使用首帧');
  if (blocked) notes.push('此浏览器不支持视频导出，可切换为 PNG');
  $('export-note').textContent=notes.join(' · ');
  $('run-export').disabled=blocked || !ready || !!exportController;
  return {targets,mode,browserFormat,blocked,includeOverview};
}

$('export-scope').addEventListener('change',exportOptions);
$('export-format').addEventListener('change',exportOptions);
$('export-overview').addEventListener('change',exportOptions);
const dialog=$('export-dialog');
$('open-export').addEventListener('click',()=>{
  $('export-scope').options[0].disabled=!materials.length;
  $('export-scope').value=materials.length?'all':'current';
  $('export-progress').hidden=true;
  exportOptions();
  dialog.showModal();
});
function closeExport() {
  if (exportController) {
    exportController.abort();
    return;
  }
  dialog.close();
}
$('cancel-export').addEventListener('click',closeExport);
$('close-export').addEventListener('click',closeExport);
dialog.addEventListener('cancel',event=>{
  if(exportController){event.preventDefault();closeExport();}
});

function download(blob,name) {
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;
  link.download=name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

$('export-form').addEventListener('submit',async event=>{
  event.preventDefault();
  if(exportController || !ready) return;
  const {targets,mode,browserFormat,blocked,includeOverview}=exportOptions();
  if(blocked) return;
  const time=$('export-scope').value==='current'?selectedVideo?.currentTime || 0:0;
  const session=new AbortController();
  exportController=session;
  const signal=session.signal;
  const snapshot=design('phone');
  const targetColors=targets.map(resolvedColors);
  const results=[];
  const reviewEntries=[];
  const errors=[];
  const hasVideo=targets.some(item=>mode==='video'||(mode==='auto'&&item.type==='video'));
  const steps=targets.length+Number(includeOverview);
  let audioContext;
  $('export-progress').hidden=false;
  $('progress-bar').value=0;
  $('progress-label').textContent='准备导出';
  $('cancel-export').textContent='停止导出';
  $('export-scope').disabled=$('export-format').disabled=true;
  exportOptions();
  try {
    if (hasVideo && window.AudioContext) {
      try {audioContext=new AudioContext();await audioContext.resume();}
      catch {await audioContext?.close().catch(()=>{});audioContext=null;}
    }
    selectedVideo?.pause();
    for (const [index,item] of targets.entries()) {
      const format=mode==='video'||(mode==='auto'&&item.type==='video')?browserFormat:null;
      const label=`${index+1} / ${targets.length} · ${item.name}`;
      $('progress-label').textContent=label;
      $('progress-bar').value=index/steps;
      try {
        const design={...snapshot,colors:targetColors[index]};
        const blob=await exportItem(item,design,format,signal,fraction=>{
          $('progress-bar').value=(index+Math.min(1,fraction))/steps;
        },audioContext,time);
        const base=item.name.replace(/\.[^.]+$/,'').replace(/[<>:"/\\|?*\u0000-\u001f]/g,'_').slice(0,120)||'preview';
        const prefix=targets.length>1?`${String(index+1).padStart(2,'0')}-`:'';
        const extension = format ? (blob.type.startsWith('video/mp4') ? 'mp4' : 'webm') : 'png';
        if (includeOverview) reviewEntries.push({item,design});
        results.push({blob,name:`${prefix}${base}-feed-banner.${extension}`});
      } catch(error) {
        signal.throwIfAborted();
        errors.push(`${item.name}（${error.message}）`);
      }
    }
    signal.throwIfAborted();
    if (!results.length) throw new Error(errors[0] || '没有可导出的文件');
    if (includeOverview && reviewEntries.length>1) {
      $('progress-label').textContent='正在生成合规总览';
      $('progress-bar').value=targets.length/steps;
      try {
        const blob=await exportOverview(reviewEntries,signal);
        results.unshift({blob,name:'00-feed-banner-review.png'});
      } catch(error) {
        signal.throwIfAborted();
        errors.push(`合规总览（${error.message}）`);
      }
    }
    if (targets.length>1) {
      $('progress-label').textContent='正在打包 ZIP';
      const archive=await bundle(results,signal);
      signal.throwIfAborted();
      download(archive,'feed-banner-previews.zip');
    } else download(results[0].blob,results[0].name);
    $('progress-bar').value=1;
    dialog.close();
    toast(errors.length?`已导出 ${results.length} 项，${errors.length} 项失败：${errors.slice(0,2).join('、')}`:`已导出 ${results.length} 项预览`,errors.length?8000:4200);
  } catch(error) {
    if (signal.aborted) dialog.close();
    else $('progress-label').textContent=error.message || '导出失败';
  } finally {
    await audioContext?.close().catch(()=>{});
    $('cancel-export').textContent='取消';
    $('export-scope').disabled=$('export-format').disabled=false;
    exportController=null;
    exportOptions();
  }
});

list();
syncSlots();
fatalAssets=await loadDesign();
if(fatalAssets.length) toast(`有 ${fatalAssets.length} 个 Figma 资源加载失败`,8000);
sample.thumbnail=sampleThumbnail(layout,theme);
defaultThumbnails.background=slotThumbnail('background');
defaultThumbnails.icon=slotThumbnail('icon');
ready=true;
select(active);
refreshCopy();
exportOptions();
