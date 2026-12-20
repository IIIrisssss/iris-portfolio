import {paintBackground} from './background-css.js?v=crisp-preview';
import {videoVisual} from './alpha-video.js?v=crisp-preview';

export const WIDTH = 390;
export const HEIGHT = 844;
export const SCALE = 2;
export const screens = {
  phone:{width:WIDTH,height:HEIGHT,scale:SCALE,bezel:8,radius:39},
  tablet:{width:1366,height:1024,scale:1,bezel:13,radius:41},
};
const tablet = screens.tablet;
const tabletBackdrop = {x:333,width:700,height:1516};
const tabletSlotlessHero = {x:445.514,y:191.695,width:474.972,height:401.899};
const tabletHero = {x:445.2805,y:140.126,width:475.439,height:402.294};


export const defaultCopy = {
  title: 'Join the Scan Code Challenge & get up to $75',
  benefit: 'Invite to get rewards',
  subtitle: 'After your friends download the app, scan YOUR QR code, the reward is YOURS',
  plainSubtitle: 'Just show your code and stack rewards！',
  cancel: 'Not interested',
  primary: 'Join now',
};

export const slotlessCopy = {
  ...defaultCopy,
  title: 'Have Friends Scan & Get Up to $100',
};

const heroTop = {slotted:108.8,slotless:151};

const assets = {};
const designLayers = {};

function makeLayer(draw,screen=screens.phone) {
  const layer = document.createElement('canvas');
  layer.width = screen.width*screen.scale;
  layer.height = screen.height*screen.scale;
  const ctx = layer.getContext('2d');
  ctx.scale(screen.scale,screen.scale);
  draw(ctx);
  return layer;
}

function drawLayer(ctx,name,screen=screens.phone) {
  const layer = designLayers[name];
  if (layer) ctx.drawImage(layer,0,0,screen.width,screen.height);
}
const commonSvgs = [
  'Signal', 'Connection', 'Battery', 'Ellipse54', 'Ellipse55', 'Group2147234651', 'Vector',
  'IconFrame32Pt', 'IconFrame32Pt1', 'CreateIcon', 'IconFrame32Pt2', 'IconFrame32Pt3',
  'IconFrame24Pt', 'IconFrame24Pt1', 'Star24', 'Vector1', 'Vector2', 'Frame', 'Frame1',
];
const slottedSvgs = ['TopOverlay','IconChevronDownDouble','Star78'];
const tabletSvgs = [
  '', 'Ellipse54','Ellipse55','Group2147234651','Vector','Star24','Star78','Vector1','Vector2',
  'Frame','Frame1','IconFrame','IconFrame1','IconFrame2','IconFrame3','CreateIcon',
  'IconLive','AlertBadge','IconMagnifyingGlass','CombinedShape','CombinedShape1','BatteryIcon',
];
const slotlessSvgs = ['','Star1','Group2147234652','ShV4EyHEpaK6A1','ShV4EyHEpaK6A3','Vector3','Vector4','Group2147234663'];

export function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('浏览器无法读取这张图片'));
    image.src = url;
  });
}

export async function loadDesign() {
  const resources = [
    ...[...commonSvgs,...slottedSvgs].map(name => [name,'svg']),
    ...['Image202608121757491','Subtract','Image202608131244531'].map(name => [name,'png']),
    ...[...commonSvgs,...slotlessSvgs].map(name => ['slotless/'+name,'svg']),
    ['slotless/ShV4EyHEpaK6A2','png'],
    ...tabletSvgs.map(name => ['tablet/'+name,'svg']),
    ...['Subtract','Image202608131244531','Rectangle2131354703'].map(name => ['tablet/'+name,'png']),
    ...tabletSvgs.filter(name=>!['Star78','Frame1'].includes(name)).filter(name=>!['Star24','Vector1','Vector2'].includes(name)).map(name=>['tablet-slotless/'+name,'svg']),
    ...['1','Star1','Group2147234652','Vector1','Vector2','Vector3','Vector4','Star24','Group2147234663','ShV4EyHEpaK6A1','ShV4EyHEpaK6A3'].map(name=>['tablet-slotless/'+name,'svg']),
    ['tablet-slotless/ShV4EyHEpaK6A2','png'],
  ];
  const [results] = await Promise.all([
    Promise.allSettled(resources.map(async ([name, extension]) => {
      const url = name.replace(/([^/]*)$/,'img$1');
      assets[name] = await loadImage(`./assets/${url}.${extension}`);
    })),
    ...['400 13px StudioSans', '600 16px StudioSans', '620 28px StudioSans', '700 17px StudioSans', '500 17px StudioText', '700 17px StudioText'].map(font => document.fonts.load(font).catch(() => [])),
  ]);
  designLayers.overlay = makeLayer(topOverlay);
  designLayers.artwork = makeLayer(drawSlottedArt);
  designLayers.slotlessArt = makeLayer(drawSlotlessArt);
  const slotlessBackdrop = makeLayer(drawSlotlessPattern);
  for (const layout of ['slotted','slotless']) {
    const prefix = layout === 'slotless' ? 'slotless/' : '';
    for (const theme of ['light','dark']) {
      designLayers[layout+theme+'background'] = makeLayer(ctx=>{
        designBackground(ctx,layout,theme,slotlessBackdrop,false);
      });
      designLayers[layout+theme+'chrome'] = makeLayer(ctx=>chrome(ctx,prefix,theme));
    }
  }
  designLayers.tabletArt = makeLayer(drawTabletArt,tablet);
  designLayers.tabletSlotlessArt = makeLayer(drawTabletSlotlessArt,tablet);
  for (const prefix of ['tablet/','tablet-slotless/']) {
    for (const theme of ['light','dark']) {
      designLayers[prefix+theme+'background'] = makeLayer(ctx=>{
        drawTabletBackdrop(ctx,theme,prefix,false);
      },tablet);
      designLayers[prefix+theme+'chrome'] = makeLayer(ctx=>drawTabletChrome(ctx,theme,prefix),tablet);
    }
  }
  return resources.filter((_, index) => results[index].status === 'rejected').map(([name]) => name);
}

