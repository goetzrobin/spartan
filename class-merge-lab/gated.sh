# waits for load < 20 before each part, at most 25 minutes in all
end=$((SECONDS+1500)); gate() { while [ $(sysctl -n vm.loadavg | cut -d' ' -f2 | cut -d. -f1) -ge 20 ] && [ $SECONDS -lt $end ]; do sleep 5; done; echo "load $(sysctl -n vm.loadavg)"; }
cd "$(dirname "$0")/../host-verify"; gate > ssr-own-process.txt; zsh ssr-bench.sh >> ssr-own-process.txt 2>&1
cd ../class-merge-lab; gate > docs-time-eq.txt; V=eq-issueday,eq-current,eq-lean,eq-keep P=/components/date-picker,/components/button PROFILE=1 node docs-bench.mjs time 7 4 >> docs-time-eq.txt 2>&1
