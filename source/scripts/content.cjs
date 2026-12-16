const fs=require("fs")
fs.writeFileSync("content/dossiers.ts","export const courseData="+JSON.stringify(fs.readFileSync("content/chapters.txt","utf8").replace(/\r\n/g,"\n"))+"\n")
const rows=fs.readFileSync("content/projects.txt","utf8").replace(/\r\n/g,"\n").trim().split('\n').map(s=>s.split('|'))
if(new Set(rows.map(x=>x[0])).size!==rows.length||rows.some(x=>x.length!==18))throw Error('projects')
fs.writeFileSync("content/projects.json",JSON.stringify(Object.fromEntries(rows.map(([course,...parts])=>[course,parts])),null,2))
const crypto=require('node:crypto')
const strings=['abc','hello','world','Київ','звіт','a','','b']
const hashes={}
function prepareHash(xs){
 const s=xs.join('\n')
 hashes[s]=crypto.createHash('sha256').update(s,'utf8').digest('hex').slice(0,8)
}
prepareHash([])
const groups=[['abc'],['hello','world'],['Київ','звіт'],['a','','b']]
for(let i=0;i<36;i++){
 const a=groups[i%4],b=groups[(i+1)%4],p=[...a.slice(i%a.length),...b.slice(0,i%3),...a.slice(0,i%a.length)]
 for(let x of [a,p,p.slice(1),p.slice(0,1),[...p].reverse(),a.concat(a),a.concat(a).slice(1),a.slice(1),a.slice(0,1)])prepareHash(x)
}
fs.writeFileSync('content/hashInputs.json',JSON.stringify(hashes,null,2))
