const buffers = new WeakMap();
const automaticModes = new WeakMap();

export function isPackedVideo(width, height, mode = 'auto') {
  if (mode === 'normal' || width < 2 || height < 1 || width % 2) return false;
  return mode === 'packed' || Math.abs(width / height - 780 / 330) < .012;
}

export function usesPackedVideo(video, mode='auto') {
  const {videoWidth:width,videoHeight:height} = video;
  if (!isPackedVideo(width,height,mode)) return false;
  if (mode==='packed') return true;
  if (!automaticModes.has(video)) {
    const canvas = Object.assign(document.createElement('canvas'),{width:24,height:20});
    const ctx = canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(video,0,0,width/2,height,0,0,canvas.width,canvas.height);
    const {data} = ctx.getImageData(0,0,canvas.width,canvas.height);
    let grayscale = 0;
    for (let i=0; i<data.length; i+=4) {
      const r=data[i], g=data[i+1], b=data[i+2];
      if (Math.max(r,g,b)-Math.min(r,g,b) <= 12) grayscale++;
    }
    automaticModes.set(video,grayscale >= canvas.width*canvas.height*.94);
  }
  return automaticModes.get(video);
}

export function videoVisual(video, mode) {
  if (!video || video.readyState < 2 || !usesPackedVideo(video,mode)) return video;
  let buffer = buffers.get(video);
  if (!buffer) {
    const sourceWidth = video.videoWidth / 2;
    const scale = Math.min(1,1170 / sourceWidth,990 / video.videoHeight);
    const width = Math.max(1,Math.round(sourceWidth * scale));
    const height = Math.max(1,Math.round(video.videoHeight * scale));
    const packed = Object.assign(document.createElement('canvas'),{width:width*2,height});
    const visual = Object.assign(document.createElement('canvas'),{width,height});
    const source = packed.getContext('2d',{alpha:false,willReadFrequently:true});
    source.imageSmoothingQuality = 'medium';
    const target = visual.getContext('2d');
    buffer = {sourceWidth,width,height,source,target,visual,pixels:target.createImageData(width,height),time:-1};
    buffers.set(video,buffer);
  }
  if (buffer.time === video.currentTime && !video.seeking) return buffer.visual;
  const {sourceWidth,width,height,source,target,visual,pixels} = buffer;
  const sourceHeight = video.videoHeight;
  source.drawImage(video,0,0,sourceWidth,sourceHeight,0,0,width,height);
  source.drawImage(video,sourceWidth,0,sourceWidth,sourceHeight,width,0,width,height);
  const packed = source.getImageData(0,0,width*2,height).data;
  for (let y=0; y<height; y++) {
    for (let x=0; x<width; x++) {
      const i=(y*width*2+x)*4, j=i+width*4, out=(y*width+x)*4;
      pixels.data[out] = packed[j];
      pixels.data[out+1] = packed[j+1];
      pixels.data[out+2] = packed[j+2];
      pixels.data[out+3] = (54*packed[i] + 183*packed[i+1] + 19*packed[i+2] + 128) >> 8;
    }
  }
  target.putImageData(pixels,0,0);
  if (!video.seeking) buffer.time = video.currentTime;
  return visual;
}
