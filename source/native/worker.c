#include <Python.h>
#include <sys/resource.h>
#include <sandbox.h>
#include <unistd.h>
#include <mach-o/dyld.h>
#include <libgen.h>
#include <limits.h>
#include <pthread.h>
#include <mach/mach.h>
#define MEMORY_LIMIT (512ull*1024*1024)
// macOS does not enforce RLIMIT_DATA for large allocations, so a watchdog
// thread stops the runner once its memory footprint exceeds the limit.
static void *watch_memory(void *unused) {
    (void)unused;
    for(;;){
        task_vm_info_data_t info; mach_msg_type_number_t n=TASK_VM_INFO_COUNT;
        if(task_info(mach_task_self(),TASK_VM_INFO,(task_info_t)&info,&n)==KERN_SUCCESS && info.phys_footprint>MEMORY_LIMIT) _exit(9);
        usleep(10000);
    }
    return NULL;
}
// Only the two standard pipes cross the process boundary. Load the runtime
// before locking, read the student's request only after sandbox_init succeeds.
int main(void) {
    char bin[PATH_MAX],root[PATH_MAX],path[PATH_MAX]; uint32_t n=sizeof(bin);
    if (_NSGetExecutablePath(bin,&n) || !realpath(bin,root)) return 1;
    char *dir=dirname(root);
    PyConfig c; PyConfig_InitIsolatedConfig(&c);
    c.write_bytecode=0; c.site_import=0; c.use_environment=0;
    c.module_search_paths_set=1;c.install_signal_handlers=0;
    const char *libs[]={"../Resources/python.zip","../Frameworks/modules"};
    for(int i=0;i<2;i++){
        snprintf(path,sizeof(path),"%s/%s",dir,libs[i]);
        wchar_t *p=Py_DecodeLocale(path,NULL);
        if(!p || PyStatus_Exception(PyWideStringList_Append(&c.module_search_paths,p))) return 2;
        PyMem_RawFree(p);
    }
    if(PyStatus_Exception(PyConfig_SetString(&c,&c.stdio_encoding,L"utf-8"))) return 3;
    PyStatus status=Py_InitializeFromConfig(&c); PyConfig_Clear(&c);
    if(PyStatus_Exception(status)){fprintf(stderr,"%s",status.err_msg);return 4;}
    if(PyRun_SimpleString("import sys,json,io,traceback,collections,re,math,itertools,functools,datetime,ipaddress,statistics,operator,string,heapq,bisect,decimal,csv,random,base64,hashlib,struct,typing,dataclasses,enum,copy,uuid,urllib.parse,html,os,builtins\n")) return 5;
    struct rlimit cpu={3,3},core={0,0},files={32,32},mem={512*1024*1024,512*1024*1024};
    setrlimit(RLIMIT_CPU,&cpu);setrlimit(RLIMIT_CORE,&core);setrlimit(RLIMIT_NOFILE,&files);
    setrlimit(RLIMIT_DATA,&mem);
    pthread_t watchdog;
    if(pthread_create(&watchdog,NULL,watch_memory,NULL)!=0) return 8;
    char *err=NULL;
    if(sandbox_init("(version 1)(deny default (with no-log))(allow sysctl-read)",0,&err)!=0){
        fprintf(stderr,"Изоляция macOS недоступна. Запуск остановлен."); return 71;
    }
    alarm(5);
    int result=PyRun_SimpleString(
    "def check():\n"
    "    request=json.loads(sys.stdin.buffer.read(131072))\n"
    "    output=[]\n"
    "    class Log(io.StringIO):\n"
    "        def write(self,s):\n"
    "            if self.tell()+len(s)>2500: raise ValueError('Превышен предел вывода в 2500 знаков')\n"
    "            return super().write(s)\n"
    "    for rows in request['inputs']:\n"
    "        sys.stdout=sys.stderr=log=Log()\n"
    "        scope={'__name__':'__main__'}\n"
    "        try:\n"
    "            exec(compile(request['code'],'<решение>','exec'),scope)\n"
    "            value=scope['solve'](rows)\n"
    "            json.dumps(value,allow_nan=False)\n"
    "            output.append(dict(value=value,log=log.getvalue()))\n"
    "        except BaseException as e:\n"
    "            info=traceback.extract_tb(e.__traceback__)\n"
    "            own=[f.lineno for f in info if f.filename=='<решение>']\n"
    "            line=e.lineno if isinstance(e,SyntaxError) and e.filename=='<решение>' else (own[-1] if own else None)\n"
    "            msg=('Строка '+str(line)+' · ' if line else '')+type(e).__name__+': '+str(e)[:600]\n"
    "            if isinstance(e,KeyError) and 'solve' not in scope: msg='Определи функцию solve(rows)'\n"
    "            output.append(dict(error=msg,log=log.getvalue()))\n"
    "    sys.__stdout__.write(json.dumps(output,ensure_ascii=False))\n"
    "    sys.__stdout__.flush()\n"
    "check()\n");
    _exit(result?6:0);
}
