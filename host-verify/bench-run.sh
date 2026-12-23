cd "$(dirname "$0")"
node build.mjs packed plainkeep plainpacked keep keepnoshare keepsuppress mixed packednoprovider | grep ^built
node build-cases.mjs packed keep mixed packednoprovider >/dev/null 2>&1; node cases.mjs packed keep mixed packednoprovider > cases-packed.txt
uptime; OUT=results-final.json node bench.mjs 9 1000,10000 plain,current,lean,hostpatch,hostwrap,keep,mixed,packed > bench-final.txt 2>&1
uptime; OUT=results-abl.json node bench.mjs 9 10000 plain,plainpatch,plainwrap,plainderive,plainkeep,plainpacked,keep,keeppatch,keepderive,keepnoshare,keepsuppress,keepinject,hostwrap,hostderive > bench-abl.txt 2>&1
uptime