const family = 'StudioSans, "PingFang SC", "Hiragino Sans", "Apple SD Gothic Neo", Arial, sans-serif';
const textFamily = 'StudioText, StudioSans, Arial, sans-serif';
const boxes = {
  title: {width:342, size:28, weight:620, line:33.6, lines:2},
  benefit: {width:193.33, size:17, weight:700, line:22.1, lines:1},
  subtitle: {width:234, size:13, weight:400, line:16.9, lines:3},
  plainSubtitle: {width:342, size:13, weight:400, line:16.9, lines:1},
  cancel: {width:116, size:16, weight:600, line:20.8, lines:1},
  primary: {width:126, size:16, weight:600, line:20.8, lines:1},
};

const tabletBoxes = {
  ...boxes,
  title:{...boxes.title,width:416.923,size:34.13,line:40.956},
  benefit:{...boxes.benefit,width:235.68,size:20.724,line:26.9412},
  subtitle:{...boxes.subtitle,width:280.381,size:17.067,line:22.1871},
  cancel:{...boxes.cancel,width:141.413,size:19.505,line:25.3565},
  primary:{...boxes.primary,width:153.61,size:19.505,line:25.3565},
};

const tabletSlotlessBoxes = {
  ...tabletBoxes,
  title:{...tabletBoxes.title,width:416.514,size:34.101,line:40.9212},
  plainSubtitle:{...boxes.plainSubtitle,width:416.514,size:15.832,line:20.5816},
  cancel:{...tabletBoxes.cancel,width:141.274,size:19.486,line:25.3318},
  primary:{...tabletBoxes.primary,size:19.486,line:25.3318},
};

const number = String.raw`\d+(?:[.,'’\u00A0\u202F ]\d+)*`;
const currency = String.raw`(?:US\$|CA\$|C\$|A\$|HK\$|S\$|R\$|NT\$|NZ\$|[$＄¥￥₩￦€£₹₽₺₫₱฿₴₪₦₲₡₵₸]|(?:USD|BRL|KRW|JPY|EUR|GBP|CNY|RMB|CAD|AUD|HKD|TWD|SGD|INR|IDR|VND|MXN|NZD|PHP|THB|RUB|AED|SAR|ZAR|TRY|MYR)(?![A-Za-z]))`;
const localUnit = String.raw`(?:万\s*円|만\s*원|円|元|원)`;
const suffix = String.raw`(?:${localUnit}(?:[ \u00A0\u202F]*分)?|reais\b|real\b|${currency})`;
const amount = new RegExp(
  String.raw`(?:[+−-]?${currency}[ \u00A0\u202F]*[+−-]?${number}(?:[ \u00A0\u202F]*${localUnit}分)?|[+−-]?${number}[ \u00A0\u202F]*${suffix})`, 'giu',
);
export const highlightedAmounts = text => [...text.matchAll(amount)].map(match=>match[0]);
const graphemes = new Intl.Segmenter(undefined, {granularity:'grapheme'});
const words = new Intl.Segmenter(undefined, {granularity:'word'});
const isCJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

function chunks(text, highlight) {
  const result = [];
  const appendWords = value => {
    for (const {segment} of words.segment(value)) {
      if (isCJK.test(segment)) {
        for (const unit of graphemes.segment(segment)) result.push({text:unit.segment});
      } else {
        result.push({text:segment});
      }
    }
  };
  let last = 0;
  if (highlight) {
    for (const match of text.matchAll(amount)) {
      appendWords(text.slice(last, match.index));
      result.push({text:match[0], highlight:true});
      last = match.index + match[0].length;
    }
  }
  appendWords(text.slice(last));
  return result;
}

function mergeRuns(parts) {
  const runs = [];
  for (const part of parts) {
    const previous = runs.at(-1);
    if (previous && previous.highlight === part.highlight) previous.text += part.text;
    else runs.push({...part});
  }
  return runs;
}

