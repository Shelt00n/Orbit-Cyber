import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {lessons,units,course,find} from '../content'
import {courses,track} from '../content/map'
import {terminal,dns,grade,equal,passed} from '../src/model'
import {fresh,restore,complete,record,schedule} from '../src/store'
const ids=new Set(),tests=new Set(),python:any[]=[],closed=new Set()
function visit(id:string,prev:string[]=[]){
 assert(course(id),id)
 assert(!prev.includes(id),id+' · cycle')
 if(closed.has(id))return
 course(id).req.forEach(x=>visit(x,[...prev,id]));closed.add(id)
}
for(const c of courses)visit(c.id)
assert.equal(closed.size,courses.length)
for(const id of track)assert(find(id))
for(const l of lessons){
 assert(!ids.has(l.id),l.id);ids.add(l.id);assert(course(l.course))
 for(const v of [l.goal,l.term,l.definition,l.scene,l.theory,l.sample,l.result,l.change,l.mistake,l.summary,l.prior,...l.steps])assert(v&&v.trim(),l.id)
 assert(l.steps.length>=2&&l.refs.length&&l.refs.every(r=>new URL(r[1]).protocol==='https:'))
 for(const v of [0,1,2,3,7,10,23,32]){
 const t=l.task(v),qs=l.quiz(v)
 assert(qs.length>=5&&qs.length<=8,l.id)
 for(const q of [...qs,...t.fields]){
 assert(q.why&&q.answer&&q.ask,l.id)
 if(q.choices){assert(q.choices.includes(q.answer));assert.equal(new Set(q.choices).size,q.choices.length,l.id+' '+q.ask+' '+q.choices)}
 if(!v&&qs.includes(q)){assert(!tests.has(q.ask),'Повтор '+l.id+': '+q.ask);tests.add(q.ask)}
 }
 for(const fields of [t.fields,qs])if(fields.length){assert(grade(fields,fields.map(x=>x.answer)).every(Boolean));assert(!grade(fields,fields.map(x=>'???')).some(Boolean))}
 assert(t.hints.length===3&&t.solution&&t.prompt&&t.data&&(t.fields.length||t.inputs),l.id)
 if(t.fs){const result=terminal(t.fs,'/home/student',t.solution.split('\n')[0]);assert.equal(result.out,t.target,l.id);assert.notEqual(terminal(t.fs,'/','pwd').out,t.target)}
 if(t.inputs)python.push({id:l.id,...t})
 }
}
assert.equal(dns(180).left,120);assert.equal(dns(180).ip,'192.0.2.10');assert.equal(dns(299).left,1);assert.equal(dns(300).ip,'192.0.2.20');assert.equal(dns(300).ttl,300)
assert(!passed([true,true,true,true,false,false]));assert(passed([true,true,true,true,true,false,false]))
const state=fresh();state.data.journal=record();Object.assign(state.data.journal,{pos:523,notes:{'1':'запись'},solved:true,best:80,mark:true});assert(complete(state.data.journal));assert(equal(restore(JSON.stringify(state)),state));assert.throws(()=>restore('{}'));assert.throws(()=>restore('{"version":2,"data":{"__proto__":{}}}'));assert.equal(restore('{"version":1,"data":{}}').version,2)
const p=record();schedule(p,true,0);for(const d of [1,3,7,14]){assert.equal(p.due,d*86400000);p.review=true;schedule(p,false,0)}assert(!p.due)
writeFileSync('.tmp/solutions.json',JSON.stringify(python))
console.log({courses:courses.filter(c=>units(c.id).length).length,lessons:ids.size,questions:tests.size,variants:ids.size*8,python:python.length})
import {challenge} from '../content/exam'
for(const c of courses){
 assert(units(c.id).length>=3,c.id)
 for(const v of [8,9,21,32])for(const diag of [true,false]){
 const exam=challenge(c.id,v,diag)
 assert(exam.scene&&exam.name&&exam.picks.length===(diag?3:5))
 for(const q of exam.picks){
 assert(q.why&&q.answer&&q.ask)
 if(q.choices)assert.equal(new Set(q.choices).size,q.choices.length,c.id+': '+q.ask)
 }
 assert(passed(grade(exam.picks,exam.picks.map(q=>q.answer))))
 assert(!passed(grade(exam.picks,exam.picks.map(q=>'???'))))
 for(const l of exam.series){const t=l.task(v); for(const q of t.fields)if(q.choices)assert.equal(new Set(q.choices).size,q.choices.length,c.id+': '+q.ask)}
 }
}
console.log('Exams and diagnostic routes OK')
import {workshops,workshopSource} from '../content/workshops'
import {study,notebook} from '../content/reading'
import {info} from '../content/catalog'
for(const c of courses)assert(info(c.id).text&&info(c.id).level>0)
for(const row of notebook)assert(find(row[3])&&row[0]&&row[1]&&row[2])
for(const l of lessons)assert(study(l).start)
for(const l of workshops){
 assert(find(workshopSource(l.id)!)&&find(l.id))
 assert(!ids.has(l.id))
 for(const v of [0,1,2,4]){
 const t=l.task(v),right=terminal(t.fs!,'/home/student',t.solution.split('\n')[0])
 assert(!right.error&&right.out===t.target&&t.target,l.id+' '+right.out+' vs '+t.target)
 assert(terminal(t.fs!,'/home/student','pwd').out!==t.target)
 assert(grade(t.fields,t.fields.map(q=>q.answer)).every(Boolean))
 assert(!grade(t.fields,t.fields.map(q=>'???')).some(Boolean))
 }
}
console.log({labs:workshops.length,terms:notebook.length})
import {drillIds} from '../content/applied'
import details from '../content/details.json'
for(const key of [...drillIds,...Object.keys(details)])assert(find(key),'Неизвестный урок '+key)
for(const l of lessons){
 const d=study(l)
 assert(d.why&&d.start&&d.walk.length&&d.before,l.id)
 assert(!JSON.stringify(d).includes('undefined'),l.id)
 for(const v of [0,1,3,7,19,33]){
 const qs=l.quiz(v)
 for(const q of qs)assert(q.answer!==undefined&&q.choices?.every(Boolean)!==false,l.id+' '+q.ask)
 }
}
console.log('Cases:',lessons.filter(l=>l.task(0).criteria?.includes('Выписан проверяемый факт из задания')).length,'Python:',lessons.filter(l=>l.task(0).code).length)
import {bridges} from '../content/bridges'
import {chapters} from '../content/longform'
for(const id of [...Object.keys(bridges),...Object.keys(chapters)])assert(find(id),id)
for(const c of courses){
 const l=units(c.id)[0]
 if(!bridges[l.id]&&!chapters[l.id]&&!track.includes(l.id)&&l.id!=='intro')console.log('Check introduction:',l.id)
}
