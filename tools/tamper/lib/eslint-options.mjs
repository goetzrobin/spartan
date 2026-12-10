/**
 * Rules whose options hold lists that can only add reports as they grow, and the names of those lists.
 *
 * - `overlay-shared-vocabulary` reports a union that spells out every member of any one vocabulary,
 *   each vocabulary on its own. Another vocabulary adds reports and takes none away; a vocabulary
 *   removed, or one whose name, import path, members or home changed, can let a union through.
 * - `overlay-core-owned` reports a declaration or an import from elsewhere of any name in `names`.
 *   Another name adds reports and takes none away. `home` exempts files and `formerHomes` replaces
 *   the per-name reports of an import, so a change to those (or to `importFrom`) is not judged here.
 */
const GROWING_LISTS = {
	'@nx/workspace-overlay-shared-vocabulary': ['vocabularies'],
	'@nx/workspace-overlay-core-owned': ['names'],
};

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

/** JSON with the keys of every object sorted, so the same value always reads the same. */
function canonical(value) {
	if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
	if (isObject(value)) {
		const keys = Object.keys(value).sort();
		return `{${keys.map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
	}
	return JSON.stringify(value) ?? 'undefined';
}

const sameKeys = (a, b) => canonical(Object.keys(a).sort()) === canonical(Object.keys(b).sort());

/**
 * Whether a rule's options changed in a way that could let through something the old options caught.
 * Only a change proven stricter is not: the same options, or, for a rule in `GROWING_LISTS`, one
 * options object whose other keys are unchanged and whose lists keep every old entry exactly.
 */
export function optionsWeakened(rule, from, to) {
	if (canonical(from) === canonical(to)) return false;
	const lists = GROWING_LISTS[rule];
	if (!lists || from.length !== 1 || to.length !== 1) return true;
	const [was, now] = [from[0], to[0]];
	if (!isObject(was) || !isObject(now) || !sameKeys(was, now)) return true;
	for (const key of Object.keys(was)) {
		if (!lists.includes(key)) {
			if (canonical(was[key]) !== canonical(now[key])) return true;
			continue;
		}
		if (!Array.isArray(was[key]) || !Array.isArray(now[key])) return true;
		const kept = new Set(now[key].map(canonical));
		if (!was[key].every((entry) => kept.has(canonical(entry)))) return true;
	}
	return false;
}