function wrap(ctx, value, box, highlight) {
  const lines = [];
  for (const paragraph of value.replace(/\r\n?/g, '\n').split('\n')) {
    let line = [];
    const width = entries => ctx.measureText(entries.map(part => part.text).join('')).width;
    const push = () => {
      while (line.length && /^\s+$/.test(line.at(-1).text)) line.pop();
      lines.push(mergeRuns(line));
      line = [];
    };
    // Keep ordinary words with their punctuation and keep each currency amount intact.
    const segments = [];
    for (const part of chunks(paragraph, highlight)) {
      const last = segments.at(-1);
      if (last && !part.highlight && !last.highlight && !/\s/.test(part.text) && !/\s/.test(last.text)
          && !isCJK.test(part.text) && !isCJK.test(last.text)) {
        last.text += part.text;
      } else {
        segments.push(part);
      }
    }
    for (const part of segments) {
      if (/^\s+$/.test(part.text)) {
        if (line.length) line.push(part);
        continue;
      }
      if (line.length && width([...line, part]) > box.width) push();
      if (width([part]) <= box.width) {
        line.push(part);
        continue;
      }
      for (const {segment} of graphemes.segment(part.text)) {
        const unit = {text:segment, highlight:part.highlight};
        if (line.length && width([...line, unit]) > box.width) push();
        line.push(unit);
      }
    }
    push();
    if (lines.length > box.lines) break;
  }
  return lines;
}

function font(ctx, weight, size, fonts = family) {
  ctx.font = `${weight} ${size}px ${fonts}`;
  ctx.textBaseline = 'alphabetic';
}

function baseline(ctx, y, lineHeight) {
  const metrics = ctx.measureText('Ag');
  const ascent = metrics.fontBoundingBoxAscent || metrics.actualBoundingBoxAscent;
  const descent = metrics.fontBoundingBoxDescent || metrics.actualBoundingBoxDescent;
  return y + (lineHeight - ascent - descent) / 2 + ascent;
}

function ellipsis(ctx, runs, width) {
  const units = runs.flatMap(run => [...graphemes.segment(run.text)].map(({segment})=>({...run,text:segment})));
  const marker = {text:'…'};
  while (units.length && ctx.measureText(units.map(unit=>unit.text).join('').trimEnd()+marker.text).width > width) {
    units.pop();
  }
  while (units.length && /^\s+$/.test(units.at(-1).text)) units.pop();
  return mergeRuns([...units,marker]);
}

export function prepareCopy(ctx,copy,device='phone',layout='slotted') {
  const metrics = device==='tablet' ? (layout==='slotless'?tabletSlotlessBoxes:tabletBoxes) : boxes;
  return layoutCopy(ctx,copy,metrics);
}

function layoutCopy(ctx,copy,metrics) {
  return Object.fromEntries(Object.entries(metrics).map(([key, box]) => {
    font(ctx, box.weight, box.size);
    const lines = wrap(ctx, (copy[key] || '').trim(), box, key === 'title');
    const overflow = lines.length > box.lines || lines.some(line => ctx.measureText(line.map(run => run.text).join('')).width > box.width);
    const visibleLines = lines.slice(0,box.lines);
    if (overflow) visibleLines[visibleLines.length-1] = ellipsis(ctx,visibleLines.at(-1),box.width);
    return [key,{lines:visibleLines,overflow,box}];
  }));
}

function rgba([hex, alpha]) {
  const value = Number.parseInt(hex.slice(1), 16);
  return `rgba(${value >> 16},${value >> 8 & 255},${value & 255},${alpha / 100})`;
}

function drawCopy(ctx, prepared, colors, key, x, y, centered = false) {
  const box = prepared[key].box;
  font(ctx, box.weight, box.size);
  let top = baseline(ctx, y, box.line);
  for (const line of prepared[key].lines) {
    const whole = line.map(run => run.text).join('');
    const start = centered ? x - ctx.measureText(whole).width / 2 : x;
    let prefix = '';
    for (const run of line) {
      ctx.fillStyle = rgba(colors[run.highlight ? 'highlight' : key]);
      ctx.fillText(run.text, start + ctx.measureText(prefix).width, top);
      prefix += run.text;
    }
    top += box.line;
  }
}

function image(ctx, name, x, y, w, h) {
  if (assets[name]) ctx.drawImage(assets[name], x, y, w, h);
}

function area(ctx, x, y, w, h, draw) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  draw();
  ctx.restore();
}

function transformed(ctx, x, y, w, h, degrees, draw, flip = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(degrees * Math.PI / 180);
  if (flip) ctx.scale(1, -1);
  draw(-w / 2, -h / 2, w, h);
  ctx.restore();
}

