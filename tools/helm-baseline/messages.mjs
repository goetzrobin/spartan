// What helm-baseline prints when it refuses or warns. Lists of entries follow as indented lines.

export const RESET = "pnpm helm-baseline --reset --from-npm '>=1.0.0 <2.0.0' && pnpm helm-baseline";

const details = (label, entries) => entries.map((entry) => `  ${label}: ${entry}`);

export const MESSAGES = {
	format: (list, found, expected) =>
		`helm-baseline: ${list} has digest format ${found}, not ${expected}. ` +
		'Digests of another format cannot be compared with the current templates. ' +
		`Fix: rebuild it with \`${RESET}\`.`,
	missing: (list, entries) =>
		[
			`helm-baseline: ${list} does not know ${entries.length} current helm file digest(s). ` +
				'The Helm copies health check cannot tell an unchanged copy of such a file from a changed one. ' +
				`Fix: run \`pnpm helm-baseline\` and commit \`${list}\`.`,
			...details('missing', entries),
		].join('\n'),
	removed: (list, base, entries) =>
		[
			`helm-baseline: ${entries.length} earlier entries of ${list} at ${base} are gone. ` +
				'Entries are only ever added, because users still have the files they describe. ' +
				`Fix: restore them with \`git checkout ${base} -- ${list}\` and run \`pnpm helm-baseline\`.`,
			...details('removed', entries),
		].join('\n'),
	baseUnreadable: (base) =>
		`helm-baseline: the git ref ${base} cannot be read. ` +
		'Without it the check cannot see entries that were removed. ' +
		`Fix: fetch it with \`git fetch --no-tags --depth=1 origin ${base}\`.`,
	formatChanged: (list, base, found, expected) =>
		`helm-baseline: warning: ${list} at ${base} has digest format ${found}, not ${expected}, so removed entries are not checked. ` +
		'A new digest format rebuilds the list from the releases. ' +
		`Fix: make sure the list was rebuilt with \`${RESET}\`.`,
	noPrettierConfig: (list) =>
		`helm-baseline: no prettier config applies to ${list}. ` +
		'Without it the list would be written in a format the repo does not use. ' +
		'Fix: restore the repo `.prettierrc`.',
};
