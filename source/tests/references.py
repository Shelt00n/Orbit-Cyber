import json
for case in json.load(open('.tmp/solutions.json',encoding='utf-8')):
    env={}
    exec(case['reference'],env)
    assert len(case['inputs'])==len(case['expected'])
    for rows,value in zip(case['inputs'],case['expected']):
        got=env['solve'](rows)
        assert got==value,(case['id'],rows,value,got)
        assert (lambda rows:None)(rows)!=value
print('Python reference cases OK')
