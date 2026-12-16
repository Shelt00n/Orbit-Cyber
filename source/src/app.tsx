import {challenge} from '../content/exam'
import React,{useEffect,useLayoutEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {FlaskConical,Layers3,House,Library,Waypoints,RefreshCw,Bookmark,PanelLeft,Search,Settings2,ChevronLeft,ChevronRight,ArrowRight,Check,BookOpen,BookMarked,NotebookPen,List,Clock3,PanelRight,Play,Square,RotateCcw,Lightbulb,Terminal,Code2,Globe2,FileText,AudioLines,Network,Maximize2,Minimize2,X,ArrowUpRight,Download,Upload,Monitor,ChevronsUpDown,CheckCircle2,Circle,CornerDownLeft,ArrowLeft,Milestone,GraduationCap,Sun,Moon,ShieldCheck,ChevronDown,FolderOpen,Timer} from 'lucide-react'
import {modules,courses,track} from '../content/map'
import {lessons,find,units,course,next} from '../content'
import {Lesson,Task,Question,dns,time,grade,passed,equal,terminal,shuffle} from './model'
import {fresh,record,complete,restore,schedule,State,Progress} from './store'
declare global {interface Window {webkit:any;receive:any;flush:any}}
const send=(op:string,body:any={})=>window.webkit?.messageHandlers.orbit.postMessage({op,...body})
const mac=!/Win/.test(navigator.platform),isCmd=(e:{metaKey:boolean,ctrlKey:boolean})=>mac?e.metaKey:e.ctrlKey,hot=mac?'⌘':'Ctrl',short=(k:string)=>mac?hot+k:hot+'+'+k
let db=fresh(),ready=false,error='',page='home',id='intro',drawer='',modal='',hidden=true,wide=false,backup:State|undefined,toast='',timer:any,debounce:any,mod=-1,openCourse='',focusNote=0,exam:any=null
let redraw:()=>void=()=>{},respond:((r:any)=>void)|null=null
const el=(s:string)=>document.getElementById(s)
const progress=(l:string)=>db.data[l]??record()
const active=()=>db.data[id]??=record()
const done=(l:Lesson)=>complete(progress(l.id))
const pct=(n:number)=>Math.floor(n)+'%'
const count=(c:string)=>units(c).filter(done).length
const credit=(c:string)=>db.exams.includes(c)||db.credits.includes(c)
const changes=()=>{redraw();clearTimeout(debounce);debounce=setTimeout(window.flush,180)}
window.flush=()=>{if(ready&&!error)send('save',{raw:JSON.stringify(db)})}
function notify(s:string){toast=s;redraw();clearTimeout(timer);timer=setTimeout(()=>{toast='';redraw()},4200)}
const sectionNames=['О теме','С нуля','Теория','Термины','На практике','Задание','Тест','Конспект','Источники']
let requested:number|undefined
function go(p:string,l=id,anchor?:number){
 requested=anchor;hidden=true;
 if(respond){respond=null;send('stop')}
 page=p;id=l;modal='';drawer='';wide=false
 if(['lesson','task','quiz'].includes(p)){
 const a=active();db.last=l;a.last=p;a.stamp=Date.now()
 if(anchor!==undefined)a.anchor=anchor
 }
 changes()
 if(anchor!==undefined)jump(anchor)
}
function jump(i:number){if(innerWidth<1101)drawer='';redraw();requestAnimationFrame(()=>el('part'+i)?.scrollIntoView({block:'start'}))}
function newVariant(l:Lesson,p:Progress,review=false){
 let variant=p.variant+1;while(variant<p.variant+12&&l.task(variant).data===l.task(p.variant).data)variant++;Object.assign(p,{variant,quiz:[],answers:[],history:[],cwd:'/home/student',out:'',logs:[],code:'',success:false,tries:0,seen:false,hints:0,report:'',checks:[],review})
 go('task',l.id)
}
function event(p:Progress,s:string){p.events=[new Date().toLocaleString('ru-RU')+' · '+s,...p.events].slice(0,100);changes()}
window.receive=(kind:string,value:any)=>{
 if(kind==='load'){
 try{db=value?restore(value):fresh();id=db.last;ready=true}catch(e){error=String(e)}
 }else if(kind==='toast')notify(value)
 else if(kind==='preview'){try{backup=restore(value);modal='preview'}catch(e){notify(String(e))}}
 else if(kind==='settings'||kind==='search')modal=kind
 else if(kind==='home')go('home')
 else if(kind==='results'||kind==='failure'){const f=respond;respond=null;f?.(value)}
 redraw()
}
const labels:any={home:'Главная',catalog:'Каталог',path:'Мой путь',book:'Закладки и заметки',review:'Повторение',lesson:'Урок',task:'Практика',quiz:'Проверка знаний',exam:'Экзамен',course:'Курс'}
const icons=[Globe2,Terminal,Code2,Network,FileText]
import {info,descriptions} from '../content/catalog'
import {study,terms,notebook} from '../content/reading'
import {workshops,workshopSource} from '../content/workshops'
const number=(x:number)=>String(x).padStart(2,'0')
const navigateCourse=(c:string)=>{openCourse=c;hidden=true;go('course')}
const indexModule=(m:number)=>{hidden=true;go('catalog');requestAnimationFrame(()=>el('mod'+m)?.scrollIntoView({block:'start'}))}
function Logo(){return <svg width="29" height="29" viewBox="0 0 36 36" fill="none"><rect width="36" height="36" rx="8" fill="var(--blue)"/><g stroke="var(--bg)" strokeWidth="2.1"><circle cx="18" cy="18" r="8.6"/><ellipse cx="18" cy="18" rx="15" ry="4.8" transform="rotate(-38 18 18)"/></g><circle fill="var(--bg)" cx="27" cy="10" r="2.6"/></svg>}
function Side(){return <aside className="left"><div className="row"><strong>Программа</strong><button title="Закрыть" onClick={()=>{hidden=true;redraw()}}><X/></button></div>{modules.map((m,i)=><details key={i} open={i===course(find(id).course).m}><summary>{number(i)}　{m}</summary>{courses.filter(c=>c.m===i).map(c=><button key={c.id} className={c.id===find(id).course?'selected':''} onClick={()=>navigateCourse(c.id)}>{c.name}</button>)}</details>)}<div className="sideEnd"><div className="row small">Пройдено уроков <strong>{lessons.filter(done).length} / {lessons.length}</strong></div><progress value={lessons.filter(done).length} max={lessons.length}/></div></aside>}
function Top(){
 const l=find(id),resume=find(db.last),p=progress(resume.id)
 const studying=['task','quiz','exam'].includes(page)
 return <header><button title="Программа" aria-label="Программа" onClick={()=>{hidden=!hidden;redraw()}}><PanelLeft/></button><button className="logo" onClick={()=>go('home')}><Logo/><span>Orbit<b>Cyber</b></span></button><div className="push"/>{studying&&<button className="backlink" onClick={()=>page==='exam'?navigateCourse(exam.c):workshopSource(id)?go('labs'):go('lesson',id,page==='task'?5:6)}><ArrowLeft/>{page==='exam'?'К курсу':workshopSource(id)?'К лабораториям':'Вернуться к уроку'}</button>}{page==='lesson'&&<><button title="В закладки" className={progress(id).mark?'blue':''} onClick={()=>{active().mark=!active().mark;changes()}}><Bookmark fill={progress(id).mark?'currentColor':'none'}/></button><button title="Оглавление, заметки, словарь" onClick={()=>{drawer=drawer?'':'toc';redraw()}}><PanelRight/></button></>}<button title={'Поиск  '+short('K')} onClick={()=>{modal='search';redraw()}}><Search/><span className="hint">Поиск</span></button><button title={'Настройки  '+short(',')} onClick={()=>{modal='settings';redraw()}}><Settings2/></button>{!studying&&page!=='lesson'&&<button className="primary" title={resume.title} onClick={()=>go(p.last,resume.id)}>{p.stamp?'Продолжить':'Первый урок'}<ArrowRight/></button>}</header>
}
function Bottom(){const current=page==='home'||page==='course'||page==='lesson'?'catalog':page
 return <footer><nav>{[BookOpen,FlaskConical,Library,Waypoints,RefreshCw,Bookmark].map((Icon,i)=>{const to=['catalog','labs','knowledge','path','review','book'][i];return <button key={to} className={to===current?'selected':''} onClick={()=>{hidden=true;go(to);if(to===current)el('scroll')!.scrollTop=0}}><Icon/>{['Курсы','Лаборатории','База знаний','Мой путь','Повторение','Заметки'][i]}{to==='review'&&due().length>0?' · '+due().length:''}</button>})}</nav></footer>
}
function Difficulty({id}:{id:string}){const k=info(id).level;return <span className="level" title={'Сложность '+k+' из 5'} aria-label={'Сложность '+k+' из 5'}>{[1,2,3,4,5].map(n=><i key={n} className={n<=k?'filled':''}/>)}</span>}
function CoursePage(){
 const c=course(openCourse),items=units(c.id),after=courses.filter(b=>b.req.includes(c.id))
 const chip=(k:string)=><button key={k} className="chip" onClick={()=>navigateCourse(k)}>{course(k).name}{credit(k)&&<Check/>}</button>
 return <div className="narrow"><button className="backlink" onClick={()=>indexModule(c.m)}><ArrowLeft/>Модуль {number(c.m)} · {modules[c.m]}</button><div className="row"><h1>{c.name}</h1><Difficulty id={c.id}/></div><p className="subtitle">{info(c.id).text}</p><div className="req"><strong>Требования</strong>{c.req.length?<div className="chips">{c.req.map(chip)}</div>:<p>Можно начать с нуля.</p>}<small>Уроки доступны в любом порядке. Для зачёта пройди практику и тест.</small>{!!after.length&&<><strong>Открывает</strong><div className="chips">{after.map(k=>chip(k.id))}</div></>}</div>{items.map((l,i)=><React.Fragment key={l.id}>{c.id==='base'&&i===7&&<h3>Углублённая практика</h3>}<button className="unit" onClick={()=>go('lesson',l.id)}><code>{i+1}</code><span className="grow">{l.title}</span>{done(l)?<CheckCircle2 className="blue"/>:<small>{progress(l.id).stamp?'Продолжить':l.minutes+' мин'}</small>}<ChevronRight/></button></React.Fragment>)}<div className="req"><strong>Экзамен по курсу {credit(c.id)&&'· зачтён'}</strong><p>Пять вопросов, практическая задача и итоговый разбор. Если тема уже знакома, пройди короткую диагностику с практикой.</p><div className="actions"><button className="primary" onClick={()=>startExam(c.id)}>Начать экзамен</button><button className="soft" onClick={()=>startExam(c.id,true)}>Подтвердить знания</button></div></div></div>
}
function Home(){return <Catalog/>}
function Catalog(){
 if(page==='course')return <CoursePage/>
 const path=page==='path',recommended=courses.find(c=>!credit(c.id)&&c.req.every(credit))
 const l=find(db.last),p=progress(db.last)
 return <div className="catalog"><h1>{path?'Мой путь':'Каталог курсов'}</h1><p className="subtitle">{path?'Освоено курсов '+courses.filter(c=>credit(c.id)).length+' из '+courses.length+'. Нажми на курс, чтобы посмотреть требования, пройти уроки или подтвердить знания.':'Вся программа доступна без интернета. Выбери курс или начни с первого урока.'}</p>
 {path&&recommended?<div className="req"><strong>Следующий курс · {recommended.name}</strong><div className="actions"><button className="primary" onClick={()=>navigateCourse(recommended.id)}>Перейти к курсу</button><button onClick={()=>startExam(recommended.id,true)}>Пройти диагностику</button></div></div>:p.stamp>0&&<button className="resume" onClick={()=>go(p.last,l.id)}><BookOpen/><span className="grow"><strong>Продолжить · {l.title}</strong><small>{p.last==='lesson'?sectionNames[p.anchor]:labels[p.last]} · {p.solved?p.best>=70?'Урок зачтён':'Дальше — тест':l.goal}</small></span><ArrowRight/></button>}
 {!path&&due().length>0&&<button className="link" onClick={()=>go('review')}>Пора повторить · {due().length}<ChevronRight/></button>}
 {modules.map((m,i)=><section id={'mod'+i} key={m}><div className="modtitle"><code>Модуль {number(i)}</code><h2>{m}</h2></div><p className="subtitle">{descriptions[i]}</p><div className="grid">{courses.filter(c=>c.m===i).map(c=><button className="card" key={c.id} onClick={()=>navigateCourse(c.id)}><span className="row"><strong>{c.name}</strong><Difficulty id={c.id}/></span><small>{path?c.req.length?'Нужно знать · '+c.req.map(k=>(credit(k)?'✓ ':'')+course(k).name).join(', '):'Доступен с нуля':info(c.id).text}</small><span className="chips"><span className="chip">Уроков · {units(c.id).length}</span>{credit(c.id)?<span className="blue">Курс зачтён</span>:count(c.id)>0||path?<span className="blue">Пройдено {count(c.id)} из {units(c.id).length}</span>:null}</span></button>)}</div></section>)}</div>
}
function Labs(){const [kind,change]=useState(0)
 const list=kind===0?workshops:kind===1?lessons.filter(l=>l.task(0).code):track.map(find)
 return <div className="catalog"><h1>Лаборатории</h1><p className="subtitle">Практикуйся на учебных данных. Все команды обрабатываются внутри приложения.</p><div className="actions labmenu">{['Терминал','Python','Проект SOC'].map((s,i)=><button key={s} className={kind===i?'selected':'soft'} onClick={()=>change(i)}>{s}</button>)}</div><h2>{['Доступные лаборатории','Задачи с автопроверкой','От переноса сервиса до отчёта'][kind]}</h2><div className="grid">{list.map((l,i)=><button key={l.id} className="card" onClick={()=>go(kind===2?'lesson':'task',l.id)}><span className="row"><strong>{kind===2?i+1+'. ':''}{l.title}</strong><span className="chip labtag">{progress(l.id).solved?'Пройдено':['Симуляция','Python','Проект'][kind]}</span></span><small>{l.goal}</small><small>{kind===0?'Заданий · '+(l.task(0).fields.length+1):kind===1?'Наборов данных · '+l.task(0).inputs?.length:course(l.course).name}</small></button>)}</div></div>
}
function Knowledge(){const [s,type]=useState(''),hit=notebook.filter(r=>r.join(' ').toLowerCase().includes(s.trim().toLowerCase()))
 return <div className="catalog"><h1>База знаний</h1><p className="subtitle">Термины из уроков. Нажми на строку, чтобы открыть объяснение в контексте.</p><input className="filter" type="text" placeholder="Например, DNS, процесс, риск…" value={s} onChange={e=>type(e.target.value)}/><small>Найдено · {hit.length}</small><div className="lexicon">{hit.map(([term,ru,definition,l],i)=><button key={i} onClick={()=>go('lesson',l,3)}><span><code>{term}</code><small>{ru}</small></span><span>{definition} <small>Урок · {find(l).title}</small></span></button>)}</div></div>
}

function due(){return [...lessons,...workshops].filter(l=>progress(l.id).due&&progress(l.id).due<=Date.now())}
function LessonRow({l,i,sub,action}:{l:Lesson,i?:number,sub?:string,action?:()=>void}){
 const p=progress(l.id),Icon=icons[track.indexOf(l.id)]||BookOpen
 return <button className="item" onClick={action||(()=>go('lesson',l.id))}><span className="itemIcon">{done(l)?<Check/>:i===undefined?<Icon/>:String(i+1).padStart(2,'0')}</span><span className="grow"><b>{l.title}</b><small>{sub||course(l.course).name+' · '+l.minutes+' мин'}{p.read?' · Прочитано':''}{l.draft?' · Черновик':''}</small></span><ChevronRight/></button>
}
function Revisions({short=false}){
 const list=[...lessons,...workshops].filter(l=>progress(l.id).due).sort((a,b)=>progress(a.id).due-progress(b.id).due)
 return <>{list.length?list.slice(0,short?3:undefined).map(l=>{let p=progress(l.id);return <LessonRow key={l.id} l={l} sub={(p.due<=Date.now()?'Пора повторить':new Date(p.due).toLocaleDateString('ru-RU'))+' · Новый вариант'} action={()=>newVariant(l,activeFor(l),true)}/> }):<div className="empty"><RefreshCw/>Здесь появятся задания, в которых были ошибки. Интервалы повторения — 1, 3, 7 и 14 дней.</div>}</>
}
function activeFor(l:Lesson){return db.data[l.id]??=record()}

function startExam(c:string,diag=false){
 openCourse=c
 exam=challenge(c,8+Math.floor(Math.random()*25),diag)
 go('exam')
}

function DNS(){
 const [t,set]=useState(180),[guess,pick]=useState('');const r=dns(t)
 return <div className="diagram"><div className="row"><b>portal.example</b><code>{time(t)}</code></div><div className="lanes">{['Браузер','Резолвер','Сервер зоны'].map((s,i)=><div key={s}><small>{s}</small><strong>{i===2?'192.0.2.'+(t<120?10:20):guess?i===0?r.ip:r.fresh?'Обновление':r.left+' с':i===0?'Запрос A':'TTL ?'}</strong></div>)}</div><input type="range" min={0} max={360} value={t} onChange={e=>{set(Number(e.target.value));pick('')}}/><div className="row ticks">{[0,120,180,300,360].map(x=><button key={x} onClick={()=>{set(x);pick('')}}>{time(x).slice(0,5)}</button>)}</div><p>Какой адрес получит браузер?</p><div className="actions">{['192.0.2.10','192.0.2.20'].map(a=><button key={a} className={guess===a?'primary':'soft'} onClick={()=>pick(a)}>{a}</button>)}</div>{guess&&<p><b>{guess===r.ip?'Верно. ':'Проверь таймер. '}</b>{r.fresh?'Копия истекла. Резолвер запрашивает зону и получает '+r.ip+' на 300 с.':'300 − '+t+' = '+r.left+' с. В кеше '+r.ip+'.'}</p>}</div>
}
function Explorer({l}:{l:Lesson}){
 const [i,set]=useState(0),[bits,update]=useState(127),[role,choose]=useState('Студент'),[own,switchOwn]=useState(false),[op,select]=useState('Чтение')
 if(l.id==='intro'){
 const ok=role==='Преподаватель'||(own&&op==='Чтение')
 return <figure><figcaption>Проверь правило для одной группы</figcaption><div className="logic">{[[['Студент','Преподаватель'],role,choose],[['Своя строка','Чужая строка'],own?'Своя строка':'Чужая строка',(s:string)=>switchOwn(s==='Своя строка')],[['Чтение','Изменение'],op,select]].map(([items,value,pick],j)=><div key={j} className="choices">{(items as string[]).map(s=><button key={s} className={s===value?'selected':''} onClick={()=>{(pick as any)(s)}}>{s}</button>)}</div>)}</div><div className="verdict"><b className={ok?'blue':'wrong'}>{ok?'Разрешить':'Отклонить'}</b> · {role==='Преподаватель'?'Преподаватель ведёт эту группу.':op==='Изменение'?'Студенту нельзя менять оценки.':own?'Владелец совпадает с получателем.':'Студент может читать только свою строку.'}</div></figure>
 }
 if(l.id==='byte'){
 const weights=[128,64,32,16,8,4,2,1]
 return <figure><figcaption>Нажимай на биты и следи за суммой</figcaption><div className="bits">{weights.map(n=><button key={n} onClick={()=>update(bits^n)} className={bits&n?'selected':''}>{bits&n?1:0}<small>{n}</small></button>)}</div><div className="verdict"><code>{weights.filter(w=>bits&w).join(' + ')||'0'} = {bits} = 0x{bits.toString(16).toUpperCase().padStart(2,'0')}</code><button className="link" onClick={()=>update(127)}><RotateCcw/>Сброс</button></div></figure>
 }
 if(l.trace)return <figure><figcaption>Как меняется ответ по мере добавления строк</figcaption><div className="row trace"><button title="Убрать строку" disabled={!i} onClick={()=>set(i-1)}><ChevronLeft/></button><div className="grow"><small>Входных строк · {i+1} из {l.trace.length}</small><code>{l.trace[i]}</code></div><button title="Добавить строку" disabled={i===l.trace.length-1} onClick={()=>set(i+1)}><ChevronRight/></button></div></figure>
 if(l.id==='dns')return <DNS/>
 if(l.id==='linux-file-mode')return <figure><figcaption>Собери режим обычного файла</figcaption><div className="logic">{['Владелец','Группа','Остальные'].map((s,k)=><div key={k}><small>{s}</small>{[4,2,1].map((n,j)=>{const m=n<<((2-k)*3);return <button key={j} className={(i& m)?'selected':''} onClick={()=>set(i^m)}>{'rwx'[j]}</button>})}</div>)}</div><div className="verdict"><code>-{Array.from({length:9},(_,k)=>i&(1<<(8-k))?'rwx'[k%3]:'-').join('')}　0{i.toString(8).padStart(3,'0')}</code><button onClick={()=>set(416)}>Пример 0640</button></div></figure>
 return null
}

function Text({value}:{value:string}){
 return <>{value.split('\n\n').map((para,i)=>para.startsWith('# ')?<h3 key={i}>{para.slice(2)}</h3>:para.startsWith('> ')?<pre key={i}>{para.slice(2)}</pre>:<p className="prose" key={i}>{para.split('**').map((s,j)=>j%2?<b key={j}>{s}</b>:s)}</p>)}</>
}
function Reader({l,p}:{l:Lesson,p:Progress}){
 useLayoutEffect(()=>{const sc=el('scroll')!;if(requested===undefined)sc.scrollTop=p.pos;else jump(requested);requested=undefined},[l.id])
 const [change,toggle]=useState(false),[inQuiz,setQuiz]=useState(p.quiz.length>0)
 const c=course(l.course),list=units(l.course),idx=list.indexOf(l),d=study(l),dict=terms(l),task=l.task(p.variant)
 const blocks=[
 <><Text value={d.why}/></>,
 <><Text value={d.start}/>{d.visual&&<figure><figcaption>{d.visual[0]}</figcaption><div className="flow">{d.visual.slice(1).map((name,i)=><React.Fragment key={name}>{i>0&&<ArrowRight/>}<span>{name}</span></React.Fragment>)}</div></figure>}</>,
 <><Text value={d.mechanism}/><Explorer l={l}/>{d.table&&<table><thead><tr>{d.table[0].map(s=><th key={s}>{s}</th>)}</tr></thead><tbody>{d.table.slice(1).map((tr,j)=><tr key={j}>{tr.map((s,k)=><td key={k}>{s}</td>)}</tr>)}</tbody></table>}<h3>{d.label||'Разбор примера'}</h3><pre>{l.sample}</pre>{d.walk.map((s,i)=><div className="explain" key={i}><span>{i+1}</span><div>{s.includes('\n')&&!s.includes('\n\n')&&!s.startsWith('> ')?<pre>{s}</pre>:<Text value={s}/>}</div></div>)}{!l.trace&&<p className="prose">{l.result}</p>}</>,
 <><dl>{dict.map(([en,ru,def],i)=><div key={i}><dt><code>{en}</code> · {ru}</dt><dd>{def}</dd></div>)}</dl><button className="link" onClick={()=>{drawer='gloss';redraw()}}>Открыть словарь <BookMarked/></button></>,
 <>{d.caseText&&<Text value={d.caseText}/>}<h3>Что изменится при другом условии</h3><div className="actions">{['Исходный пример','Новое условие'].map((s,i)=><button key={s} className={i===Number(change)?'selected':'soft'} onClick={()=>toggle(!!i)}>{s}</button>)}</div><div className="callout prose">{change?l.change:d.before}</div><h3>Частая ошибка</h3><p>{l.mistake}</p></>,
 <><p>{task.prompt}</p><pre>{task.data}</pre><div className="actions"><button className="primary" onClick={()=>go('task')}>{task.fs?<Terminal/>:task.code?<Code2/>:<Play/>}{p.solved?'Моя работа':task.fs?'Открыть терминал':task.code?'Открыть редактор':'Выполнить задание'}</button>{p.solved&&<button className="link" onClick={()=>newVariant(l,p)}>Другой вариант</button>}</div></>,
 <><p>Для зачёта нужны выполненная практика и минимум 70% правильных ответов. {p.best>0?'Твой лучший результат — '+p.best+'%.':''}</p>{inQuiz?<Quiz p={p} l={l} inline/>:<button className="primary" onClick={()=>setQuiz(true)}>Пройти тест <ArrowRight/></button>}</>,
 <div className="prose">{l.summary}</div>,
 <>{l.refs.map(([title,url,date])=><a key={url} href={url}>{title} <ArrowUpRight/><small>{date==='draft'||l.draft?'Материал на проверке':'Проверка ссылки · '+(date||'16.12.2026')}</small></a>)}</>]
 const long=['Зачем тебе эта тема','Объяснение с нуля','Подробная теория','Терминология','Применение на практике','Практическое задание','Тест · '+l.quiz(p.variant).length+' вопросов','Итоговый конспект','Источники и дополнительные материалы']
 return <article className="reader"><div className="trail"><button onClick={()=>indexModule(c.m)}>Модуль {number(c.m)}</button> / <button onClick={()=>navigateCourse(c.id)}>{c.name}</button> / Урок {idx+1}</div><h1>{l.title}</h1><p className="subtitle">{l.goal}</p><div className="meta"><Clock3/>Около {l.minutes} мин <span>·</span> {l.prior}{l.draft?' · Черновик':''}</div>
 <nav className="anchors">{sectionNames.map((s,i)=><button key={s} className={p.anchor===i?'here':''} onClick={()=>jump(i)}>{s}</button>)}</nav>
 {blocks.map((b,i)=><section key={i} id={'part'+i}><div className="row"><h2>{long[i]}</h2><button className={p.notes[i]?'blue':''} onClick={()=>{focusNote=i;drawer='notes';redraw()}} title="Заметка к разделу"><NotebookPen/></button></div>{b}</section>)}
 <div className="row foot"><button className="soft" onClick={()=>{p.read=!p.read;changes()}}>{p.read?<Check/>:<Circle/>}Прочитано</button><div className="actions">{idx>0&&<button onClick={()=>go('lesson',list[idx-1].id)}><ChevronLeft/>Назад</button>}<button className="primary" onClick={()=>list[idx+1]?go('lesson',list[idx+1].id):navigateCourse(c.id)}>{list[idx+1]?'Следующий урок':'К экзамену'}<ArrowRight/></button></div></div></article>
}

function Fields({qs,ans,results,quiz=false,seed=''}:{qs:Question[],ans:string[],results?:boolean[]|null,quiz?:boolean,seed?:string}){
 return <>{qs.map((q,i)=>{
 const set=(s:string)=>{while(ans.length<i)ans.push("");ans[i]=s;changes()}
 return <fieldset key={i} disabled={!!results&&quiz}><legend>{i+1}. {q.ask}</legend>{q.choices?shuffle(q.choices,q.ask+seed).map(c=><label className={ans[i]===c?'chosen':''} key={c}><input type="radio" name={'f'+i} checked={ans[i]===c} onChange={()=>set(c)}/>{c}</label>):q.kind==='scale'?<div className="scale"><input type="range" min="0" max="120" value={ans[i]||0} onChange={e=>set(e.target.value)}/><code>{time(Number(ans[i]||0))}</code></div>:<input type="text" value={ans[i]||''} onChange={e=>set(e.target.value)} placeholder="Твой ответ"/>}{results&&<p className={results[i]?'blue':'wrong'}>{results[i]?'Верно. ':quiz?'Правильный ответ · '+q.answer+'. ':'Проверь ответ. '}{q.why}{quiz&&!results[i]&&(page!=='exam'||(q as any).lesson)&&<button className="link" onClick={()=>go('lesson',(q as any).lesson||id,[1,2,4,4,7][q.section??1])}>К объяснению <ArrowRight/></button>}</p>}</fieldset>
 })}</>
}
function Quiz({p,l,examMode=false,inline=false}:{p:Progress,l:Lesson,examMode?:boolean,inline?:boolean}){
 const [local,set]=useState<boolean[]|null>(null)
 const questions:Question[]=examMode?exam.picks:l.quiz(p.variant),ans=examMode?exam.answers:p.quiz,res=examMode?exam.res:local
 const ok=res&&passed(res)
 function check(){
 if(!questions.every((q,i)=>ans[i]))return notify('Ответь на все вопросы.')
 const result=grade(questions,ans)
 if(examMode){exam.res=result;if(!result.every(Boolean)){exam.picks.forEach((a:any,i:number)=>{if(!result[i]&&a.lesson)schedule(activeFor(find(a.lesson)),true)})};changes();return}
 set(result);p.score=Math.floor(result.filter(Boolean).length*100/result.length);p.best=Math.max(p.best,p.score)
 if(!result.every(Boolean))schedule(p,true)
 event(p,'Тест · '+p.score+'%')
 }
 return <div className={inline?"inlineQuiz":"quizPage"}>{!inline&&<><div className="eyebrow">{examMode?exam.diag?'Входная диагностика':'Экзамен':labels.quiz}</div><h1>{examMode?course(exam.c).name:l.title}</h1><p>Для зачёта нужны практика и минимум 70% верных ответов.</p></>}{examMode&&<div className="callout"><b>{exam.name}</b><p>{exam.scene}</p></div>}<Fields qs={questions} ans={ans} results={res} quiz seed={String(p.variant)}/>{res?<><h2>{res.filter(Boolean).length} из {res.length} · {ok?examMode?'Тест сдан':complete(p)?'Урок зачтён':'Тест сдан, осталась практика':'Нужно повторить'}</h2><div className="actions">{examMode?(ok?<button className="primary" onClick={()=>{exam.stage=1;redraw();el('scroll')!.scrollTop=0}}>Самостоятельная работа</button>:<button className="soft" onClick={()=>{startExam(exam.c,exam.diag);el('scroll')!.scrollTop=0}}>Другой вариант</button>):<><button className="soft" onClick={()=>{set(null);p.quiz=[];changes();if(inline)jump(6);else el('scroll')!.scrollTop=0}}>Повторить</button><button className="primary" onClick={()=>complete(p)?next(l.id)?go('lesson',next(l.id).id):navigateCourse(l.course):go('task')}>{complete(p)?'Продолжить путь':'К практике'}<ArrowRight/></button></>}</div></>:<button className="primary" onClick={check}>Проверить тест</button>}</div>
}
function Lab({l,p,examMode=false}:{l:Lesson,p:Progress,examMode?:boolean}){
 const variant=examMode?exam.v:p.variant,t=l.task(variant)
 const [tab,switchTab]=useState(innerWidth<=930?0:1),[cmd,type]=useState(''),[cursor,pos]=useState(0),[result,show]=useState<any>(null),[busy,running]=useState(false),[sample,setSample]=useState(false)
 const terminalEnd=useRef<HTMLDivElement>(null)
 const code=p.code||t.code||''
 function runCommand(){
 if(!cmd.trim())return
 const r=terminal(t.fs!,p.cwd,cmd)
 p.history=[...p.history,cmd].slice(-60);p.logs=[...p.logs,'› '+cmd+'\n'+r.out].slice(-24);p.cwd=r.cwd;p.out=r.out;p.success=!r.error
 pos(0);type('');changes();requestAnimationFrame(()=>terminalEnd.current?.scrollIntoView({block:'nearest'}))
 }
 function conclude(extra=true,output=''){
 const r=grade(t.fields,p.answers),ok=extra&&r.every(Boolean)
 if(!ok){p.tries++;if(!examMode)schedule(p,true);else schedule(activeFor(l),true)}
 else if(!p.seen&&!examMode){p.solved=true;if(p.review)schedule(p,false)}
 show({r,ok,output});switchTab(2);event(p,ok?p.seen?'С образцом':'Практика пройдена':'Ошибка практики')
 }
 function run(verify=true){
 if(busy){send('stop');respond=null;running(false);show({output:'Выполнение остановлено.'});return}
 if(t.inputs){
 running(true);switchTab(2);show(null)
 respond=(rows:any)=>{
 running(false)
 if(typeof rows==='string'){if(verify)conclude(false,rows);else show({output:rows});return}
 const diffs=rows.map((r:any,i:number)=>{const yes=!r.error&&equal(r.value,t.expected![i]);return {yes,s:(yes?'✓ ':'× ')+(i?'Дополнительный '+i:'Открытый пример')+'\n'+(r.log||'')+(r.error||'Получено '+JSON.stringify(r.value))+(yes?'':'\nВход '+JSON.stringify(t.inputs![i])+'\nОжидалось '+JSON.stringify(t.expected![i]))}})
 const text=diffs.map((x:any)=>x.s).join('\n\n')
 if(verify)conclude(diffs.every((x:any)=>x.yes),text);else show({output:text})
 }
 send('run',{code,inputs:verify?t.inputs:t.inputs.slice(0,1)})
 }else if(t.fs)conclude(p.success&&p.out===t.target,p.out===t.target?'Строки совпали.':'Получено строк · '+(p.out?p.out.split('\n').length:0)+'. Сравни фильтры и порядок строк с условием.\n'+p.out)
 else conclude()
 }
 function advance(){
 if(!examMode)return workshopSource(l.id)?go('labs'):go('quiz',l.id)
 if(exam.stage<exam.series.length){exam.stage++;redraw();return}
 const credits=exam.diag?db.credits:db.exams
 if(!credits.includes(exam.c))credits.push(exam.c)
 notify('Курс зачтён · '+course(exam.c).name);openCourse=exam.c;go('course')
 }
 useEffect(()=>{function keys(e:KeyboardEvent){if(isCmd(e)&&e.key==='Enter'){e.preventDefault();run()}}window.addEventListener('keydown',keys);return ()=>window.removeEventListener('keydown',keys)})
 function reset(){
 Object.assign(p,{cwd:'/home/student',history:[],logs:[],out:'',success:false,answers:[],code:t.code||''});show(null);type('');pos(0);changes()
 }
 return <div className={'lab tab'+tab} style={{'--width':db.split+'%'} as React.CSSProperties}><div className="labtop"><span className="grow">{examMode?'Этап '+exam.stage+' / '+exam.series.length:l.title}</span><button title="Рабочая область" onClick={()=>{wide=!wide;redraw()}}>{wide?<Minimize2/>:<Maximize2/>}</button></div><div className="tabs">{['Задание','Решение','Результат'].map((s,i)=><button key={s} className={tab===i?'selected':''} onClick={()=>switchTab(i)}>{s}</button>)}</div>
 <div className="problem"><div className="eyebrow">{examMode?'Самостоятельная работа':p.review?'Повторение':'Практика'} · {variant+1}</div><h2>{l.title}</h2><p>{t.prompt}</p><pre>{t.data}</pre>{!examMode&&<><button className="link" onClick={()=>go('lesson',workshopSource(l.id)||l.id,2)}>Вернуться к разбору <ArrowRight/></button><hr/>{t.hints.slice(0,p.hints).map((s,i)=><p key={i}>{i+1}. {s}</p>)}{p.hints<3&&<button className="soft" onClick={()=>{p.hints++;changes()}}><Lightbulb/>Подсказка {p.hints+1} из 3</button>}{p.tries>=3&&!p.seen&&<button className="link" onClick={()=>{p.seen=true;changes()}}>Показать решение без зачёта</button>}{p.seen&&<><pre>{t.solution+'\n'+(t.reference||'')+'\n'+t.fields.map(q=>q.ask+' → '+q.answer).join('\n')}</pre><button className="primary" onClick={()=>newVariant(l,p,p.review)}>Новый вариант</button></>}</>}</div>
 <div className="divider" role="separator" tabIndex={0} onKeyDown={e=>{if(e.key.startsWith('Arrow')){db.split=Math.max(25,Math.min(65,db.split+(e.key==='ArrowRight'?1:-1)));changes()}}} onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={e=>{if(!e.currentTarget.hasPointerCapture(e.pointerId))return;const box=e.currentTarget.parentElement!.getBoundingClientRect();db.split=Math.min(65,Math.max(25,Math.round((e.clientX-box.left)*100/box.width)));changes()}}/>
 <div className="solution"><div className="row"><b>{t.code?'Python 3.15':t.fs?'Учебный терминал':'Ответы'}</b><button title="Сбросить лабораторную" onClick={reset} disabled={busy}><RotateCcw/>Сброс</button></div>
 {t.code&&<textarea className="editor" spellCheck={false} autoCapitalize="off" autoCorrect="off" value={code} onChange={e=>{p.code=e.target.value;changes()}} onKeyDown={e=>{if(e.key==='Tab'&&!e.shiftKey||e.key==='Enter'&&!isCmd(e)){e.preventDefault();let a=e.currentTarget,k=a.selectionStart,s=code.slice(0,k).split('\n').at(-1)!,insert=e.key==='Tab'?'    ':'\n'+(s.match(/^ */)?.[0]||'')+(s.endsWith(':')?'    ':'');a.setRangeText(insert,k,a.selectionEnd,'end');p.code=a.value;changes()}}}/>}
 {t.fs&&<div className="terminal"><div className="console"><small>Виртуальная среда · help для справки</small><div>{p.logs.join('\n')}</div><div ref={terminalEnd}/></div><form onSubmit={e=>{e.preventDefault();runCommand()}}><code>{p.cwd} $</code><input spellCheck="false" autoCapitalize="off" autoCorrect="off" value={cmd} onChange={e=>type(e.target.value)} onKeyDown={e=>{if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();let n=Math.max(0,Math.min(p.history.length,cursor+(e.key==='ArrowUp'?1:-1)));pos(n);type(n?p.history.at(-n)!:'')}}}/><button title="Выполнить"><CornerDownLeft/></button></form></div>}
 <Fields qs={t.fields} ans={p.answers} results={result?.r} seed={String(variant)}/>
 {t.report&&<><h3>Записка для смены</h3><textarea value={p.report} onChange={e=>{p.report=e.target.value;changes()}} placeholder="Наблюдение, вывод, гипотеза и проверка"/><button className="link" disabled={!result} onClick={()=>setSample(!sample)}>{result?'Сравнить с образцом':'Образец после попытки'}</button>{sample&&<p>{t.report}</p>}<small>Самооценка без баллов</small>{t.criteria!.map(s=><label key={s}><input type="checkbox" checked={p.checks.includes(s)} onChange={()=>{p.checks=p.checks.includes(s)?p.checks.filter(x=>x!==s):[...p.checks,s];changes()}}/>{s}</label>)}</>}
 <div className="actions controls">{t.code&&!busy&&<button className="soft" onClick={()=>run(false)}><Play/>Пример</button>}<button className="primary" onClick={()=>run()}>{busy?<Square/>:<Check/>}{busy?'Стоп':'Проверить'} <kbd>{hot} ↵</kbd></button></div></div>
 <div className="output"><div className="row"><b>{busy?'Выполняется…':result?.ok===true?p.seen?'С образцом':'Верно':result?.ok===false?'Нужна доработка':'Результат'}</b>{busy?<button onClick={()=>run()}><Square/>Стоп</button>:result?.ok&&!p.seen?<button className="link" onClick={advance}>{examMode?'Продолжить':workshopSource(l.id)?'К лабораториям':'Перейти к тесту'}<ArrowRight/></button>:result?.ok===false&&<button className="link" onClick={()=>switchTab(1)}>Исправить</button>}</div><div className="mono">{result?.output||(!busy&&!result?'Проверь решение, чтобы увидеть результат.':'')}{result?.r?.some((x:boolean)=>!x)&&'\nПроверь пункты '+result.r.map((x:boolean,i:number)=>x?'':i+1).filter(Boolean).join(', ')+'. Объяснения рядом с ответами.'}</div></div></div>
}
function Drawer({l,p}:{l:Lesson,p:Progress}){
 return <aside className="drawer"><div className="row">{[List,NotebookPen,BookMarked].map((Icon,i)=><button title={['Оглавление','Заметки','Словарь'][i]} key={i} className={drawer===['toc','notes','gloss'][i]?'selected':''} onClick={()=>{drawer=['toc','notes','gloss'][i];redraw()}}><Icon/></button>)}<button title="Закрыть" onClick={()=>{drawer='';redraw()}}><X/></button></div>{drawer==='toc'?<><h3>В этой главе</h3>{sectionNames.map((s,i)=><button key={s} className={i===p.anchor?'blue':''} onClick={()=>jump(i)}>{s}</button>)}<h3>Последние попытки</h3>{p.events.slice(0,6).map((x,i)=><p key={i}>{x}</p>)}</>:drawer==='notes'?<><h3>Заметки</h3><select value={focusNote} onChange={e=>{focusNote=+e.target.value;redraw()}}>{sectionNames.map((s,i)=><option value={i} key={s}>{s}</option>)}</select><textarea autoFocus key={focusNote} value={p.notes[focusNote]||''} onChange={e=>{p.notes[focusNote]=e.target.value;changes()}} placeholder="Запиши свой вывод…"/><small>Сохраняется автоматически</small></>:<Gloss l={l}/>}</aside>
}
function Gloss({l}:{l:Lesson}){const [s,type]=useState('');return <><h3>Словарь</h3><input type="text" value={s} onChange={e=>type(e.target.value)} placeholder="Термин"/>{(s?notebook.filter(row=>row.join(' ').toLowerCase().includes(s.toLowerCase())):terms(l)).map(([en,ru,def],i)=><div className="def" key={i}><b>{en} · {ru}</b><p>{def}</p></div>)}<button className="link" onClick={()=>go('knowledge')}>Вся база знаний</button></>}
function Dialog(){
 const [s,type]=useState(''),[cursor,set]=useState(0)
 const items=lessons.filter(l=>([l.title,l.term,l.definition,l.goal,course(l.course).name,modules[course(l.course).m],...terms(l).flat()].join(' ')).toLowerCase().includes(s.trim().toLowerCase())).slice(0,50)
 const close=()=>{modal='';redraw()}
 const stats=(d:State)=>Object.values(d.data).filter(complete).length+' зачтено · '+Object.values(d.data).filter(p=>p.mark).length+' закладок · '+Object.values(d.data).flatMap(p=>Object.values(p.notes)).filter(Boolean).length+' заметок'
 return <div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><div className="dialog" role="dialog" aria-modal="true"><div className="row"><h2>{modal==='search'?'Поиск':modal==='settings'?'Настройки':'Восстановить копию'}</h2><button onClick={close}><X/></button></div>
 {modal==='search'?<><input type="text" autoFocus placeholder="Название, тема или термин" value={s} onChange={e=>{type(e.target.value);set(0)}} onKeyDown={e=>{if(e.key==='Enter'&&items[cursor])go('lesson',items[cursor].id);if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();const n=Math.max(0,Math.min(items.length-1,cursor+(e.key==='ArrowDown'?1:-1)));set(n);el('hit'+n)?.scrollIntoView({block:'nearest'})}}}/><div className="results">{items.map((l,i)=><div key={l.id} id={'hit'+i} className={cursor===i?'highlight':''}><LessonRow l={l} sub={l.term}/></div>)}{!items.length&&<p>Совпадений нет</p>}</div></>:modal==='settings'?<><h3>Оформление</h3><div className="actions">{[Monitor,Sun,Moon].map((I,i)=>{let t=['auto','light','dark'][i];return <button className={db.theme===t?'primary':'soft'} key={t} onClick={()=>{db.theme=t;changes()}}><I/>{['Система','Светлая','Тёмная'][i]}</button>})}</div><h3>Размер текста · {db.size}</h3><input type="range" min={15} max={24} value={db.size} onChange={e=>{db.size=+e.target.value;changes()}}/><h3>Локальные данные</h3><p>{stats(db)}</p><div className="actions"><button className="soft" onClick={()=>send('export',{raw:JSON.stringify(db)})}><Download/>Экспорт</button><button className="soft" onClick={()=>send('import')}><Upload/>Восстановить</button></div><hr/><small>{hot} K · Поиск &nbsp; {hot} ↵ · Проверить &nbsp; {hot} 1 · Главная<br/>Orbit Cyber 2.0 · Данные хранятся на этом {mac?'Mac':'компьютере'}</small></>:backup&&<><p>Сейчас · {stats(db)}</p><p>После замены · {stats(backup)}</p><p>Текущие ответы, код, заметки и настройки будут заменены данными из копии.</p><div className="actions"><button className="soft" onClick={close}>Отмена</button><button className="primary" onClick={()=>{db=backup!;backup=undefined;error='';ready=true;go('home',db.last);window.flush();notify('Копия восстановлена')}}>Заменить данные</button></div></>}</div></div>
}
function ExamLab(){const [p]=useState(record);return <Lab l={exam.series[exam.stage-1]} p={p} examMode/>}
function App(){
 const [,force]=useState(0);redraw=()=>force(x=>x+1)
 const l=find(id),p=progress(id),chapter=['lesson','task','quiz'].includes(page),expanded=wide&&['task','exam'].includes(page)
 useLayoutEffect(()=>{document.documentElement.dataset.mode=db.theme;document.documentElement.style.setProperty('--size',db.size+'px');send('theme',{mode:db.theme})},[db.theme,db.size])
 useEffect(()=>{send('load');window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(modal)modal='';else if(!hidden)hidden=true;else if(drawer)drawer='';else wide=false;redraw()}
 if(isCmd(e)&&['k',','].includes(e.key)){e.preventDefault();modal=e.key==='k'?'search':'settings';redraw()}
 })},[])
 if(error)return <div className="wrap"><h2>Не удалось загрузить прогресс</h2><p>{error} Автосохранение приостановлено.</p><button className="soft" onClick={()=>send('import')}>Открыть резервную копию</button>{modal&&<Dialog/>}{toast&&<div className="toast">{toast}</div>}</div>
 if(!ready)return <div className="loading"><Logo/>Orbit Cyber</div>
 const saved=lessons.filter(a=>progress(a.id).mark||Object.values(progress(a.id).notes).some(Boolean))
 return <>{!hidden&&!expanded&&<Side/>}<main>{!expanded&&<Top/>}
 <div className="body"><div key={page+id+(page==='course'?openCourse:'')} id="scroll" onScroll={e=>{if(page!=='lesson'||!e.currentTarget.isConnected)return;const sc=e.currentTarget;const a=active();a.pos=Math.max(0,Math.round(sc.scrollTop));a.anchor=sc.scrollHeight-sc.clientHeight-sc.scrollTop<4?8:Math.max(0,sectionNames.findLastIndex((s,i)=>(el('part'+i)?.getBoundingClientRect().top??999)<sc.getBoundingClientRect().top+(sc.querySelector('.anchors')?.clientHeight||50)+34));changes()}}>
 {page==='labs'?<Labs/>:page==='knowledge'?<Knowledge/>:page==='home'?<Home/>:page==='lesson'?<Reader l={l} p={p}/>:page==='task'?<Lab key={p.variant} l={l} p={p}/>:page==='quiz'?<Quiz l={l} p={p}/>:page==='exam'?exam.stage?<ExamLab key={exam.stage}/>:<Quiz l={l} p={p} examMode/>:page==='book'||page==='review'?<div className="wrap"><h1>{labels[page]}</h1>{page==='review'?<Revisions/>:saved.length?saved.map(a=><LessonRow key={a.id} l={a} sub={Object.values(progress(a.id).notes).filter(Boolean).join(' · ')||'Закладка'} action={()=>{go('lesson',a.id);const k=Object.keys(progress(a.id).notes).find(k=>progress(a.id).notes[k]);if(k){focusNote=+k;drawer='notes';jump(+k)}}}/>):<p>Отметь главу закладкой или добавь заметку рядом с абзацем.</p>}</div>:<Catalog/>}</div>{drawer&&<Drawer l={l} p={p}/>}</div>{!['task','quiz','exam'].includes(page)&&<Bottom/>}</main>{modal&&<Dialog key={modal}/>}{toast&&<div className="toast">{toast}</div>}</>
}
createRoot(document.getElementById('root')!).render(<App/>)
