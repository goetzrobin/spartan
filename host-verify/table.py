import re,sys
for f in sys.argv[1:]:
    sec=None;t={};o=[]
    for l in open(f):
        m=re.match(r"(create|update|hydrate) (\w+) (\d+)",l)
        if m: sec=m.group(0);o.append(sec);continue
        m=re.match(r"(\w+)\s+sync\s+([\d.]+) \[([\d.-]+)\].*?total\s+([\d.]+)",l)
        if m and sec: ssr=re.search(r"ssr ([\d.]+)",l); t.setdefault(m.group(1),{})[sec]=(m.group(2),m.group(3),ssr and ssr.group(1))
        if l.startswith('load'): print(l.strip())
    for s in o: print(s.ljust(22),'  '.join(f"{v} {t[v][s][0]} [{t[v][s][1]}]"+(f" ssr{t[v][s][2]}" if t[v][s][2] else '') for v in t if s in t[v]))
