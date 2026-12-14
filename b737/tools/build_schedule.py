import json,re,sys
raw=json.load(open(sys.argv[1]))['events']
M=[(r'^Automatic flight','af'),(r'^Flight instruments','fi'),(r'^Flight management','fm'),(r'^Engines','eng'),(r'^Hydraulics','hyd'),
(r'^Electrical','el'),(r'^Fire protection','fire'),(r'^Airplane general','ag'),(r'^Air system','air'),(r'^Anti-ice','ai'),
(r'^Communications','com km'),(r'^Flight controls','fc'),(r'^Fuel','fuel'),(r'^Landing gear','lg'),(r'NG / MAX Difference|^Aircraft difference','diff'),
(r'^CAT-I','cat'),(r'^MEL$','mel'),(r'^MEL, PERFORMANCE','mel diff'),(r'^Non-normal procedures','qa qb qc'),(r'^기타과목','sim'),
(r'^PAR','par'),(r'^UPRT','up'),(r'TCAS','tc'),(r'^Warning systems','ws'),
(r'Performance & Dispatch \(1/3\)','p1'),(r'Performance & Dispatch \(2/3\)','p2 p3'),(r'Weight & Balance','wb'),
(r'^특수항법|RVSM','sn'),(r'^EDTO','ed')]
def keys(t):
    out=[]
    for p,k in M:
        if re.search(p,t,re.I): out+=k.split()
    return out
ev=[]
for e in raw:
    t=e['summary'].strip(); s=e['start']; en=e['end']
    if 'dateTime' in s: d=s['dateTime'][:10]; st=s['dateTime'][11:16]; et=en['dateTime'][11:16]
    else: d=s['date']; st=et=''
    k=keys(t)
    if t.startswith('FTD실습'):
        lines=(e.get('description') or '').split('\n')
        subj=next((l for l in lines if '/' in l and '강사' not in l),'')
        for x in subj.split('/'): k+=keys(x.strip())
        t=re.sub(r'\s*·\s*([A-D])조',r' (\1조)',t)
        if subj: t+=' — '+subj.strip()
    item={'d':d,'s':st,'e':et,'t':t}
    if k: item['k']=list(dict.fromkeys(k))
    ev.append(item)
json.dump(ev,open(sys.argv[2],'w'),ensure_ascii=False,indent=0)
print(len(ev),'events')
