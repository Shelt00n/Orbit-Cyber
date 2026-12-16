import {Source} from '../src/model'
import sourceData from './sources.json'
const refs=sourceData as Record<string,string[]>
const groups:Record<string,string>={
git:'gh gi',ps:'px',sql:'sqlg sqln',cpp:'cpp2 cpp3',linux:'shelllinux umask sys',windows:'w',ad:'a',net:'ar v6 udp net2',http:'h2 h3 tls',route:'nat',web:'httpcache cl',input:'cl sql2 access',session:'csrf access',api:'owapi ssrf',crypto:'hm gcm',pki:'rfcid tls',pass:'sig',sensors:'wi',agent:'logs',report:'scope',audit:'ntm',avail:'dnssec',wifi:'wifi2',vendor:'aws az',kube:'sp nt',supply:'ssi',kerb:'ldap a',oidc:'oidc2 auth',mfa:'authn',hardware:'secboot',mobile:'m2 tpm tp',privacy:'ai owllm tt',intel:'detection',cia:'ntm access',siem:'ir',blue:'cia',behavior:'forensic',rules:'siem',scope:'ntm',client:'tt cl'}
const special:Record<string,string>={'CPU time':'process psinfo','Working set':'meminfo','Persistence':'fsync','Current directory':'linux grep hier','Process ID':'process psinfo','Standard error':'stdio','Symbolic link':'hier linux','WannaCry':'wan','NHS continuity':'wan','Equifax':'eq','SolarWinds':'cases','CloudTrail management':'aws','CloudTrail data':'aws','Azure scope':'az','Azure assignment':'az','iOS Keychain':'tp','Secure Boot':'secboot','Measured boot':'secboot','ARP':'ar','TLS handshake':'tls','Post-quantum signatures':'sig','Output encoding':'cl','Parameterized query':'sql2','LDAP search base':'ldap','Passkey':'authn','Precision':'detection','Recall':'detection'}
export function sourcesFor(course:string,term:string):Source[]{
 const names=special[term]||([course,groups[course]].filter(Boolean).join(' '))
 return names.split(' ').map(n=>refs[n] as Source)
}
