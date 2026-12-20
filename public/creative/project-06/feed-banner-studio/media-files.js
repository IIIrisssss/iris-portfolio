const formats = {
  avif:'image/avif', bmp:'image/bmp', gif:'image/gif', heic:'image/heic', heif:'image/heif',
  jpg:'image/jpeg', jpeg:'image/jpeg', png:'image/png', svg:'image/svg+xml', webp:'image/webp', ico:'image/x-icon',
  mp4:'video/mp4', mov:'video/quicktime', m4v:'video/mp4', webm:'video/webm', ogv:'video/ogg',
  mkv:'video/x-matroska', avi:'video/x-msvideo',
};

function mimeForName(name) {
  const extension = name.match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase();
  return extension && Object.hasOwn(formats,extension) ? formats[extension] : '';
}

export function mediaType(file) {
  const mime = /^(image|video)\//.test(file.type) ? file.type : mimeForName(file.name);
  return mime ? mime.split('/')[0] : null;
}

export function isZip(file) {
  return /\.zip$/i.test(file.name) || ['application/zip','application/x-zip-compressed'].includes(file.type);
}

export async function extractMedia(archive, progress = () => {}) {
  const module = await import('./vendor/zip.min.js');
  const {ZipReader,BlobReader,BlobWriter} = module.default || globalThis.zip;
  const reader = new ZipReader(new BlobReader(archive),{useWebWorkers:false});
  const files = [];
  const errors = [];
  let skipped = 0;
  try {
    const entries = (await reader.getEntries()).filter(entry=>!entry.directory);
    entries.sort((a,b)=>a.filename.localeCompare(b.filename,undefined,{numeric:true}));
    progress(0,entries.length);
    for (const [index,entry] of entries.entries()) {
      try {
        const parts = entry.filename.split(/[\\/]/).filter(Boolean);
        if (entry.directory || parts.some(part=>part.startsWith('.') || part==='__MACOSX')) continue;
        const name = parts.at(-1);
        const type = name && mimeForName(name);
        if (!type) {
          skipped++;
          continue;
        }
        const path = archive.name+'/'+parts.join('/');
        try {
          if (entry.encrypted) throw new Error('ZIP 内文件已加密');
          const blob = await entry.getData(new BlobWriter(type),{checkCrc32:true});
          const file = new File([blob],name,{type,lastModified:entry.lastModDate?.getTime()});
          files.push({file,path});
        } catch(error) {
          errors.push({path,message:error.message});
        }
      } finally {
        progress(index+1,entries.length);
      }
    }
  } finally {
    await reader.close();
  }
  return {files,errors,skipped};
}
