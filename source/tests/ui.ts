// Build-only integration suite for the separate local QA application.
async function suite(){
const wait=(ms=95)=>new Promise(r=>setTimeout(r,ms))
for(let i=0;i<100&&!ready;i++)await wait()
const log:string[]=[]
const test=(cond:any,name:string)=>{log.push((cond?'✓ ':'× ')+name);if(!cond)throw Error(name)}
const btn=(s:string)=>{const a=[...document.querySelectorAll('button')].find(x=>x.textContent!.includes(s));if(!a)throw Error(s);a.click()}
const pyRun=(code:string,ms=0)=>new Promise<any>(resolve=>{
 respond=resolve;send('run',{code,inputs:[['x']]})
 if(ms)setTimeout(()=>{send('stop');respond=null;resolve('stop')},ms)
 setTimeout(()=>resolve('timeout'),6800)
})
try{
 test(ready,'Загрузка');db=fresh();openCourse='base'
 for(const w of [1280,1440]){
 const root=el('root')!
 root.style.width=w+'px';root.style.height=w===1280?'800px':'900px'
 for(const m of ['light','dark']){
 db.theme=m;db.size=m==='dark'?23:17
 for(const page of ['home','course','labs','knowledge','lesson','task','quiz']){go(page,'dns');await wait();const sc=el('scroll')!;test(sc.scrollWidth<=sc.clientWidth+1,w+' '+m+' '+page)}
 }
 }
 el('root')!.removeAttribute('style')
 go('lesson','dns');await wait();btn('192.0.2.10');await wait();test(document.body.innerText.includes('120 с.'),'Прогноз')
 el('scroll')!.scrollTop=550;await wait();go('task');await wait();btn('Проверить');await wait();btn('Подсказка');await wait()
 test(active().tries===1&&active().hints===1,'Ошибка и подсказка')
 active().answers=find(id).task(0).fields.map(q=>q.answer);changes();await wait();btn('Проверить');await wait();test(active().solved,'Повторная попытка')
 go('quiz');active().quiz=find(id).quiz(0).map(q=>q.answer);await wait();btn('Проверить тест');await wait();test(complete(active()),'Зачёт DNS')
 go('lesson');await wait();test(el('scroll')!.scrollTop>400,'Позиция '+active().pos+' / '+el('scroll')!.scrollTop)
 go('task','journal');await wait();const term=document.querySelector('form input') as HTMLInputElement
 Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(term,'journalctl -u portal | grep " DENY "')
 term.dispatchEvent(new Event('input',{bubbles:true}));await wait();term.form!.requestSubmit();await wait()
 test(active().out===find(id).task(0).target,'Терминал')
 go('task','analyze');await wait()
 const code=find(id).task(0).reference!
 active().code=code;changes();await wait();btn('Проверить');for(let i=0;i<60&&!active().solved;i++)await wait();test(active().solved,'Python · '+document.querySelector('.output')?.textContent?.slice(0,160))
 for(const l of lessons.filter(x=>!!x.task(0).code)){
 const t=l.task(0), rows=await new Promise<any>(resolve=>{respond=resolve;send('run',{code:t.reference,inputs:t.inputs})})
 test(Array.isArray(rows)&&rows.every((r:any,i:number)=>equal(r.value,t.expected![i])),'Python '+l.id+(rows[0]?.error||''))
 }
 go('lesson','intro');await wait();btn('Преподаватель');await wait();test(document.body.innerText.includes('Разрешить'),'Смена роли')
 btn('Пройти тест');await wait();test(document.querySelectorAll('fieldset').length===6,'Встроенный тест')
 go('lesson','byte');await wait();test(document.querySelectorAll('.bits button').length===8,'Биты')
 go('lesson','linux-file-mode');await wait();btn('Пример 0640');await wait();test(document.body.innerText.includes('rw-r-----'),'Права Linux')
 go('task',workshops[0].id);await wait();test(!!document.querySelector('.terminal form'),'Отдельная лаборатория')
 go('course');await wait();btn('Подтвердить знания');await wait();test(exam.diag&&exam.picks.length===3,'Входная диагностика')
 const loop='def solve(rows):\n    while True: pass'
 const stopped=await pyRun(loop,150);test(stopped==='stop','Ручная остановка')
 const after=await pyRun('def solve(rows): return 6*7');test(after[0]?.value===42,'Повторный запуск')
 const bad=await pyRun('def solve(rows): return 1/0');test(bad[0]?.error?.includes('ZeroDivisionError'),'Ошибка Python')
 const denied=await pyRun('def solve(rows): return open("/etc/hosts").read(1)');test(denied[0]?.error?.includes('PermissionError'),'Изоляция файлов')
 const timer=await pyRun(loop);test(typeof timer==='string'&&timer!=='timeout','Лимит времени')
 const copy=restore(JSON.stringify(db));test(copy.data.dns.best===100,'Импорт')
}catch(e){log.push(String(e))}
 window.flush();document.body.innerHTML='';let view=document.createElement('pre');view.style.cssText='font:15px -apple-system;columns:2;white-space:pre-wrap';view.innerText=log.join('\n');document.body.append(view)
}
suite()