function fit(ctx, source, x, y, w, h, mode) {
  if (!source) return;
  const sw = source.videoWidth || source.naturalWidth || source.width;
  const sh = source.videoHeight || source.naturalHeight || source.height;
  if (!sw || !sh || ('readyState' in source && source.readyState < 2)) return;
  const scale = (mode === 'cover' ? Math.max : Math.min)(w / sw, h / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  area(ctx, x, y, w, h, () => ctx.drawImage(source, x + (w-dw)/2, y + (h-dh)/2, dw, dh));
}

function fillSampleBase(ctx,theme,slotless,x,width,height) {
  let fill = theme==='light'?'#eeede5':'#100714';
  if (slotless && theme!=='light') {
    fill = ctx.createLinearGradient(0,0,0,1516);
    fill.addColorStop(0,'#100714');
    fill.addColorStop(1,'#032600');
  }
  ctx.fillStyle = fill;
  ctx.fillRect(x,0,width,height);
}

function designBackground(ctx, layout='slotted', theme='dark', slotlessBackdrop, showBase=true) {
  const slotless = layout === 'slotless';
  const prefix = slotless ? 'slotless/' : '';
  const light = theme === 'light';
  if (showBase) fillSampleBase(ctx,theme,slotless,0,WIDTH,HEIGHT);
  ctx.save();
  if (light) ctx.globalAlpha = .18;
  if (slotless && slotlessBackdrop) ctx.drawImage(slotlessBackdrop,0,0,WIDTH,HEIGHT);
  transformed(ctx,254.316,222.124,202.567,220.245,36.59,(x,y,w,h)=>{
    image(ctx,prefix+'Ellipse54',x-w*.7705,y-h*.7087,w*2.541,h*2.4174);
  });
  transformed(ctx,195.115,.398,601.792,179.319,-.14,(x,y,w,h)=>{
    image(ctx,prefix+'Ellipse55',x-w*.2969,y-h*.9964,w*1.5938,h*2.9928);
  });
  if (slotless) {
    rotatedAsset(ctx,'slotless/Vector',80.055,195.94,48.4506,48.4713,-92.15);
    rotatedAsset(ctx,'slotless/Vector1',316.52,479.51,43.8736,43.8925,79.65);
    rotatedAsset(ctx,'slotless/Vector2',95.75,734.80,35.4998,35.515,95.02);
  } else {
    image(ctx,'Group2147234651',-16.37,74.49,453.832,428.542);
    rotatedAsset(ctx,'Vector',94.533,191.5365,46.547,46.567,-176.83);
  }
  ctx.restore();
}

function rotatedAsset(ctx,name,x,y,w,h,degrees) {
  transformed(ctx,x,y,w,h,degrees,(...coords)=>image(ctx,name,...coords));
}

function masked(ctx, content, mask, x,y,w,h,mx,my,mw,mh) {
  // Isolate the operation so the mask only applies to the associated image.
  const canvas = Object.assign(document.createElement('canvas'),{width:Math.ceil(w*SCALE),height:Math.ceil(h*SCALE)});
  const layer = canvas.getContext('2d');
  layer.scale(SCALE,SCALE);
  image(layer,content,0,0,w,h);
  layer.globalCompositeOperation = 'destination-in';
  image(layer,mask,mx,my,mw,mh);
  ctx.drawImage(canvas,x,y,canvas.width/SCALE,canvas.height/SCALE);
}

function drawSlotlessPattern(ctx,prefix='slotless/') {
  rotatedAsset(ctx,prefix+'Star1',202.875,300.1275,311.957,360.217,102.83);
  const w = 493.0;
  const h = 492.0;
  transformed(ctx,239.00,247.64,w,h,-4.32,(x,y)=>{
    masked(ctx,prefix+'Group2147234652',prefix+'Group2147234651',x,y,w,h,53.596,144.807,350.329,342.975);
  });
}

function drawSlotlessArt(ctx) {
  ctx.translate(0,heroTop.slotless);
  area(ctx,0,0,390,330,()=>{
    const photo = 'slotless/ShV4EyHEpaK6A2';
    masked(ctx,photo,'slotless/ShV4EyHEpaK6A1',14.625,12.74,395.46,395.46,-3.641,147.258,211.258,179);
    rotatedAsset(ctx,'slotless/Vector3',116.3715,233.681,28.1275,40.7055,-15.5);
    rotatedAsset(ctx,'slotless/Vector4',151.6805,212.284,23.9331,35.2626,-13.86);
    masked(ctx,photo,'slotless/ShV4EyHEpaK6A3',-12.909,-51.31,393.471,393.471,128.93,67.313,256.297,233);
    ctx.globalCompositeOperation = 'lighten';
    rotatedAsset(ctx,'slotless/Star24',170.278,188.278,11.9893,11.9893,-25.03);
    ctx.globalCompositeOperation = 'source-over';
    image(ctx,'slotless/Group2147234663',314,95,27.129,27.129);
  });
}

function drawSlottedArt(ctx) {
  ctx.save();
  ctx.translate(0,heroTop.slotted);
  area(ctx, 0, 0, 390, 330, () => {
    image(ctx, 'Subtract', -26.52, -42.2, 439.003, 383.729);
    ctx.globalCompositeOperation = 'lighten';
    transformed(ctx,337.6895,293.9695,11.569,11.569,-32.6,(...coords)=>image(ctx,'Star24',...coords));
    ctx.globalCompositeOperation = 'source-over';
    transformed(ctx,339.07,161.04,24.574,24.574,174.23,(...coords)=>image(ctx,'Star78',...coords),true);
    transformed(ctx,150.1585,129.189,33.649,45.558,9.66,(...coords)=>image(ctx,'Vector1',...coords));
    transformed(ctx,201.462,120.416,29.909,42.309,11.31,(...coords)=>image(ctx,'Vector2',...coords));
    transformed(ctx,337.728,40.5555,162.594,104.831,25.29,(x,y,w,h) => {
      area(ctx,x,y,w,h,()=>image(ctx,'Image202608131244531',x-w*1.108,y+h*.1598,w*2.0487,h*2.6782));
    });
  });
  ctx.restore();
}

export function sampleThumbnail(layout,theme) {
  const canvas = Object.assign(document.createElement('canvas'),{width:390,height:330});
  const ctx = canvas.getContext('2d');
  ctx.translate(0,-heroTop[layout]);
  fillSampleBase(ctx,theme,layout==='slotless',0,WIDTH,HEIGHT);
  drawLayer(ctx,layout+theme+'background');
  drawLayer(ctx,layout==='slotless'?'slotlessArt':'artwork');
  return canvas.toDataURL();
}

export function slotThumbnail(name) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (name === 'background') {
    canvas.width = 90;
    canvas.height = 96;
    ctx.scale(.23,.23);
    designBackground(ctx);
  } else {
    canvas.width = canvas.height = 80;
    drawBenefitIcon(ctx,null,0,0);
  }
  return canvas.toDataURL();
}

