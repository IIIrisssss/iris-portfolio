const white = '#ffffff';
const black = '#000000';

export const presets = [
  ['#fe2c55','玫红'], ['#ff5e1c','橙色'], ['#ffd63c','亮黄'], ['#afea00','青柠'],
  ['#22c7d4','青蓝'], ['#2479e8','亮蓝'], ['#6b4cf6','紫色'],
];
export const editableColors = new Set(['accent','primary']);
export const modes = {dark:'深色',light:'浅色'};
export const layouts = {slotted:'有插槽',slotless:'无插槽'};

export function channels(hex) {
  const rgb = Number.parseInt(hex.slice(1),16);
  return [rgb>>16,rgb>>8&255,rgb&255];
}

export function cssRgba([hex,opacity]) {
  return `rgba(${channels(hex).join(', ')}, ${Number((opacity/100).toFixed(4))})`;
}

function hue(r,g,b) {
  const max = Math.max(r,g,b);
  const chroma = max-Math.min(r,g,b);
  if (!chroma) return 0;
  const turn = max===r ? (g-b)/chroma : max===g ? 2+(b-r)/chroma : 4+(r-g)/chroma;
  return (turn*60+360)%360;
}
const presetHues = presets.map(([color])=>hue(...channels(color)));

export function matchPreset(pixels) {
  const scores = presets.map(()=>0);
  for (let i=0;i<pixels.length;i+=4) {
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2],alpha=pixels[i+3];
    const chroma = Math.max(r,g,b)-Math.min(r,g,b);
    if (alpha < 40 || chroma < 24) continue;
    const sourceHue = hue(r,g,b);
    let closest = 0;
    let nearest = Infinity;
    for (const [index,targetHue] of presetHues.entries()) {
      const delta = Math.abs(sourceHue-targetHue);
      const distance = Math.min(delta,360-delta);
      if (distance < nearest) {
        nearest = distance;
        closest = index;
      }
    }
    scores[closest] += chroma*chroma*alpha/255;
  }
  const max = Math.max(...scores);
  return max ? presets[scores.indexOf(max)][0] : null;
}

export function imagePreset(image) {
  const scale = 48/Math.max(image.naturalWidth,image.naturalHeight);
  const canvas = Object.assign(document.createElement('canvas'),{
    width:Math.max(1,Math.round(image.naturalWidth*scale)),
    height:Math.max(1,Math.round(image.naturalHeight*scale)),
  });
  const ctx = canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  return matchPreset(ctx.getImageData(0,0,canvas.width,canvas.height).data);
}

const whiteButtonPresets = new Set(['#fe2c55','#ff5e1c','#22c7d4','#2479e8','#6b4cf6']);
function buttonInk(hex) {
  if (whiteButtonPresets.has(hex)) return white;
  if (hex==='#ffd63c' || hex==='#afea00') return black;
  const [r,g,b] = channels(hex).map(value=>{
    const s=value/255;
    return s<=.04045 ? s/12.92 : ((s+.055)/1.055)**2.4;
  });
  return .2126*r+.7152*g+.0722*b>.179 ? black : white;
}

export function defaultPalette(theme, layout, suggested, edits={}) {
  const light = theme==='light';
  const slotless = layout==='slotless';
  const ink = light ? black : white;
  const accent = edits.accent || [suggested||(light?'#ff5e1c':slotless?'#afea00':'#fe2c55'),100];
  return {
    title:[ink,100],
    accent,
    highlight:accent,
    plainSubtitle:[ink,light?65:60],
    benefit:[ink,100],
    subtitle:[ink,light?48:60],
    cardFill:[white,light?60:7.8],
    cardStroke:[white,9],
    cancelFill:[white,light?75:13],
    cancel:[ink,light?70:80],
    primaryFill:accent,
    primary:edits.primary || [buttonInk(accent[0]),100],
    arrow:[ink,light?50:75],
    background:edits.background || [light?'#eeede5':slotless?'#0b130c':'#100714',100],
  };
}
