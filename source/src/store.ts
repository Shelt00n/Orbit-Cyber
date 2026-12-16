import {find,course} from '../content'
export function record(){return {pos:0,anchor:0,read:false,mark:false,notes:{} as Record<string,string>,code:'',tries:0,hints:0,variant:0,solved:false,seen:false,answers:[] as string[],quiz:[] as string[],score:0,best:0,history:[] as string[],logs:[] as string[],cwd:'/home/student',out:'',success:false,report:'',checks:[] as string[],events:[] as string[],last:'lesson',stamp:0,due:0,interval:0,review:false}}
export type Progress=ReturnType<typeof record>
export const fresh=()=>({version:2,theme:'dark',size:17,last:'intro',data:{} as Record<string,Progress>,credits:[] as string[],exams:[] as string[],split:39})
export type State=ReturnType<typeof fresh>
export function complete(p:Progress){return p.solved&&p.best>=70}
export function schedule(p:Progress,incorrect:boolean,now=Date.now()){
 if(incorrect){p.interval=0;p.due=now+86400000}
 else if(p.review){p.interval++;p.due=p.interval>3?0:now+[1,3,7,14][p.interval]*86400000;p.review=false}
}
function safeObject(o:any){return !!o&&typeof o==='object'&&!Array.isArray(o)&&!Object.keys(o).some(k=>['constructor','__proto__','prototype'].includes(k))}
export function restore(raw:string){
 const j=JSON.parse(raw)
 function assert(ok:boolean){if(!ok)throw Error('Формат копии не поддерживается или файл повреждён.')}
 assert(safeObject(j)&&[1,2].includes(j.version)&&safeObject(j.data))
 const result=fresh()
 if(j.version===1){j.credits??=[];j.exams??=[];j.size??=17;j.theme??='auto';j.last??='dns';j.split??=39}
 assert(['dark','auto','light'].includes(j.theme)&&Number.isInteger(j.size)&&j.size>=15&&j.size<=24&&Number.isInteger(j.split)&&j.split>=25&&j.split<=65&&!!find(j.last))
 for(const k of ['exams','credits'])assert(Array.isArray(j[k])&&j[k].every((x:any)=>!!course(x)))
 Object.assign(result,{theme:j.theme,size:j.size,split:j.split,last:j.last,credits:j.credits,exams:j.exams})
 for(const [id,o] of Object.entries<any>(j.data)){
 assert(!!find(id)&&safeObject(o))
 const p=record()
 for(const [k,value] of Object.entries(p)){
 const v=Array.isArray(o[k])&&['answers','quiz'].includes(k)?o[k].map((x:any)=>x===null?'':x):o[k]
 if(v===undefined&&j.version===1)continue
 if(Array.isArray(value))assert(Array.isArray(v)&&v.every(x=>typeof x==='string'))
 else if(typeof value==='number')assert(Number.isSafeInteger(v)&&v>=0)
 else if(k==='notes')assert(safeObject(v)&&Object.entries(v).every(([a,t])=>/^\d+$/.test(a)&&typeof t==='string'))
 else assert(typeof value===typeof v)
 Object.assign(p,{[k]:v})
 }
 assert(p.best<=100&&p.score<=100&&p.interval<=4&&p.hints<=3&&p.anchor<=8&&['lesson','task','quiz'].includes(p.last)&&p.variant<1000000)
 result.data[id]=p
 }
 return result
}
