import {WIDTH, HEIGHT, SCALE, renderBanner} from './banner.js?v=crisp-preview';

const formats = [
  ['video/mp4;codecs=avc1.42001f,mp4a.40.2','mp4'], ['video/mp4','mp4'],
  ['video/webm;codecs=vp9,opus','webm'], ['video/webm;codecs=vp8,opus','webm'], ['video/webm','webm'],
];

export function videoFormat() {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return null;
  return formats.find(([mime]) => MediaRecorder.isTypeSupported(mime)) || null;
}

function until(target, event, signal, timeout = 15000) {
  return new Promise((resolve, reject) => {
    const finish = error => {
      clearTimeout(timer);
      target.removeEventListener(event, onEvent);
      target.removeEventListener('error', onError);
      signal?.removeEventListener('abort', onAbort);
      if (error) reject(error);
      else resolve();
    };
    const onEvent = () => finish();
    const onError = () => finish(new Error('浏览器无法解码或录制此视频'));
    const onAbort = () => finish(signal.reason);
    const timer = setTimeout(() => finish(new Error('视频读取超时')), timeout);
    if (signal?.aborted) return onAbort();
    target.addEventListener(event, onEvent, {once:true});
    target.addEventListener('error', onError, {once:true});
    signal?.addEventListener('abort', onAbort, {once:true});
  });
}

function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    const onDone = () => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    };
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(onDone,ms);
    if (signal?.aborted) return onAbort();
    signal?.addEventListener('abort',onAbort,{once:true});
  });
}

function makeVideo(url) {
  const video = document.createElement('video');
  video.playsInline = true;
  video.preload = 'auto';
  video.src = url;
  return video;
}

function still(canvas) {
  return new Promise((resolve,reject) => canvas.toBlob(blob => {
    if (blob) resolve(blob);
    else reject(new Error('PNG 编码失败'));
  },'image/png'));
}

async function recordCanvas(canvas, draw, videos, format, signal, report, audioContext) {
  if (!format) throw new Error('当前浏览器不支持视频导出');
  const [mimeType] = format;
  const [video] = videos;
  const duration = videos.length ? Math.max(...videos.map(source => source.duration)) : 3;
  if (!Number.isFinite(duration) || duration <= 0) throw new Error('无法读取视频时长');
  draw(true);
  const stream = canvas.captureStream(30);
  const [canvasTrack] = stream.getVideoTracks();
  const paint = (force = false) => {
    if (draw(force)!==false) canvasTrack?.requestFrame?.();
  };
  let audioSource;
  let audioOutput;
  let recorder;
  let ticker;
  try {
    if (videos.length === 1 && audioContext?.state === 'running') {
      audioSource = audioContext.createMediaElementSource(video);
      audioOutput = audioContext.createMediaStreamDestination();
      audioSource.connect(audioOutput);
      audioOutput.stream.getAudioTracks().forEach(track => stream.addTrack(track));
    } else {
      videos.forEach(source => { source.muted = true; });
    }
    const videoBitsPerSecond = Math.min(32000000,Math.max(10000000,Math.round(canvas.width*canvas.height*6)));
    recorder = new MediaRecorder(stream,{mimeType,videoBitsPerSecond});
    const chunks = [];
    const recording = new Promise((resolve,reject) => {
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = () => {
        if (chunks.length) resolve(new Blob(chunks,{type:recorder.mimeType || mimeType}));
        else reject(new Error('没有生成视频数据'));
      };
      recorder.onerror = event => reject(event.error || new Error('录制失败'));
    });
    recording.catch(() => {});
    const started = performance.now();
    recorder.start(1000);
    // Paint after capture starts so its first frame contains the composite.
    paint(true);
    const finished = videos.length
      ? Promise.all(videos.map(source => until(source,'ended',signal,Math.max(30000,(source.duration+30)*1000))))
      : delay(duration*1000,signal);
    finished.catch(() => {});
    ticker = setInterval(() => {
      paint();
      report((performance.now()-started)/(duration*1000));
    },1000/30);
    await Promise.all(videos.map(source => source.play()));
    await Promise.race([finished,recording]);
    paint(true);
    if (recorder.state !== 'inactive') recorder.stop();
    return await recording;
  } finally {
    clearInterval(ticker);
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    audioSource?.disconnect();
    audioOutput?.disconnect();
    stream.getTracks().forEach(track => track.stop());
  }
}

export async function exportItem(item, design, format, signal, report, audioContext, stillTime) {
  signal.throwIfAborted();
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH*SCALE;
  canvas.height = HEIGHT*SCALE;
  const video = item.type === 'video' ? makeVideo(item.url) : null;
  try {
    if (video) {
      if (video.readyState < 2) await until(video,'loadeddata',signal);
      if (!format && stillTime > 0) {
        const seek = until(video,'seeked',signal);
        video.currentTime = Math.min(stillTime,video.duration);
        await seek;
      }
    }
    const source = video || item.image;
    if (format) return await recordCanvas(canvas,()=>renderBanner(canvas,design,source,item.alphaMode),video?[video]:[],format,signal,report,audioContext);
    renderBanner(canvas,design,source,item.alphaMode);
    return await still(canvas);
  } finally {
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
  }
}

