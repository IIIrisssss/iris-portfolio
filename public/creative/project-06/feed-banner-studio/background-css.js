import {cssRgba} from './palette.js';

export function gradientValue({angle,stops},formatPosition = position=>position+'%') {
  const parts = [...stops].sort((a,b)=>a.position-b.position)
    .map(({color,position})=>`${cssRgba(color)} ${formatPosition(position)}`);
  return `linear-gradient(${angle}deg, ${parts.join(', ')})`;
}

export function backgroundValue(background) {
  if (!background.stops) return cssRgba(background.base);
  const gradient = gradientValue(background);
  return background.base[1] ? `${gradient}, ${cssRgba(background.base)}` : gradient;
}

export function paintBackground(ctx,background,width,height) {
  ctx.fillStyle = cssRgba(background.base);
  ctx.fillRect(0,0,width,height);
  if (!background.stops) return;
  const radians = background.angle*Math.PI/180;
  const x = Math.sin(radians);
  const y = -Math.cos(radians);
  const extent = (Math.abs(x)*width+Math.abs(y)*height)/2;
  const gradient = ctx.createLinearGradient(width/2-x*extent,height/2-y*extent,width/2+x*extent,height/2+y*extent);
  for (const {color,position} of [...background.stops].sort((a,b)=>a.position-b.position)) {
    gradient.addColorStop(position/100,cssRgba(color));
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,width,height);
}

function splitLayers(value) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i=0;i<value.length;i++) {
    const character = value[i];
    if (character==='(') depth++;
    if (character===')') depth--;
    if (depth<0) throw new Error('CSS 括号不匹配。');
    if (!depth && character===',') {
      parts.push(value.slice(start,i).trim());
      start = i+1;
    }
  }
  if (depth) throw new Error('CSS 括号不匹配。');
  return [...parts,value.slice(start).trim()];
}

const invalidColor = '请输入有效的 HEX、RGB 或 RGBA 色值。';
function parseColor(input) {
  const value = input.trim();
  if (/^transparent$/i.test(value)) return ['#000000',0];
  const hex = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.exec(value);
  if (hex) {
    const digits = hex[1].toLowerCase();
    const full = digits.length<5 ? [...digits].map(d=>d+d).join('') : digits;
    return ['#'+full.slice(0,6),full.length===8?+(parseInt(full.slice(6),16)/2.55).toFixed(2):100];
  }
  const rgb = /^rgba?\(([^()]*)\)$/i.exec(value);
  if (!rgb) throw new Error(invalidColor);
  const values = rgb[1].trim().split(/\s*[,/]\s*|\s+/);
  if (![3,4].includes(values.length) || values.some(part=>!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)%?$/.test(part))) throw new Error(invalidColor);
  const clamp = (n,max)=>Math.min(max,Math.max(0,n));
  const bytes = values.slice(0,3).map(part=>Math.round(clamp(parseFloat(part)*(part.endsWith('%')?2.55:1),255)));
  const alpha = values.length===4 ? clamp(parseFloat(values[3])*(values[3].endsWith('%')?1:100),100) : 100;
  return ['#'+bytes.map(byte=>byte.toString(16).padStart(2,'0')).join(''),+alpha.toFixed(2)];
}

function direction(value) {
  const match = /^([-+]?(?:\d+(?:\.\d*)?|\.\d+))(deg|turn|rad|grad)$/i.exec(value);
  if (!match) return {'to top':0,'to right':90,'to bottom':180,'to left':270}[value.toLowerCase()];
  const factor = {deg:1,turn:360,rad:180/Math.PI,grad:.9}[match[2].toLowerCase()];
  const degrees = Number(match[1])*factor;
  return +(((degrees%360)+360)%360).toFixed(3);
}

export function parseBackground(input) {
  let value = input.trim().replace(/;$/,'').trim();
  if (!value) throw new Error('请输入 CSS 背景值。');
  if (value[0]==='"' || value[0]==="'") value = value.slice(1,-1).trim();
  let base = ['#000000',0];
  if (/^\{\s*"/.test(value)) {
    const data = JSON.parse(value);
    const field = data.background_color || data.backgroundImage;
    if (typeof field!=='string') throw new Error('JSON 中需要 background_color 或 backgroundImage 字段。');
    if (data.backgroundImage && data.backgroundColor) base = parseColor(data.backgroundColor);
    value = field;
  } else if (/[{}]|^(background(?:-color|-image)?\s*:)/i.test(value)) {
    const declarations = value.includes('{') ? value.slice(value.indexOf('{')+1,value.lastIndexOf('}')) : value;
    const fields = Object.fromEntries(declarations.split(';').map(line=>line.trim().split(/:\s*(.*)/s)).filter(parts=>parts.length>1).map(([key,contents])=>[key.toLowerCase(),contents.trim()]));
    if (fields['background-color']) base = parseColor(fields['background-color']);
    value = fields.background || fields['background-image'] || fields['background-color'] || '';
    if (value==='none' && fields['background-color']) value = fields['background-color'];
  }
  if (!/^linear-gradient\(/i.test(value)) return {base:parseColor(value.replace(/;$/,'')),angle:144,stops:null};
  const layers = splitLayers(value);
  if (layers.length>2 || !layers[0].endsWith(')')) throw new Error('支持一层线性渐变和一个底色。');
  if (layers[1]) base = parseColor(layers[1]);
  const chunks = splitLayers(layers[0].slice(16,-1));
  const specified = direction(chunks[0]);
  const angle = specified ?? 180;
  if (specified!==undefined) chunks.shift();
  if (chunks.length<2) throw new Error('线性渐变至少需要两个色标。');
  const stops = chunks.map(part=>{
    const match = /^(.*?)\s+([-+]?(?:\d+(?:\.\d*)?|\.\d+))%$/.exec(part);
    const position = match ? Number(match[2]) : null;
    if (position!==null && (position<0 || position>100)) throw new Error('色标位置需在 0% 到 100% 之间。');
    return {color:parseColor(match ? match[1] : part),position};
  });
  stops[0].position ??= 0;
  stops.at(-1).position ??= 100;
  let previous = 0;
  for (let index=1; index<stops.length; index++) {
    const stop = stops[index];
    if (stop.position===null) continue;
    stop.position = Math.max(stop.position,stops[previous].position);
    for (let gap=previous+1;gap<index;gap++) {
      stops[gap].position = +(stops[previous].position+(stop.position-stops[previous].position)*(gap-previous)/(index-previous)).toFixed(3);
    }
    previous = index;
  }
  return {base,angle,stops};
}
