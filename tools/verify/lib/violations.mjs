const MODES = { zone: 'with zone.js', zoneless: 'zoneless' };

const modeOf = (test) => test.mode ?? 'zone';
const placeOf = (test) => JSON.stringify([test.component, test.file, test.path, test.title]);
const countOf = (tests) => tests.reduce((total, test) => total + findingsOf(test).length, 0);
const sameList = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

function findingsOf(test) {
	return test.a11y.flatMap((check, index) =>
		check.violations.map((violation) => JSON.stringify([placeOf(test), index, check.context, violation.id])),
	);
}

function numberOf(tests) {
	const places = new Set(tests.map(placeOf)).size;
	const noun = tests.every((test) => test.component === '_pages') ? 'page' : 'test';
	return `${places} ${noun}${places === 1 ? '' : 's'}`;
}

/** A run holds each test once per change detection mode, so a sum over all tests counts a violation twice. */
export function violationsText(tests) {
	const checked = tests.filter((test) => test.a11y.length > 0);
	const found = checked.filter((test) => findingsOf(test).length > 0);
	if (found.length === 0) return '0';
	const where = `on ${numberOf(found)}`;
	const runs = Object.keys(MODES)
		.map((mode) => ({ mode, tests: checked.filter((test) => modeOf(test) === mode) }))
		.filter((run) => run.tests.length > 0);
	if (runs.length === 1) return `${countOf(runs[0].tests)} ${MODES[runs[0].mode]}, ${where}`;

	const [zone, zoneless] = runs.map((run) => new Set(run.tests.map(placeOf)));
	const once = checked.filter((test) => !zone.has(placeOf(test)) || !zoneless.has(placeOf(test)));
	const missing = once.length > 0 ? `; ${numberOf(once)} checked in one mode only` : '';
	const [first, second] = runs.map((run) => run.tests.flatMap(findingsOf));
	if (sameList(first, second)) return `${first.length} in each mode, ${where}${missing}`;
	return `${runs.map((run) => `${countOf(run.tests)} ${MODES[run.mode]}`).join(', ')}, ${where}${missing}`;
}
