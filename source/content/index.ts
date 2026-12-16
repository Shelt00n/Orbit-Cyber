import {practical} from './applied'
import {enhance} from './practicum'
import {python} from './python'
import {cases} from './cases'
import {quantitative} from './calculation'
import {path} from './path'
import {track,courses} from './map'
import {Lesson} from '../src/model'
import {foundations} from './start'
import {prepare,workshops} from './workshops'
const sequence="intro base-cpu-time byte base-process-id base-current-directory first-net ethics base-working-set base-persistence signed endian base-standard-error py-start py-vars py-loop py-range trim prefix split codes py-errors first freq threshold order csv json ip script-url script-hash analyze linux-symbolic-link linux-effective-group linux-file-mode linux-path-traversal-permission linux-umask linux-least-privilege linux-package-provenance linux-service-state journal net-tcp-ip-layers cidr fit net-ipv6-compression sequence net-udp-transport net-icmp-echo net-arp dns net-dhcp-lease".split(' ')
const rank=(l:Lesson)=>sequence.includes(l.id)?sequence.indexOf(l.id):999
export const lessons:Lesson[]=[...foundations,...python,...quantitative,...path,...cases()].map(enhance).map(practical).sort((a,b)=>courses.findIndex(c=>c.id===a.course)-courses.findIndex(c=>c.id===b.course)||rank(a)-rank(b))
prepare(lessons)
const titles:Record<string,string>={'base-cpu-time':'Как устроен компьютер и что делает процессор','byte':'Двоичная и шестнадцатеричная запись чисел','base-process-id':'Операционная система, процессы и пользователи','base-current-directory':'Терминал Linux и первые команды','first-net':'Как работает сеть от DNS до HTTP','base-working-set':'Сколько памяти нужно программе','base-persistence':'Что происходит при сохранении файла','signed':'Отрицательные числа в двоичной записи','endian':'Порядок байтов в заголовке','base-standard-error':'Потоки вывода и ошибки в терминале','linux-symbolic-link':'Как устроены каталоги и ссылки в Linux','net-tcp-ip-layers':'Уровни OSI и стек TCP/IP'}
for(const l of lessons)l.title=titles[l.id]||l.title
export const find=(id:string)=>lessons.find(x=>x.id===id)??workshops.find(x=>x.id===id)!
export const course=(id:string)=>courses.find(x=>x.id===id)!
export const units=(id:string)=>lessons.filter(x=>x.course===id)
export function next(id:string){const list=units(find(id).course);return list[list.findIndex(l=>l.id===id)+1]}
