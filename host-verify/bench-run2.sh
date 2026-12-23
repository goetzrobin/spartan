cd "$(dirname "$0")"
node build.mjs keep keepderive keeppatch keeprestore keepnosup keepnocache mixed packed hostclass currentspread currentpair | grep ^built
node build-cases.mjs packed keep mixed keepnocache hostclass currentspread currentpair >/dev/null 2>&1; node cases.mjs packed keep mixed keepnocache hostclass currentspread currentpair > cases-packed.txt
node brk-build.mjs classes,keep,mixed,packed,host,hostfix > /dev/null 2>&1; node brk.mjs > brk.txt 2>&1
uptime; OUT=results-final2.json node bench.mjs 9 1000,10000 plain,current,lean,hostwrap,keep,mixed,packed,hostclass > bench-final2.txt 2>&1
uptime; OUT=results-abl2.json node bench.mjs 9 10000 current,currentspread,currentpair,keep,keepnocache,keeprestore,keepnosup,keeppatch,keepderive > bench-abl2.txt 2>&1
uptime
