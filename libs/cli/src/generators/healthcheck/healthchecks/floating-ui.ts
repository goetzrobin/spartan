import { addDependenciesToPackageJson, readJson, type Tree, visitNotIgnoredFiles } from '@nx/devkit';
import type { PackageJson } from 'nx/src/utils/package-json';
import { BRAIN_WITH_FLOATING_UI, FLOATING_UI, HELM_WITH_FLOATING_UI } from '../../base/lib/floating-ui';
import { FLOATING_UI_VERSION } from '../../base/versions';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import { isRewriteReleased } from '../utils/rewrite-files';

function isDeclared(tree: Tree): boolean {
	const { dependencies, devDependencies, peerDependencies, optionalDependencies } = readJson<PackageJson>(
		tree,
		'package.json',
	);
	return [dependencies, devDependencies, peerDependencies, optionalDependencies].some(
		(packages) => packages !== undefined && FLOATING_UI in packages,
	);
}

/** The first import of a 2.x library that needs floating-ui. Before brain 2.0 those have a `-next` entry point. */
function findImport(tree: Tree, importAlias: string): { file: string; library: string } | null {
	const suffix = isRewriteReleased(tree) ? '' : '-next';
	const libraries = [
		...BRAIN_WITH_FLOATING_UI.map((name) => `@spartan-ng/brain/${name}${suffix}`),
		...HELM_WITH_FLOATING_UI.map((name) => `${importAlias}/${name}${suffix}`),
	];
	let found: { file: string; library: string } | null = null;
	visitNotIgnoredFiles(tree, '/', (file) => {
		if (found !== null || !file.endsWith('.ts')) return;
		const contents = tree.read(file, 'utf-8') ?? '';
		const library = libraries.find((name) => contents.includes(`'${name}'`) || contents.includes(`"${name}"`));
		if (library !== undefined) found = { file, library };
	});
	return found;
}

export const floatingUiHealthcheck: Healthcheck = {
	name: 'Floating UI',
	detect(tree, failure, skip, { importAlias }) {
		if (!tree.exists('package.json')) {
			skip('No package.json found.');
			return;
		}
		if (isDeclared(tree)) return;
		const found = findImport(tree, importAlias);
		if (found === null) return;
		failure(
			`${found.file} imports ${found.library}, and package.json has no ${FLOATING_UI}. The 2.0 popups are placed with it, and the build fails without it. Fix: run \`npm install ${FLOATING_UI}@${FLOATING_UI_VERSION}\`, or accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.`,
			HealthcheckSeverity.Error,
			true,
		);
	},
	fix(tree) {
		addDependenciesToPackageJson(tree, { [FLOATING_UI]: FLOATING_UI_VERSION }, {});
		return true;
	},
	prompt: `Would you like to add ${FLOATING_UI}, which places the 2.0 popups?`,
};
