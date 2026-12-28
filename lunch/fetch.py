"""밥플러스(카카오 채널)·쿡킹포유(네이버 플레이스 + 인스타) 오늘 점심 메뉴를 lunch/lunch.json에 모은다.
GitHub Actions가 평일 KST 09:45부터 5분마다 돌리고, 그날 메뉴를 받은 곳은 다시 가져오지 않는다.
실패해도 이전 데이터를 지우지 않는다."""
import json, re, datetime, urllib.request, pathlib

KST = datetime.timezone(datetime.timedelta(hours=9))
NOW = datetime.datetime.now(KST)
TODAY = NOW.date().isoformat()
OUT = pathlib.Path(__file__).with_name('lunch.json')
DBG = pathlib.Path(__file__).with_name('debug.txt')
UA_M = ('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 '
        '(KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1')
log = []

def get(url, headers=None):
    h = {'User-Agent': UA_M, 'Accept-Language': 'ko-KR,ko;q=0.9'}
    h.update(headers or {})
    with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=20) as r:
        return r.status, r.read().decode('utf-8', 'replace')

def walk(o):
    if isinstance(o, dict):
        yield o
        for v in o.values(): yield from walk(v)
    elif isinstance(o, list):
        for v in o: yield from walk(v)

def imgs_in(o, host):
    out = []
    for d in walk(o):
        for v in d.values():
            if isinstance(v, str) and host in v and re.search(r'\.(jpe?g|png|webp)|/dn/|type=', v):
                u = v if v.startswith('http') else 'https:' + v
                if u not in out: out.append(u)
    return out

def kakao(prev):
    src = {'name': '밥플러스', 'place': '마곡케이스퀘어점', 'link': 'https://pf.kakao.com/_xbSqDn/posts', 'posts': []}
    st, body = get('https://pf.kakao.com/rocket-web/web/profiles/_xbSqDn/posts',
                   {'Accept': 'application/json', 'Referer': 'https://pf.kakao.com/_xbSqDn/posts'})
    data = json.loads(body)
    items = data.get('items') or data.get('posts') or []
    log.append(f'kakao {st} items={len(items)}')
    for it in items:
        title = it.get('title') or ''
        ts = it.get('created_at') or it.get('published_at') or 0
        dt = datetime.datetime.fromtimestamp(ts / 1000, KST) if ts else None
        text = ' '.join(c.get('v', '') for c in it.get('contents', []) if isinstance(c, dict) and c.get('t') == 'text')
        pics = imgs_in(it.get('media') or it, 'kakaocdn.net')
        post = {'id': str(it.get('id', '')), 'title': title, 'text': text.strip(),
                'date': dt.isoformat(timespec='minutes') if dt else '', 'images': pics[:16],
                'url': f"https://pf.kakao.com/_xbSqDn/{it.get('id')}" if it.get('id') else src['link']}
        if '메뉴' in title and re.search(rf'(^|\D){NOW.month}/{NOW.day}(\D|$)', title):
            post['today'] = True
            if '석식' not in title: src['got'] = TODAY
        src['posts'].append(post)
    return src

def insta():
    """쿡킹포유 인스타(@cooking4u_magok) 최근 글. 인스타가 막으면 빈 목록."""
    try:
        st, body = get('https://i.instagram.com/api/v1/users/web_profile_info/?username=cooking4u_magok',
                       {'x-ig-app-id': '936619743392459', 'Accept': 'application/json',
                        'Referer': 'https://www.instagram.com/cooking4u_magok/'})
    except Exception as e:
        log.append(f'insta ERROR {e!r}'[:300]); return []
    try:
        user = json.loads(body)['data']['user']
        edges = user['edge_owner_to_timeline_media']['edges']
    except Exception as e:
        log.append(f'insta {st} parse ERROR {e!r} head=' + re.sub(r'\s+', ' ', body[:200])); return []
    log.append(f'insta {st} items={len(edges)}')
    out = []
    for e in edges[:8]:
        n = e.get('node', {})
        cap = ''
        ce = (n.get('edge_media_to_caption') or {}).get('edges') or []
        if ce: cap = (ce[0].get('node') or {}).get('text', '')
        ts = n.get('taken_at_timestamp') or 0
        dt = datetime.datetime.fromtimestamp(ts, KST) if ts else None
        kids = [(c.get('node') or {}).get('display_url') for c in ((n.get('edge_sidecar_to_children') or {}).get('edges') or [])]
        pics = [u for u in kids if u] or ([n['display_url']] if n.get('display_url') else [])
        first = cap.strip().split('\n')[0][:80] if cap.strip() else ''
        post = {'id': 'ig' + str(n.get('shortcode') or n.get('id') or ''), 'title': first, 'text': cap.strip()[:600],
                'date': dt.isoformat(timespec='minutes') if dt else '', 'images': pics[:12],
                'url': f"https://www.instagram.com/p/{n.get('shortcode')}/" if n.get('shortcode') else 'https://www.instagram.com/cooking4u_magok/'}
        if '메뉴' in cap and (re.search(rf'{NOW.month}월\s*{NOW.day}일', cap) or re.search(rf'(^|\D){NOW.month}\s*/\s*{NOW.day}(\D|$)', cap)):
            post['today'] = True
        out.append(post)
    return out

