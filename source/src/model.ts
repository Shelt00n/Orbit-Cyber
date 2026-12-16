export type Source=[string,string,string?]
export type Question={ask:string,answer:string,choices?:string[],why:string,section?:number,kind?:string}
export function q(ask:string,answer:string,b:string,c:string,why:string,section=1):Question{return {ask,answer,choices:[answer,b,c],why,section}}
export function field(ask:string,answer:string|number,why:string,kind=''):Question{return {ask,answer:String(answer),why,kind}}
export interface Task{
 prompt:string; data:string; fields:Question[]; hints:string[]; solution:string;
 code?:string; inputs?:string[][]; expected?:any[]; reference?:string; fs?:Record<string,string>; target?:string; report?:string; criteria?:string[]
}
export interface Lesson{
 id:string;course:string;title:string;goal:string;minutes:number;prior:string;
 term:string;definition:string;scene:string;sample:string;theory:string;
 trace?:string[];steps:string[];result:string;change:string;mistake:string;summary:string;refs:Source[];
 quiz:(v:number)=>Question[];task:(v:number)=>Task;draft?:boolean
}
export function time(n:number){return '10:'+String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
export function dns(t:number,origin=0,ttl=300,cut=120){
 const left=Math.max(0,origin+ttl-t),fresh=left===0
 return {left,ttl:fresh?ttl:left,ip:'192.0.2.'+((fresh?t:origin)>=cut?20:10),fresh}
}
export function equal(a:any,b:any):boolean{
 if(a===b)return true
 if(!a||!b||typeof a!=="object"||typeof b!=="object"||Array.isArray(a)!==Array.isArray(b))return false
 return Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]))
}
export function grade(qs:Question[],answers:string[]){return qs.map((q,i)=>String(answers[i]??'').trim().toLowerCase()===q.answer.toLowerCase())}
export function passed(r:boolean[]){return r.length>0&&r.filter(Boolean).length*10>=7*r.length}
export function shuffle<T>(a:T[],seed:string){
 let n=1;for(const c of seed)n=(n*31+c.charCodeAt(0))>>>0
 const b=[...a];for(let i=b.length-1;i>0;i--){n=(Math.imul(n,1664525)+1013904223)>>>0;const j=n%(i+1);[b[j],b[i]]=[b[i],b[j]]}return b
}
export function terminal(fs:Record<string,string>,cwd:string,input:string){
 const path=(p:string)=>'/'+(p.startsWith('/')?p:cwd+'/'+p).split('/').reduce((a:string[],v)=>{if(v==='..')a.pop();else if(v&&v!=='.')a.push(v);return a},[]).join('/')
 const entries=(d:string)=>[...new Set(Object.keys(fs).filter(k=>k.startsWith(d==='/'?d:d+'/')).map(k=>k.slice(d==='/'?1:d.length+1).split('/')[0]))]
 let out='',error=false
 try{
 for(const [i,cmd] of input.trim().split('|').entries()){
 const [name,...args]=(cmd.match(/"[^"]*"|'[^']*'|[^\s]+/g)||[]).map(a=>a.replace(/^["']|["']$/g,''))
 const file=(p:string)=>{if(!p||!Object.hasOwn(fs,path(p)))throw Error('Файл не найден. Проверь путь через ls.');return fs[path(p)]}
 const lines=(s:string)=>s?s.split('\n'):[]
 if(name==='help')out='pwd, cd, ls, cat, journalctl [-u служба], grep [-iv] текст [файл], head/tail [-n N], sort, uniq [-c], wc -l, echo. Команды можно связать через |. Стрелки ↑ ↓ листают историю.'
 else if(name==='pwd')out=cwd
 else if(name==='cd'){const d=path(args[0]||'/');if(!entries(d).length)throw Error('Нет такой папки');cwd=d;out=''}
 else if(name==='ls')out=entries(path(args[0]||'.')).join('  ')||'Папка пуста или не найдена'
 else if(name==='cat')out=file(args[0])
 else if(name==='echo')out=args.join(' ')
 else if(name==='journalctl'){const unit=args[0]==='-u'?args[1]?.replace(/\.service$/,''):'';out=lines(file('/var/log/journal.txt')).filter(x=>!unit||x.split(' ')[2]===unit).join('\n')}
 else if(name==='grep'){const flags=args[0]?.startsWith('-')?args.shift()!:'';const key=args.shift();if(!key)throw Error('После grep нужно указать текст');const norm=(x:string)=>flags.includes('i')?x.toLowerCase():x;out=lines(args.length?file(args[0]):out).filter(l=>norm(l).includes(norm(key))!==flags.includes('v')).join('\n')}
 else if(['head','tail','wc','sort','uniq'].includes(name)){
 const fname=args.find((a,j)=>!a.startsWith('-')&&args[j-1]!=='-n')
 const items=lines(fname?file(fname):out),n=args[0]==='-n'?Math.max(0,parseInt(args[1])):10
 if(name==='wc')out=String(items.length)
 else if(name==='sort')out=items.sort().join('\n')
 else if(name==='uniq'){const arr:[string,number][]=[];for(const l of items)if(arr.at(-1)?.[0]===l)arr.at(-1)![1]++;else arr.push([l,1]);out=arr.map(([l,n])=>args[0]==='-c'?n+' '+l:l).join('\n')}
 else out=(name==='head'?items.slice(0,n):n?items.slice(-n):[]).join('\n')
 }else throw Error('Неизвестная команда. Введи help.')
 }
 }catch(e){out=(e as Error).message;error=true}
 return {out,cwd,error}
}
