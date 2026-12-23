const MODES = { zone: 'with zone.js', zoneless: 'zoneless' };

function countOf(tests) {
	return tests.reduce((total, test) => total + test.a11y.reduce((sum, check) => sum + check.violations.length, 0), 0);
}

/** A run holds each test once per change detection mode, so a sum over all tests counts a violation twice. */
export function violationsText(tests) {
	const modes = Object.keys(MODES).filter((mode) => tests.some((test) => (test.mode ?? 'zone') === mode));
	const counts = modes.map((mode) => countOf(tests.filter((test) => (test.mode ?? 'zone') === mode)));
	if (counts.every((count) => count === 0)) return '0';
	const found = tests.filter((test) => countOf([test]) > 0);
	const places = new Set(found.map((test) => [test.component, ...test.path, test.title].join(' › '))).size;
	const noun = found.every((test) => test.component === '_pages') ? 'page' : 'test';
	const where = `on ${places} ${noun}${places === 1 ? '' : 's'}`;
	if (modes.length === 1) return `${counts[0]} ${where}`;
	if (counts[0] === counts[1]) return `${counts[0]} in each mode, ${where}`;
	return `${modes.map((mode, index) => `${counts[index]} ${MODES[mode]}`).join(', ')}, ${where}`;
}
