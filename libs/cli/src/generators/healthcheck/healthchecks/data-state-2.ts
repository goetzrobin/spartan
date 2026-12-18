import { readJson, type Tree, visitNotIgnoredFiles } from '@nx/devkit';
import { basename } from 'node:path';
import * as semver from 'semver';
import { ownedHelmCopies } from '../../../utils/helm-files';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import { lineOf } from '../utils/template-tags';

export interface DataStateFinding {
	line: number;
	found: string;
}

const DATA_STATE = /data-\[state[=\]]|\[\s*data-state\b/g;
const SCANNED = ['.ts', '.html', '.css', '.scss'];

/** Lists every Tailwind `data-[state=...]` variant and every `[data-state...]` attribute selector in a file. */
export function findDataStateUses(text: string): DataStateFinding[] {
	return [...text.matchAll(DATA_STATE)].map((match) => {
		const start = match.index;
		const rest = text.slice(start);
		const end = rest.startsWith('[') ? rest.indexOf(']') + 1 : rest.search(/[\s"'`,;{)]|$/);
		return { line: lineOf(text, start), found: rest.slice(0, Math.max(end, match[0].length)) };
	});
}

export function describeDataStateFinding(file: string, finding: DataStateFinding): string {
	return (
		`${file}:${finding.line} ${finding.found} reads data-state. ` +
		'Accordion, collapsible, checkbox, switch, radio group, toggle, toggle group, tabs and progress set no data-state in 2.0, as Base UI. ' +
		'Fix: `use the attribute of the data-state row in the migration guide, for example data-open: for data-[state=open]: and [data-checked] for [data-state=checked]`.'
	);
}

function scanned(tree: Tree): (file: string) => boolean {
	const owned = ownedHelmCopies(tree);
	return (file) =>
		SCANNED.some((extension) => file.endsWith(extension)) && !basename(file).startsWith('hlm-') && !owned(file);
}

function skipReason(tree: Tree): string | null {
	if (!tree.exists('package.json')) return 'No package.json found.';
	const packageJson = readJson(tree, 'package.json');
	const range = { ...packageJson.dependencies, ...packageJson.devDependencies }['@spartan-ng/brain'];
	const version = typeof range === 'string' && semver.validRange(range) ? semver.minVersion(range) : null;
	if (!version) return 'Could not read the @spartan-ng/brain version from package.json.';
	return version.major < 2 ? 'Runs once @spartan-ng/brain is 2.0 or later.' : null;
}

export const dataState2Healthcheck: Healthcheck = {
	name: 'data-state 2.0',
	detect(tree, failure, skip) {
		const reason = skipReason(tree);
		if (reason) return skip(reason);

		const isScanned = scanned(tree);
		visitNotIgnoredFiles(tree, '/', (file) => {
			const contents = isScanned(file) ? tree.read(file, 'utf-8') : null;
			if (!contents || !contents.includes('state')) return;
			for (const finding of findDataStateUses(contents)) {
				failure(describeDataStateFinding(file, finding), HealthcheckSeverity.Warning, false);
			}
		});
	},
};
