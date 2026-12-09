#!/usr/bin/env node
/**
 * Adds the helm files this CLI generates to the list of helm files spartan has released.
 *
 *   node tools/helm-baseline/helm-baseline.mjs           add the current templates to the list
 *   node tools/helm-baseline/helm-baseline.mjs --check   exit 1 when a current template is missing
 *   node tools/helm-baseline/helm-baseline.mjs --from <dir>   add the templates of a published CLI
 *
 * `--from` takes the folder of an unpacked `@spartan-ng/cli` package (`npm pack @spartan-ng/cli@1.9.0`,
 * then `tar xzf`): its templates are rendered with its own style sheets, or with none (`unstyled`) when
 * that release had no styles. Only the templates are read; nothing of the package is run.
 *
 * The list is `libs/cli/src/generators/healthcheck/helm/released-helm-files.json`: for every file of
 * every helm library (`accordion/lib/hlm-accordion.ts`), the digests of what the `ui` generator writes
 * for it in each style, with the styles that give each digest. The `Helm copies` health check reads it
 * to tell an unchanged copy, which it may replace, from one the user changed, for a workspace whose
 * components.json does not record what was generated. Entries are only ever added: a digest of an
 * earlier release stays, so copies of it are still recognised. Run it before the templates of a release
 * are replaced, and again after, so both are known.
 */
import { createJiti } from 'jiti';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import prettier from 'prettier';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const LIST = 'libs/cli/src/generators/healthcheck/helm/released-helm-files.json';
const LIBS = 'libs/cli/src/generators/ui/libs';
const STYLES_DIR = 'libs/registry/src/styles';

const jiti = createJiti(import.meta.url);
const { helmLibraryNames, loadStyleMap, renderHelmLibrary } = await jiti.import(
	path.join(ROOT, 'libs/cli/src/generators/base/lib/render-helm.ts'),
);
const { helmDigest } = await jiti.import(path.join(ROOT, 'libs/cli/src/utils/helm-files.ts'));
const { STYLES } = await jiti.import(path.join(ROOT, 'libs/cli/src/utils/supported-styles.ts'));

const ALIAS = '@spartan-ng/helm';

/** `{ file: { digest: styles } }` of the templates in `libsDir`, with the style sheets in `stylesDir`. */
async function renderedFiles(libsDir, stylesDir) {
	const files = {};
	const styled = STYLES.some((style) => existsSync(path.join(stylesDir, `style-${style}.css`)));
	for (const name of (await helmLibraryNames(libsDir)).sort()) {
		for (const style of styled ? STYLES : ['unstyled']) {
			const styleMap = styled ? await loadStyleMap(style, stylesDir) : {};
			const rendered = await renderHelmLibrary(name, ALIAS, styleMap, libsDir);
			for (const [file, content] of Object.entries(rendered)) {
				const digest = helmDigest(content, ALIAS);
				const digests = (files[`${name}/${file}`] ??= {});
				(digests[digest] ??= []).push(style);
			}
		}
	}
	return files;
}

const sortObject = (object) => Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)));

const listPath = path.join(ROOT, LIST);
const list = JSON.parse(readFileSync(listPath, 'utf-8'));
const fromIndex = process.argv.indexOf('--from');
const from = fromIndex === -1 ? null : path.resolve(process.argv[fromIndex + 1]);
const current = from
	? await renderedFiles(path.join(from, 'src/generators/ui/libs'), path.join(from, 'src/generators/ui'))
	: await renderedFiles(path.join(ROOT, LIBS), path.join(ROOT, STYLES_DIR));

if (process.argv.includes('--check')) {
	const missing = Object.entries(current).flatMap(([file, digests]) =>
		Object.keys(digests)
			.filter((digest) => !list.files[file]?.[digest])
			.map((digest) => `${file} ${digest}`),
	);
	if (missing.length > 0) {
		console.error(`${LIST} does not know ${missing.length} current helm file(s), run pnpm helm-baseline:`);
		for (const entry of missing.slice(0, 20)) console.error(`  ${entry}`);
		process.exit(1);
	}
	console.log(`${LIST} knows every current helm file.`);
} else {
	const files = { ...list.files };
	for (const [file, digests] of Object.entries(current)) {
		const known = { ...files[file] };
		for (const [digest, styles] of Object.entries(digests)) {
			known[digest] = [...new Set([...(known[digest] ?? []), ...styles])].sort();
		}
		files[file] = sortObject(known);
	}
	const source = from
		? `@spartan-ng/cli@${JSON.parse(readFileSync(path.join(from, 'package.json'), 'utf-8')).version}`
		: `templates of @spartan-ng/cli@${JSON.parse(readFileSync(path.join(ROOT, 'libs/cli/package.json'), 'utf-8')).version} in the repository`;
	const sources = [...new Set([...(list.sources ?? []), source])];
	const json = JSON.stringify({ description: list.description, sources, files: sortObject(files) });
	const options = (await prettier.resolveConfig(listPath)) ?? {};
	writeFileSync(listPath, await prettier.format(json, { ...options, filepath: listPath }));
	console.log(`Wrote ${LIST}.`);
}
