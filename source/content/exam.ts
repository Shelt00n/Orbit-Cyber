import {q,Question,Lesson,shuffle} from '../src/model'
import {units} from './index'
import projects from './projects.json'
export function challenge(course:string,v:number,diag:boolean){
 const xs=shuffle(units(course),course+'-'+v)
 const [name,scene,...items]=(projects as Record<string,string[]>)[course]
 const picks:(Question&{lesson?:string})[]=Array.from({length:3},(_,i)=>{
 const k=i*5
 return q(items[k],items[k+1],items[k+2],items[k+3],items[k+4])
 })
 if(!diag)for(const [i,l] of xs.slice(0,2).entries())picks.push({...l.quiz(v)[(v+i)%5],lesson:l.id})
 const project:Lesson={...xs[0],title:name,task(){const sample=xs.slice(0,Math.min(3,xs.length)),checks=sample.map(l=>l.task(v))
 const labels=sample.map(l=>l.term.split(' · ')[0])
 return {prompt:'Сопоставь каждый фрагмент с подходящим методом. Затем свяжи решения в одном заключении и укажи границы вывода.',data:sample.map((l,i)=>'ABC'[i]+'  '+l.sample).join('\n\n'),fields:sample.map((l,i)=>q('Фрагмент '+'ABC'[i]+' · какой метод применим?',labels[i],labels[(i+1)%3],labels[(i+2)%3],l.definition)),hints:sample.map(l=>l.definition),solution:sample.map(l=>l.summary).join('\n'),report:sample.map((l,i)=>'ABC'[i]+' · '+l.goal+' '+l.result).join('\n'),criteria:['Для каждого пункта названо исходное наблюдение','Указано действие и его обоснование','Сформулированы ограничения и проверка результата']}}}
 const special=xs.find(l=>l.task(v).inputs||l.task(v).fs)||xs[0]
 return {name,scene,c:course,diag,v,picks,stage:0,series:diag?[special]:[special,project],answers:[] as string[],res:null as null|boolean[]}
}
