cd "$(dirname "$0")"
for r in 1 2 3; do for v in plain current currentssr currentssrmax lean keep hostwrap; do [ -d dist/$v-ssr ] || continue; for k in statics dynamics; do echo "$(sysctl -n vm.loadavg | cut -d' ' -f2) $(node ssr-one.mjs $v $k)"; done; done; done
