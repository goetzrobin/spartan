const MODES = { zone: 'with zone.js', zoneless: 'zoneless' };

const modeOf = (test) => test.mode ?? 'zone';
const rulesOf = (test) => test.a11y.flatMap((check) => check.violations.map((violation) => violation.id)).sort();
const placeOf = (test) => JSON.stringify([test.component, test.file, test.path, test.title]);

function findingsOf(tests) {
	return tests
		.flatMap((test) => rulesOf(test).map((rule) => `${placeOf(test)} ${rule}`))
		.sort()
		.join('\n');
}

/** A run holds each test once per change detection mode, so a sum over all tests counts a violation twice. */
export function violationsText(tests) {
	const found = tests.filter((test) => rulesOf(test).length > 0);
	if (found.length === 0) return '0';
	const places = new Set(found.map(placeOf)).size;
	const noun = found.every((test) => test.component === '_pages') ? 'page' : 'test';
	const where = `on ${places} ${noun}${places === 1 ? '' : 's'}`;
	const runs = Object.keys(MODES)
		.map((mode) => ({ mode, tests: tests.filter((test) => modeOf(test) === mode && test.a11y.length > 0) }))
		.filter((run) => run.tests.length > 0);
	const count = (run) => run.tests.reduce((total, test) => total + rulesOf(test).length, 0);
	if (runs.length === 2 && findingsOf(runs[0].tests) === findingsOf(runs[1].tests)) {
		return `${count(runs[0])} in each mode, ${where}`;
	}
	return `${runs.map((run) => `${count(run)} ${MODES[run.mode]}`).join(', ')}, ${where}`;
}