def naver(prev):
    src = {'name': '쿡킹포유', 'place': '', 'link': 'https://m.place.naver.com/restaurant/2004631119/feed', 'posts': []}
    st, body = get(src['link'], {'Referer': 'https://m.place.naver.com/', 'Accept': 'text/html'})
    log.append(f'naver {st} len={len(body)}')
    m = re.search(r'window\.__APOLLO_STATE__\s*=\s*(\{.*?\});\s*window\.', body, re.S)
    if not m:
        log.append('naver no APOLLO_STATE; head=' + re.sub(r'\s+', ' ', body[:300]))
        igt = [p for p in insta() if p.get('today')]
        if igt: src['posts'] = igt; src['got'] = TODAY
        return src
    state = json.loads(m.group(1))
    tn = {}
    for v in state.values():
        t = v.get('__typename', '?') if isinstance(v, dict) else '?'
        tn[t] = tn.get(t, 0) + 1
    log.append('naver typenames ' + json.dumps(tn, ensure_ascii=False)[:900])
    rq = state.get('ROOT_QUERY', {}) if isinstance(state.get('ROOT_QUERY'), dict) else {}
    log.append('naver rootq ' + ' | '.join(k[:160] for k in rq if 'eed' in k)[:1500])
    for k, v in state.items():
        if isinstance(v, dict) and v.get('__typename') == 'Feed':
            log.append('naver feed ' + k + ' ' + json.dumps({f: v.get(f) for f in ('title', 'createdString', 'isPinned', 'relativeCreated', 'period')}, ensure_ascii=False))
    for mm in re.finditer(r'https?://[^"\'\s]*(?:feed|graphql)[^"\'\s]{0,120}', body):
        log.append('naver url ' + mm.group(0)[:200])
        if sum(1 for l in log if l.startswith('naver url')) > 15: break
    for k, v in state.items():
        if not isinstance(v, dict) or k.startswith('ROOT_QUERY'): continue
        if 'Feed' in v.get('__typename', '') or 'feed' in k.lower():
            txt = ''
            for f in ('desc', 'description', 'content', 'contents', 'text', 'title'):
                if isinstance(v.get(f), str) and len(v[f]) > len(txt): txt = v[f]
            pics = imgs_in(v, 'pstatic.net')
            date = next((v[f] for f in ('createdString', 'createdAt', 'createdDate', 'date', 'writtenAt') if v.get(f)), '')
            if txt or pics:
                if not src['posts']: log.append('naver sample keys ' + ','.join(list(v)[:40]))
                post = {'id': str(v.get('feedId') or v.get('id') or k), 'title': (v.get('title') or '')[:80],
                        'text': txt.strip()[:600], 'date': str(date), 'images': pics[:12], 'url': src['link']}
                if str(date).startswith(TODAY.replace('-', '')) or re.search(rf'{NOW.month}월\s*{NOW.day}일', post['title'] + post['text']):
                    post['today'] = True
                src['posts'].append(post)
    ig = insta()
    igt = [p for p in ig if p.get('today')]
    if igt and not any(p.get('today') for p in src['posts']):
        src['posts'] = igt + src['posts']; log.append('쿡킹포유: 인스타에서 오늘 메뉴 받음')
    if any(p.get('today') for p in src['posts']):
        src['got'] = TODAY
    elif prev and prev.get('got'):
        src['got'] = prev['got']
    return src

old = json.loads(OUT.read_text()) if OUT.exists() else {'sources': []}
oldmap = {s['name']: s for s in old.get('sources', [])}
import os
if os.environ.get('GITHUB_EVENT_NAME') == 'push':  # 코드 바꿨을 때: 인스타 수집이 되는지 확인만
    _ig = insta(); print('\n'.join(log)); print([(p['date'], p['title'], p.get('today'), len(p['images'])) for p in _ig]); log.clear()
if NOW.weekday() < 5 and all(oldmap.get(n, {}).get('got') == TODAY for n in ('밥플러스', '쿡킹포유')):
    print('오늘 메뉴를 이미 다 받았어요. 건너뜀'); raise SystemExit
res = []
for fn, name in ((kakao, '밥플러스'), (naver, '쿡킹포유')):
    prev = oldmap.get(name)
    if prev and prev.get('got') == TODAY:
        res.append(prev); log.append(f'{name}: 오늘 이미 받음'); continue
    try:
        s = fn(prev)
    except Exception as e:
        log.append(f'{name} ERROR {e!r}'); s = None
    if s is None or not s['posts']:
        res.append(prev or {'name': name, 'link': (s or {}).get('link', ''), 'posts': []}); log.append(f'{name}: 이전 데이터 유지')
    else:
        if s.get('got') == TODAY: s['fetched'] = NOW.isoformat(timespec='minutes')
        elif prev and prev.get('fetched'): s['fetched'] = prev['fetched']
        res.append(s)
new = {'sources': res}
if json.dumps(new, sort_keys=True) != json.dumps({'sources': old.get('sources', [])}, sort_keys=True):
    new['updated'] = NOW.isoformat(timespec='minutes')
    OUT.write_text(json.dumps(new, ensure_ascii=False, indent=1))
DBG.write_text('\n'.join(log) + '\n')
print('\n'.join(log))
