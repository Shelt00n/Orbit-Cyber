// Builds assets/Orbit.ico for Windows from the PNG images inside assets/Orbit.icns.
const fs=require('fs')
const icns=fs.readFileSync('assets/Orbit.icns'),sizes={icp4:16,icp5:32,ic12:64,ic07:128,ic08:256},images=[]
for(let i=8;i<icns.length;){
 const tag=icns.toString('latin1',i,i+4),len=icns.readUInt32BE(i+4),body=icns.subarray(i+8,i+len)
 if(sizes[tag]&&body.subarray(1,4).toString('latin1')==='PNG')images.push([sizes[tag],body])
 i+=len
}
if(!images.length)throw Error('Orbit.icns has no PNG images')
images.sort((a,b)=>a[0]-b[0])
const head=Buffer.alloc(6+16*images.length)
head.writeUInt16LE(0,0);head.writeUInt16LE(1,2);head.writeUInt16LE(images.length,4)
let offset=head.length
images.forEach(([size,png],k)=>{
 const o=6+16*k
 head.writeUInt8(size>=256?0:size,o);head.writeUInt8(size>=256?0:size,o+1)
 head.writeUInt16LE(1,o+4);head.writeUInt16LE(32,o+6)
 head.writeUInt32LE(png.length,o+8);head.writeUInt32LE(offset,o+12)
 offset+=png.length
})
fs.writeFileSync('assets/Orbit.ico',Buffer.concat([head,...images.map(x=>x[1])]))