function reviewGrid(count) {
  const phoneWidth = 244;
  const bezel = 6;
  const screenWidth = phoneWidth - 2*bezel;
  const screenHeight = screenWidth * HEIGHT/WIDTH;
  const phoneHeight = screenHeight + 2*bezel;
  const gap = 32;
  const margin = 54;
  const columns = Math.min(count,6);
  const rows = Math.ceil(count/columns);
  const width = 2*margin + columns*phoneWidth + (columns-1)*gap;
  const height = 2*margin + rows*phoneHeight + (rows-1)*gap;
  const positions = Array.from({length:count},(_,index)=>{
    const row = Math.floor(index/columns);
    const columnsInRow = Math.min(columns,count-row*columns);
    return {
      x:margin + (columns-columnsInRow)*(phoneWidth+gap)/2 + (index%columns)*(phoneWidth+gap),
      y:margin + row*(phoneHeight+gap),
    };
  });
  return {width,height,phoneWidth,phoneHeight,screenWidth,screenHeight,bezel,positions};
}

function drawReviewBackground(ctx, grid, scale) {
  ctx.fillStyle = '#fff';
  ctx.fillRect(0,0,ctx.canvas.width/scale,ctx.canvas.height/scale);
  const {phoneWidth,phoneHeight,positions} = grid;
  ctx.save();
  ctx.shadowColor = '#17172440';
  ctx.shadowBlur = 19*scale;
  ctx.shadowOffsetY = 9*scale;
  ctx.fillStyle = '#202025';
  for (const {x,y} of positions) {
    ctx.beginPath();
    ctx.roundRect(x,y,phoneWidth,phoneHeight,27);
    ctx.fill();
  }
  ctx.restore();
}

function drawReviewScreen(ctx, grid, canvas, index) {
  const {bezel,screenWidth,screenHeight,positions} = grid;
  const x = positions[index].x + bezel;
  const y = positions[index].y + bezel;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x,y,screenWidth,screenHeight,21);
  ctx.clip();
  ctx.drawImage(canvas,x,y,screenWidth,screenHeight);
  ctx.restore();
}

export async function exportOverview(entries, signal) {
  const grid = reviewGrid(entries.length);
  const canvas = document.createElement('canvas');
  const scale = Math.min(WIDTH*SCALE/grid.screenWidth,8192/Math.max(grid.width,grid.height),Math.sqrt(24_000_000/(grid.width*grid.height)));
  canvas.width = Math.ceil(grid.width*scale/2)*2;
  canvas.height = Math.ceil(grid.height*scale/2)*2;
  const ctx = canvas.getContext('2d',{alpha:false});
  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.imageSmoothingQuality = 'medium';
  const tile = document.createElement('canvas');
  tile.width = Math.ceil(grid.screenWidth*scale);
  tile.height = Math.ceil(tile.width*HEIGHT/WIDTH);
  drawReviewBackground(ctx,grid,scale);
  for (const [index,{item,design}] of entries.entries()) {
    signal.throwIfAborted();
    const video = item.type==='video'?makeVideo(item.url):null;
    try {
      if (video && video.readyState<2) await until(video,'loadeddata',signal);
      renderBanner(tile,design,video || item.image,item.alphaMode);
      drawReviewScreen(ctx,grid,tile,index);
    } finally {
      if (video) {
        video.removeAttribute('src');
        video.load();
      }
    }
  }
  return await still(canvas);
}

const crcTable = Uint32Array.from({length:256},(_,index) => {
  let number = index;
  for(let bit=0;bit<8;bit++) number = number & 1 ? (number >>> 1) ^ 0xedb88320 : number >>> 1;
  return number >>> 0;
});

async function crc32(blob,signal) {
  let checksum = 0xffffffff;
  const reader = blob.stream().getReader();
  try {
    while (true) {
      signal.throwIfAborted();
      const {value,done} = await reader.read();
      if (done) return (checksum ^ 0xffffffff) >>> 0;
      for (const byte of value) checksum = (checksum >>> 8) ^ crcTable[(checksum ^ byte) & 255];
    }
  } finally {
    await reader.cancel();
    reader.releaseLock();
  }
}

export async function bundle(entries,signal) {
  const local = [];
  const directory = [];
  const encoder = new TextEncoder();
  if (entries.length >= 65535) throw new Error('单次导出素材数量超出 ZIP 限制');
  let offset = 0;
  let directorySize = 0;
  for (const {name,blob} of entries) {
    const bytes = encoder.encode(name);
    const flags = 0x0800;
    const checksum = await crc32(blob,signal);
    if (blob.size + offset >= 0xffffffff || bytes.length >= 65535) throw new Error('ZIP 已达大小上限，请分批导出');
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);
    h.setUint16(4,20,true);
    h.setUint16(6,flags,true);
    h.setUint16(12,33,true);
    h.setUint32(14,checksum,true);
    h.setUint32(18,blob.size,true);
    h.setUint32(22,blob.size,true);
    h.setUint16(26,bytes.length,true);
    local.push(h.buffer,bytes,blob);
    const d = new DataView(new ArrayBuffer(46));
    d.setUint32(0,0x02014b50,true);
    d.setUint16(4,20,true);
    d.setUint16(6,20,true);
    d.setUint16(8,flags,true);
    d.setUint16(14,33,true);
    d.setUint32(16,checksum,true);
    d.setUint32(20,blob.size,true);
    d.setUint32(24,blob.size,true);
    d.setUint16(28,bytes.length,true);
    d.setUint32(42,offset,true);
    directory.push(d.buffer,bytes);
    offset += h.byteLength + bytes.length + blob.size;
    directorySize += d.byteLength + bytes.length;
  }
  if (offset + directorySize + 22 >= 0xffffffff) throw new Error('ZIP 已达大小上限，请分批导出');
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);
  end.setUint16(8,entries.length,true);
  end.setUint16(10,entries.length,true);
  end.setUint32(12,directorySize,true);
  end.setUint32(16,offset,true);
  return new Blob([...local,...directory,end.buffer],{type:'application/zip'});
}
