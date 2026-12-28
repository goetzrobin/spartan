// What the ratchet prints when it refuses. Lists of findings follow as indented lines.

const details = (lines) => lines.map((line) => `  ${line}`);

export function describeEntry(entry) {
	return `${entry.section} ${entry.metric} [${entry.library}]: baseline ${entry.baseline}, current ${entry.current}`;
}

export const MESSAGES = {
	unparsed: (verb, places) =>
		[
			`ratchet: ESLint could not ${verb} ${places.length} place(s). ` +
				'A file that does not parse cannot be counted, so its counts would be wrong. ' +
				'Fix: correct the syntax error at each place below, then run `pnpm ratchet` again.',
			...details(places),
		].join('\n'),
	ngc: (library, reason, output) =>
		[
			`ratchet: ngc for ${library} ended abnormally without error lines (${reason}). ` +
				'Without error lines the type count of the library would be wrong. ' +
				`Fix: run \`node_modules/.bin/ngc -p libs/${library}/tsconfig.lib.json --noEmit\` and fix what stops it.`,
			...details(output),
		].join('\n'),
	ownProcess: (section, reason, output) =>
		[
			`ratchet: the ${section} count ended abnormally in its own process (${reason}). ` +
				'Without its result the count of the section is not known. ' +
				`Fix: run \`pnpm ratchet --only ${section}\` and fix what stops it.`,
			...details(output),
		].join('\n'),
	style: (found, expected) =>
		`ratchet: shadcn-classes.json is for style "${found}", not "${expected}". ` +
		'Classes of another style cannot be compared with the registry. ' +
		'Fix: regenerate it with `node tools/ratchet/shadcn-snapshot.mjs --from <shadcn-ui checkout>`.',
	unknownSection: (name, known) =>
		`ratchet: unknown section "${name}". ` +
		'The ratchet counts only its own sections. ' +
		`Fix: run \`pnpm ratchet --only <section>\` with one of ${known.join(', ')}.`,
	raised: (entries) =>
		[
			`ratchet: ${entries.length} count(s) went above the baseline. ` +
				'Counts may only go down. ' +
				'Fix: fix the new findings, which `pnpm ratchet --report` lists.',
			...details(entries.map(describeEntry)),
		].join('\n'),
	absent: (entries) =>
		[
			`ratchet: ${entries.length} count(s) have no baseline. ` +
				'A count without a baseline cannot be held down. ' +
				'Fix: run `pnpm ratchet --update` and commit `tools/ratchet/baseline.json`.',
			...details(
				entries.map((entry) => `${entry.section} ${entry.metric} [${entry.library}]: current ${entry.current}`),
			),
		].join('\n'),
	snapshotUsage: () =>
		'shadcn-snapshot: no shadcn-ui checkout is given. ' +
		'The snapshot is read from a local checkout of shadcn-ui/ui. ' +
		'Fix: run `node tools/ratchet/shadcn-snapshot.mjs --from <path to a shadcn-ui/ui checkout>`.',
	snapshotCommit: (checkout, stderr) =>
		`shadcn-snapshot: cannot read the commit of ${checkout} (${stderr}). ` +
		'The snapshot records the commit it was taken from. ' +
		`Fix: point \`--from\` at a git checkout of shadcn-ui/ui, not ${checkout}.`,
};