function drawBenefitIcon(ctx, icon, x, y) {
  if (icon) {
    fit(ctx, icon, x, y, 80, 80, 'contain');
    return;
  }
  area(ctx,x+2,y+14,75,50,()=>image(ctx,'Image202608121757491',x+2-75*.1902,y+14-50*.498,75*1.3804,50*2.0735));
}

function round(ctx, x, y, w, h, radius, fill) {
  ctx.beginPath();
  ctx.roundRect(x,y,w,h,radius);
  ctx.fillStyle = fill;
  ctx.fill();
}

const paintCache = new Map();

function tint(ctx,name,x,y,w,h,color,intrinsicAlpha=255,flip=false) {
  if (!assets[name]) return;
  const key = name+' '+color[0];
  if (!paintCache.has(key)) {
    const layer = Object.assign(document.createElement('canvas'),{width:Math.ceil(w*SCALE),height:Math.ceil(h*SCALE)});
    const paint = layer.getContext('2d');
    paint.drawImage(assets[name],0,0,layer.width,layer.height);
    if (intrinsicAlpha !== 255) {
      const mask = paint.getImageData(0,0,layer.width,layer.height);
      for (let i=3; i<mask.data.length; i+=4) mask.data[i] *= 255/intrinsicAlpha;
      paint.putImageData(mask,0,0);
    }
    if (/(?:^|\/)Frame1?$/.test(name) || name==='tablet-slotless/1') {
      // The three Figma paths form one solid shape. Bridge the two internal
      // joins while retaining the antialiased outer silhouette.
      paint.fillStyle = '#fff';
      paint.fillRect(layer.width*43/174,0,layer.width*88/174,layer.height);
    }
    paint.globalCompositeOperation = 'source-in';
    paint.fillStyle = color[0];
    paint.fillRect(0,0,layer.width,layer.height);
    if (paintCache.size>40) paintCache.clear();
    paintCache.set(key,layer);
  }
  ctx.save();
  ctx.globalAlpha = color[1]/100;
  if (flip) {
    ctx.translate(x,y+h);
    ctx.scale(1,-1);
    x=y=0;
  }
  ctx.drawImage(paintCache.get(key),x,y,w,h);
  ctx.restore();
}

function renderButton(ctx, prefix, x, y, color, neutral=false) {
  const name = prefix + (neutral?'Frame':'Frame1');
  if (assets[name]) tint(ctx,name,x,y,174,52,color,neutral?33:255);
  else round(ctx,x,y,174,52,26,rgba(color));
}

function topOverlay(ctx) {
  ctx.save();
  ctx.translate(0,136);
  ctx.scale(1,-1);
  image(ctx,'TopOverlay',0,0,390,136);
  ctx.restore();
}

function chrome(ctx,prefix,theme) {
  const ink = theme==='light'?'#000000':'#ffffff';
  const faded = ink+'bf';
  const topIcon = (name,...box) => tint(ctx,prefix+name,...box,[ink,100]);
  font(ctx,590,17,'system-ui, sans-serif');
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.fillText('8:00',64,baseline(ctx,16,20.4));
  ctx.textAlign = 'start';
  topIcon('Signal',284.002,19.201,21.298,12.798);
  topIcon('Connection',312,19,17.68,13);
  topIcon('Battery',334.998,19,29.432,14);
  topIcon('IconFrame24Pt',15.5008,56.5,25.1496,25.5864);
  topIcon('IconFrame24Pt1',350,56.5,24.0528,25.5528);
  font(ctx,500,17,textFamily);
  const y = baseline(ctx,58,22.1);
  ctx.fillStyle = faded;
  ctx.fillText('Following',117,y);
  const forYou = 117 + ctx.measureText('Following').width + 16;
  font(ctx,700,17,textFamily);
  ctx.fillStyle = ink;
  ctx.fillText('For You',forYou,y);
  round(ctx,forYou+(ctx.measureText('For You').width-24)/2,87.1,24,2,.5,ink);

  ctx.fillStyle = '#000';
  ctx.fillRect(0,761,390,83);
  ctx.fillStyle = '#ffffff33';
  ctx.fillRect(0,761,390,.5);
  const tabs = [
    ['Home','IconFrame32Pt3'],['Friends','IconFrame32Pt2'],['','CreateIcon'],
    ['Inbox','IconFrame32Pt1'],['Me','IconFrame32Pt'],
  ];
  font(ctx,500,10,textFamily);
  ctx.textAlign = 'center';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '.2287px';
  tabs.forEach(([label, asset], index) => {
    const x = 39 + 78*index;
    if (!label) {
      image(ctx,prefix+asset,173,771,43,28);
      return;
    }
    image(ctx,prefix+asset,x-16,763,32,32);
    ctx.fillStyle = index === 0 ? 'white' : '#ffffffbf';
    ctx.fillText(label,x,baseline(ctx,794,13));
  });
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.textAlign = 'start';
  round(ctx,125,831,140,5,2.5,'#fff');
}

