# Windows counterpart of native/worker.c. The host starts this script with the
# bundled CPython inside an AppContainer (no network, no access to user files)
# and a Job Object (CPU time, memory and process-count limits). Modules are
# loaded first, the student's request is read from stdin only afterwards.
import sys,json,io,traceback,collections,re,math,itertools,functools,datetime,ipaddress,statistics,operator,string,heapq,bisect,decimal,csv,random,base64,hashlib,struct,typing,dataclasses,enum,copy,uuid,urllib.parse,html,os,builtins
def check():
    request=json.loads(sys.stdin.buffer.read(131072))
    output=[]
    class Log(io.StringIO):
        def write(self,s):
            if self.tell()+len(s)>2500: raise ValueError('Превышен предел вывода в 2500 знаков')
            return super().write(s)
    for rows in request['inputs']:
        sys.stdout=sys.stderr=log=Log()
        scope={'__name__':'__main__'}
        try:
            exec(compile(request['code'],'<решение>','exec'),scope)
            value=scope['solve'](rows)
            json.dumps(value,allow_nan=False)
            output.append(dict(value=value,log=log.getvalue()))
        except BaseException as e:
            info=traceback.extract_tb(e.__traceback__)
            own=[f.lineno for f in info if f.filename=='<решение>']
            line=e.lineno if isinstance(e,SyntaxError) and e.filename=='<решение>' else (own[-1] if own else None)
            msg=('Строка '+str(line)+' · ' if line else '')+type(e).__name__+': '+str(e)[:600]
            if isinstance(e,KeyError) and 'solve' not in scope: msg='Определи функцию solve(rows)'
            output.append(dict(error=msg,log=log.getvalue()))
    sys.__stdout__.write(json.dumps(output,ensure_ascii=False))
    sys.__stdout__.flush()
check()
