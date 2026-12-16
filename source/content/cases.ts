import {Lesson,Source,q,field,shuffle} from '../src/model'
import details from './details.json'
import {courseData} from './dossiers'
import {sourcesFor} from './refs'
import {courses} from './map'
export function cases(){
 const all:Lesson[]=[]
 for(const segment of courseData.trim().split(/^@/m).filter(Boolean)){
 const [header,...lines]=segment.trim().split('\n')
 const [course,brief]=header.split('|')
 const group=courses.find(c=>c.id===course)!
 const ref=sourcesFor(course,'')[0]
 if(!ref||!brief||lines.length<3)throw Error('course: '+header)
 const rows=lines.map(line=>{
 const [term,title,rule,obs,action,good,trap,another]=line.split('|')
 if(!another||line.split('|').length!==8)throw Error('fields: '+line)
 return {term,title,rule,obs,action,good,trap,another}
 })
 for(const r of rows){
 const {term,title,rule,obs,action,good,trap,another}=r
 const id=course+'-'+term.toLowerCase().replace(/[^a-z0-9]+/g,'-')
 const example=(o:typeof r)=>(details as Record<string,string[]>)[course+'-'+o.term.toLowerCase().replace(/[^a-z0-9]+/g,'-')]
 if(!example(r))throw Error('Нет примера '+id)
 function others(v:number){return shuffle(rows.filter(x=>x!==r),id+v)}
 const l:Lesson={
 id,course,title,prior:group.req.map(k=>courses.find(c=>c.id===k)!.name).join(', ')||'С нуля',minutes:12,
 term:term+' · '+title,definition:rule,scene:brief,sample:obs,goal:action+'.',theory:example(r)[1],steps:[example(r)[0],example(r)[1]],result:good,change:another+'.\n'+action+'.',mistake:trap,summary:rule+' '+good,refs:sourcesFor(course,term),draft:false,
 task(v){
 const [a,b]=others(v)
 const kind=(v+rows.indexOf(r))%3
 const list=shuffle([r,a,b],id+'~'+v)
 const letter=(o:typeof r)=>'ABC'[list.indexOf(o)]
 const target=v%2?a:b
 const observations=(o:typeof r)=>o===r?o.another:(list.indexOf(o)+v)%2?example(o)[0]:o.obs
 const scene=list.map(o=>letter(o)+'   '+observations(o)).join('\n\n')
 const evidence=shuffle([r,a,b],id+'evidence'+v)
 const num=(o:typeof r)=>1+evidence.indexOf(o)
 const evidenceRows=evidence.map(o=>num(o)+'   '+o.good).join('\n\n')
 const why=(o:typeof r)=>o.rule+' '+o.trap
 const hints=[rule,'Сравни с примером «'+obs+'». '+trap,'Сначала отдели «'+target.title+'». '+target.rule]
 const report='Наблюдение — '+another+'.\nДействие — '+action+'.\nКритерий проверки — '+good+'\nОграничение — '+trap
 const criteria=['Выписан проверяемый факт из задания','Действие связано с причиной','Указано, как отличить успех от совпадения']
 const solution=list.map(o=>letter(o)+' · '+o.title+'\n'+o.action+'. '+o.good).join('\n\n')
 if(kind===1)return {prompt:'В отчёте перепутаны результаты трёх проверок. Сопоставь наблюдения A, B, C с результатами 1, 2, 3. Каждый номер используй один раз. Для выбранной темы укажи, где можно ошибиться.',data:scene+'\n\nРЕЗУЛЬТАТЫ\n\n'+evidenceRows,
 fields:[...list.map(o=>field('Какой результат соответствует записи '+letter(o)+'?',num(o),o.action+'. '+o.rule)),q('Какое ограничение особенно важно в ситуации '+letter(r)+'?',trap,a.trap,b.trap,example(r)[1])],
 hints,solution:list.map(o=>letter(o)+' → '+num(o)+' · '+o.action+'. '+o.good).join('\n\n'),report,criteria}
 if(kind===2)return {prompt:'Проверь решение коллеги. Для каждого пункта он предложил действие. Одно предложение взято из другого случая. Найди его и составь исправление.',data:list.map(o=>letter(o)+'   '+observations(o)+'\nПредложение · '+(o===r?rows.find(w=>!list.includes(w))?.action||target.action:o.action)).join('\n\n'),
 fields:[field('Буква пункта с ошибкой',letter(r),rule),q('Какое действие нужно подставить?',action,b.action,a.action,why(r)),q('По чему можно принять исправление?',good,a.good,b.good,rule),q('Какое наблюдение потребует ещё одной проверки по той же теме?',obs,a.obs,b.obs,example(r)[1])],
 hints,solution,report,criteria}
 return {prompt:'Разбери три наблюдения. Найди случай по теме «'+title+'». Сначала выбери действие, затем укажи, как проверишь результат и чем отличается соседний случай.',data:scene,
 fields:[field('Буква строки · '+title,letter(r),rule),q('Как поступить с выбранной записью?',action,a.action,b.action,trap),q('Как проверить результат?',good,a.good,b.good,rule),field('В какой строке требуется другое действие «'+target.action+'»?',letter(target),target.rule)],
 hints,solution,report,criteria}
 },
 quiz(v){
 const [a,b]=others(v+71)
 return [q('Какое понятие объясняет пример «'+example(r)[0]+'»?',term,a.term,b.term,example(r)[1],1),
 q('Что сделать в ситуации «'+obs+'»?',action,b.action,a.action,trap),
 q('Что подтвердит результат действия «'+action+'»?',good,a.good,b.good,rule,2),
 q('Какая запись требует проверки «'+action+'»?',another,a.another,b.another,rule,2),
 q('Как истолковать данные для «'+term+'» с учётом ограничений?',trap,b.trap,a.trap,example(r)[1],3)]
 }}
 all.push(l)
 }
 }
 return all
}