export function renderBanner(canvas, design, source, alphaMode) {
  const screen = screens[design.device] || screens.phone;
  const visual = source && 'videoWidth' in source ? videoVisual(source,alphaMode) : source;
  const ctx = canvas.getContext('2d', {alpha:false});
  ctx.imageSmoothingQuality = 'medium';
  const scale = canvas.width / screen.width;
  ctx.setTransform(scale,0,0,scale,0,0);
  if (screen===tablet) {
    renderTablet(ctx,design,visual);
    return;
  }
  const {background,layout,theme} = design;
  const slotless = layout === 'slotless';
  const backdrop = layout+theme+'background';
  const sampleBackground = design.showSampleBackground ?? !background;
  drawConfiguredBackground(ctx,design,screens.phone);
  if (background) fit(ctx,background,-155,0,700,1516,'cover');
  else if (sampleBackground) {
    if (!design.useCustomBackground) fillSampleBase(ctx,theme,slotless,0,WIDTH,HEIGHT);
    if (designLayers[backdrop]) drawLayer(ctx,backdrop);
    else designBackground(ctx,layout,theme,undefined,false);
  }
  if (!slotless && theme==='dark' && sampleBackground) drawLayer(ctx,'overlay');
  if (visual) fit(ctx,visual,0,heroTop[layout],390,330,'contain');
  else drawLayer(ctx,slotless?'slotlessArt':'artwork');
  drawLayer(ctx,layout+theme+'chrome');
  drawPhoneContent(ctx,design);
}

function drawPhoneContent(ctx,{layout,colors,icon,prepared}) {
  const slotless = layout === 'slotless';
  const prefix = slotless ? 'slotless/' : '';
  drawCopy(ctx,prepared,colors,'title',24,slotless?536.9:450.8);
  if (slotless) {
    drawCopy(ctx,prepared,colors,'plainSubtitle',24,616.1);
  } else {
    round(ctx,16,534,358,100,18,rgba(colors.cardFill));
    ctx.beginPath();
    ctx.roundRect(16.25,534.25,357.5,99.5,17.75);
    ctx.strokeStyle=rgba(colors.cardStroke);
    ctx.lineWidth=.5;
    ctx.stroke();
    drawBenefitIcon(ctx,icon,32,544);
    const subtitleHeight = prepared.subtitle.lines[0].length ? 30 + 16.9*prepared.subtitle.lines.length : 0;
    const cardTop = 584 - Math.max(20,subtitleHeight)/2;
    drawCopy(ctx,prepared,colors,'benefit',128,cardTop);
    drawCopy(ctx,prepared,colors,'subtitle',128,cardTop+30);
  }
  const buttonTop = slotless ? 649 : 650;
  renderButton(ctx,prefix,16,buttonTop,colors.cancelFill,true);
  renderButton(ctx,prefix,200,buttonTop,colors.primaryFill);
  drawCopy(ctx,prepared,colors,'cancel',103,buttonTop+15.6,true);
  drawCopy(ctx,prepared,colors,'primary',287,buttonTop+15.6,true);
  tint(ctx,slotless?'slotless/':'IconChevronDownDouble',185,725,20,20,colors.arrow,191,true);
}

// The portfolio scrolls the feed behind fixed navigation. Share the Studio
// renderer, loading just the slotted phone assets and the workbench text widths.
export async function createSlottedPhoneLayers({assetRoot,backgroundURL,backgroundStyle,iconURL,copy,colors}) {
  const names = ['Signal','Connection','Battery','IconFrame24Pt','IconFrame24Pt1',
    'IconFrame32Pt','IconFrame32Pt1','IconFrame32Pt2','IconFrame32Pt3',
    'CreateIcon','Frame','Frame1','IconChevronDownDouble'];
  const [background,icon] = await Promise.all([
    loadImage(backgroundURL), loadImage(iconURL),
    ...names.map(async name => {
      assets[name] = await loadImage(`${assetRoot}/img${name}.svg`);
    }),
    ...['620 28px StudioSans','700 17px StudioSans','400 13px StudioSans','600 16px StudioSans',
      '500 17px StudioText','700 17px StudioText'].map(face=>document.fonts.load(face)),
  ]);
  const prepared = layoutCopy(document.createElement('canvas').getContext('2d'),copy,{
    ...boxes, benefit:{...boxes.benefit,width:230}, subtitle:{...boxes.subtitle,width:230},
    cancel:{...boxes.cancel,width:154}, primary:{...boxes.primary,width:154},
  });
  return {
    navigation:makeLayer(ctx=>chrome(ctx,'','dark')),
    feed:makeLayer(ctx=>{
      ctx.fillStyle = '#000';
      ctx.fillRect(0,0,WIDTH,HEIGHT);
      if (backgroundStyle) paintBackground(ctx,backgroundStyle,WIDTH,HEIGHT);
      fit(ctx,background,-155,0,700,1516,'cover');
      drawPhoneContent(ctx,{layout:'slotted',colors,icon,prepared});
    }),
  };
}

