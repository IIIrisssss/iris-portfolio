// Stored ZIP, since the image and video payloads are already compressed.
const table = Array.from({length:256},(_,i)=>{
  let c=i;
  for(let bit=0;bit<8;bit++) c=c&1 ? (c>>>1)^0xedb88320 : c>>>1;
  return c;
});
export async function zip(files: Map<string, Blob>) {
  const body:BlobPart[]=[], directory:BlobPart[]=[];
  let offset=0, size=0;
  for(const [path,file] of files) {
    const name=new TextEncoder().encode(path);
    if(offset+file.size>0xffffffff) throw Error("素材包超过 4 GB，请分批下载。");
    let crc=-1;
    for(const byte of new Uint8Array(await file.arrayBuffer())) crc=(crc>>>8)^table[(crc^byte)&255];
    const header=new DataView(new ArrayBuffer(30));
    header.setUint32(0,0x04034b50,true);
    header.setUint16(4,20,true);
    header.setUint16(6,0x800,true);
    header.setUint16(12,33,true);
    header.setUint32(14,~crc,true);
    header.setUint32(18,file.size,true);
    header.setUint32(22,file.size,true);
    header.setUint16(26,name.length,true);
    body.push(header.buffer,name,file);
    const item=new DataView(new ArrayBuffer(46));
    item.setUint32(0,0x02014b50,true);
    item.setUint16(4,20,true);
    new Uint8Array(item.buffer,6,26).set(new Uint8Array(header.buffer,4));
    item.setUint32(42,offset,true);
    directory.push(item.buffer,name);
    size+=46+name.length;
    offset+=30+name.length+file.size;
  }
  const end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);
  end.setUint16(8,files.size,true); end.setUint16(10,files.size,true);
  end.setUint32(12,size,true);end.setUint32(16,offset,true);
  return new Blob([...body,...directory,end.buffer],{type:"application/zip"});
}