function drawTabletBackdrop(ctx,theme,prefix,showBase=true) {
  const {x,width,height} = tabletBackdrop;
  const light = theme==='light';
  const slotless = prefix==='tablet-slotless/';
  if (showBase) fillSampleBase(ctx,theme,slotless,x,width,height);
  area(ctx,x,0,width,height,()=>{
    ctx.translate(x,0);
    if (light) ctx.globalAlpha = .18;
    if (slotless) {
      ctx.save();
      ctx.translate(155,0);
      drawSlotlessPattern(ctx,prefix);
      ctx.restore();
    }
    transformed(ctx,409.316,222.124,202.567,220.245,36.59,(x,y,w,h)=>{
      image(ctx,prefix+'Ellipse54',x-w*.7705,y-h*.7087,w*2.541,h*2.4174);
    });
    transformed(ctx,350.115,.398,601.792,179.319,-.14,(x,y,w,h)=>{
      image(ctx,prefix+'Ellipse55',x-w*.2969,y-h*.9964,w*1.5938,h*2.9928);
    });
    if (slotless) {
      rotatedAsset(ctx,prefix+'Vector',235.055,195.94,48.4506,48.4713,-92.15);
      rotatedAsset(ctx,prefix+'Vector1',471.52,479.51,43.8736,43.8925,79.65);
      rotatedAsset(ctx,prefix+'Vector2',250.75,734.80,35.4998,35.515,95.02);
    } else {
      image(ctx,prefix+'Group2147234651',138.63,74.49,453.832,428.542);
      rotatedAsset(ctx,prefix+'Vector',249.533,191.5365,46.547,46.567,-176.83);
    }
  });
}

function drawTabletSlotlessArt(ctx) {
  const {x,y,width,height} = tabletSlotlessHero;
  const prefix = 'tablet-slotless/';
  area(ctx,x,y,width,height,()=>{
    ctx.translate(x,y);
    const photo = prefix+'ShV4EyHEpaK6A2';
    const bottomWidth = width*1.014;
    const topWidth = width*1.0089;
    masked(ctx,photo,prefix+'ShV4EyHEpaK6A1',width*.0375,15.52,bottomWidth,bottomWidth,-4.43,179.344,257.289,218);
    rotatedAsset(ctx,prefix+'Vector3',141.719,284.593,34.256,49.575,-15.5);
    rotatedAsset(ctx,prefix+'Vector4',184.732,258.538,29.148,42.95,-13.86);
    masked(ctx,photo,prefix+'ShV4EyHEpaK6A3',-width*.0331,-62.49,topWidth,topWidth,157.023,81.977,312.141,283.766);
    ctx.globalCompositeOperation = 'lighten';
    rotatedAsset(ctx,prefix+'Star24',207.384,229.304,14.6,14.6,-25.03);
    ctx.globalCompositeOperation = 'source-over';
    image(ctx,prefix+'Group2147234663',382.43,115.7,33.039,33.039);
  });
}

function drawTabletArt(ctx) {
  const {x,y,width,height} = tabletHero;
  area(ctx,x,y,width,height,()=>{
    ctx.translate(x-.285,y-.121);
    area(ctx,0,0,width-.428,height-.402,()=>{
      image(ctx,'tablet/Subtract',-32.3,-51.4,534.683,467.363);
      ctx.globalCompositeOperation = 'lighten';
      rotatedAsset(ctx,'tablet/Star24',411.281,358.031,14.09,14.09,-32.6);
      ctx.globalCompositeOperation = 'source-over';
      transformed(ctx,412.9735,196.1435,29.93,29.93,174.23,(...coords)=>image(ctx,'tablet/Star78',...coords),true);
      rotatedAsset(ctx,'tablet/Vector1',182.8865,157.339,40.983,55.487,9.66);
      rotatedAsset(ctx,'tablet/Vector2',245.382,146.666,36.428,51.53,11.31);
      transformed(ctx,411.329,49.3945,198.031,127.679,25.29,(x,y,w,h)=>{
        area(ctx,x,y,w,h,()=>image(ctx,'tablet/Image202608131244531',x-w*1.108,y+h*.1598,w*2.0487,h*2.6782));
      });
    });
  });
}

function drawTabletChrome(ctx,theme,prefix) {
  const ink = theme==='light'?'#000000':'#ffffff';
  const icon = (name,...rect) => tint(ctx,prefix+name,...rect,[ink,100]);
  font(ctx,510,12,'system-ui, sans-serif');
  ctx.fillStyle = ink;
  ctx.fillText('9:41',17,baseline(ctx,2,14));
  ctx.fillText('Mon Jun 10',25+ctx.measureText('9:41').width,baseline(ctx,2,14));
  const batteryX = tablet.width-17-26.5;
  const percentX = batteryX-4-ctx.measureText('100%').width;
  ctx.fillText('100%',percentX,baseline(ctx,4,14));
  icon('BatteryIcon',batteryX,5,26.5,12);
  icon('CombinedShape1',percentX-18.053,6,14.053,10);
  icon('CombinedShape',percentX-38.553,6,16.5,10);
  icon('IconLive',24,34,40,40);
  icon('IconMagnifyingGlass',tablet.width-64,34,40,40);

  font(ctx,500,20);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '.3px';
  const items = ['STEM','Following','For You'];
  const widths = items.map(label=>ctx.measureText(label).width);
  const center = tablet.width/2;
  let x = center-(widths.reduce((sum,width)=>sum+width,0)+2*(32+.536)+2.5+6.785)/2;
  for (const [index,label] of items.entries()) {
    ctx.fillStyle = index===2?ink:ink+'80';
    ctx.fillText(label,x,baseline(ctx,41.5,25));
    x += widths[index];
    if (index===1) {
      image(ctx,prefix+'AlertBadge',x+2.5,41.5,6.785,6.785);
      x += 9.285;
    }
    if (index<2) {
      ctx.fillStyle = ink+'33';
      ctx.fillRect(x+16,50.519,.536,6.962);
      x += 32.536;
    }
  }

  ctx.fillStyle = '#000000';
  ctx.fillRect(0,960,tablet.width,64);
  ctx.fillStyle = '#ffffff30';
  ctx.fillRect(0,960,tablet.width,.5);
  font(ctx,500,14);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '.0931px';
  const tabs = [
    ['Home','IconFrame'],['Friends','IconFrame1'],['','CreateIcon'],
    ['Inbox','IconFrame2'],['Profile','IconFrame3'],
  ];
  const cell = (tablet.width-8)/5;
  for (const [index,[label,name]] of tabs.entries()) {
    const center = cell/2+(cell+2)*index;
    if (!label) {
      image(ctx,prefix+name,center-21.5,970,43,28);
      continue;
    }
    const x = center-(36+ctx.measureText(label).width)/2;
    image(ctx,prefix+name,x,968,32,32);
    ctx.fillStyle = index===0?'#f6f6f6':'#ffffff99';
    ctx.fillText(label,x+36,baseline(ctx,975,18.2));
  }
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}

function drawConfiguredBackground(ctx,design,screen) {
  ctx.fillStyle = design.theme==='light'?'#ffffff':'#000000';
  ctx.fillRect(0,0,screen.width,screen.height);
  paintBackground(ctx,design.backgroundStyle || {base:design.colors.background},screen.width,screen.height);
}

function renderTablet(ctx,design,visual) {
  const {background,icon,colors,prepared,theme,layout} = design;
  const slotless = layout==='slotless';
  const prefix = slotless?'tablet-slotless/':'tablet/';
  drawConfiguredBackground(ctx,design,tablet);
  if (background) {
    const {x,width,height} = tabletBackdrop;
    fit(ctx,background,x,0,width,height,'cover');
  } else if (design.showSampleBackground ?? !background) {
    const {x,width,height} = tabletBackdrop;
    if (!design.useCustomBackground) fillSampleBase(ctx,theme,slotless,x,width,height);
    const layer = prefix+theme+'background';
    if (designLayers[layer]) drawLayer(ctx,layer,tablet);
    else drawTabletBackdrop(ctx,theme,prefix,false);
  }

  if (visual) {
    const {x,y,width,height} = slotless?tabletSlotlessHero:tabletHero;
    fit(ctx,visual,x,y,width,height,'contain');
  } else drawLayer(ctx,slotless?'tabletSlotlessArt':'tabletArt',tablet);
  drawLayer(ctx,prefix+theme+'chrome',tablet);

  const x = (tablet.width-436)/2;
  const buttonY = slotless?836.67:836.608;
  if (slotless) {
    drawCopy(ctx,prepared,colors,'title',x+9.743,700.145);
    drawCopy(ctx,prepared,colors,'plainSubtitle',x+9.743,796.603);
  } else {
    const cardY = 698.701;
    drawCopy(ctx,prepared,colors,'title',x+9.753,597.284);
    round(ctx,x,cardY,436.429,121.907,21.943,rgba(colors.cardFill));
    ctx.beginPath();
    ctx.roundRect(x+.305,cardY+.305,435.819,121.297,21.638);
    ctx.lineWidth = .61;
    ctx.strokeStyle = rgba(colors.cardStroke);
    ctx.stroke();

    const iconX = x+436.429*.0447;
    const iconY = cardY+121.907*.1;
    if (icon) fit(ctx,icon,iconX,iconY,97.526,97.526,'contain');
    else {
      ctx.save();
      ctx.shadowColor = '#00000026';
      ctx.shadowOffsetY = .571;
      ctx.shadowBlur = 3.425;
      fit(ctx,assets['tablet/Rectangle2131354703'],iconX+9.503,iconY+8.113,79,82,'contain');
      ctx.restore();
    }
    const subtitleHeight = prepared.subtitle.lines[0].length ? 36.57+prepared.subtitle.box.line*prepared.subtitle.lines.length : 0;
    const cardTextY = cardY+121.907/2-Math.max(24.381,subtitleHeight)/2;
    const cardTextX = iconX+97.526+19.505;
    drawCopy(ctx,prepared,colors,'benefit',cardTextX+.25,cardTextY);
    drawCopy(ctx,prepared,colors,'subtitle',cardTextX,cardTextY+36.57);
  }

  const buttonWidth = slotless?211.911:212.119;
  const buttonHeight = slotless?63.33:63.392;
  const primaryX = x+buttonWidth+(slotless?12.179:12.191);
  tint(ctx,prefix+'Frame',x,buttonY,buttonWidth,buttonHeight,colors.cancelFill,33);
  tint(ctx,prefix+(slotless?'1':'Frame1'),primaryX,buttonY,buttonWidth,buttonHeight,colors.primaryFill);
  drawCopy(ctx,prepared,colors,'cancel',x+buttonWidth/2,buttonY+19.018,true);
  drawCopy(ctx,prepared,colors,'primary',primaryX+buttonWidth/2,buttonY+19.018,true);
  tint(ctx,prefix,tablet.width/2-10,924,20,20,colors.arrow,191,true);
}
