#!/usr/bin/env node
/**
 * Keeps the list of helm files spartan has generated, which the `Helm copies` health check reads to
 * tell an unchanged copy (it may replace it) from one the user changed, in a workspace whose
 * components.json does not record what was generated.
 *
 *   node tools/helm-baseline/helm-baseline.mjs                      add the current templates
 *   node tools/helm-baseline/helm-baseline.mjs --from <dir>         add an unpacked @spartan-ng/cli
 *   node tools/helm-baseline/helm-baseline.mjs --from-npm <range>   add every release in the range,
 *                                                                   packed fresh from npm
 *   node tools/helm-baseline/helm-baseline.mjs --reset ...          start from an empty list
 *   node tools/helm-baseline/helm-baseline.mjs --check [--base <git ref>]
 *
 * The list is `libs/cli/src/generators/healthcheck/helm/released-helm-files.json`: for every file of
 * every helm library (`accordion/lib/hlm-accordion.ts`), the digests of what the `ui` generator writes
 * for it in each style, with the styles that give each digest, and of the template itself (`unstyled`). A release is rendered with its own
 * templates and style sheets; only they are read, nothing of the package is run.
 *
 * Entries are only ever added. `--reset` is for a new digest format (`HELM_DIGEST_FORMAT`): the list
 * is rebuilt, reproducibly, with
 *
 *   pnpm helm-baseline --reset --from-npm '>=1.0.0 <2.0.0' && pnpm helm-baseline
 *
 * `--check` fails when the list is of another digest format, when a current template is missing, or,
 * with `--base`, when an entry of the list at that git ref is gone (unless the format changed).
 */
import { createJiti } from 'jiti';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import prettier from 'prettier';
import semver from 'semver';
import { MESSAGES } from './messages.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const LIST = 'libs/cli/src/generators/healthcheck/helm/released-helm-files.json';
const LIBS = 'libs/cli/src/generators/ui/libs';
const STYLES_DIR = 'libs/registry/src/styles';
const DESCRIPTION =
	'Digests of the helm files spartan has generated: the templates of the released CLIs and of this ' +
	'repository. Written by tools/helm-baseline/helm-baseline.mjs; entries are only ever added.';

const jiti = createJiti(import.meta.url);
const { helmLibraryNames, helmTemplatePaths, loadStyleMap, renderHelmLibrary } = await jiti.import(
	path.join(ROOT, 'libs/cli/src/generators/base/lib/render-helm.ts'),
);
const { helmDigest, HELM_DIGEST_FORMAT } = await jiti.import(path.join(ROOT, 'libs/cli/src/utils/helm-files.ts'));
const { STYLES } = await jiti.import(path.join(ROOT, 'libs/cli/src/utils/supported-styles.ts'));

const ALIAS = '@spartan-ng/helm';
const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);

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
		// 1.x wrote some copies without a style: the template with its placeholders, only the alias filled in
		if (!styled) continue;
		for (const file of await helmTemplatePaths(name, libsDir)) {
			const template = readFileSync(path.join(libsDir, name, 'files', `${file}.template`), 'utf-8');
			const digest = helmDigest(template.replaceAll('<%- importAlias %>', ALIAS), ALIAS);
			((files[`${name}/${file}`] ??= {})[digest] ??= []).push('unstyled');
		}
	}
	return files;
}

const renderPackage = (dir) =>
	renderedFiles(path.join(dir, 'src/generators/ui/libs'), path.join(dir, 'src/generators/ui'));

/** Packs each stable release of the CLI in the range from npm into a new folder and renders it. */
async function* npmReleases(range) {
	const versions = JSON.parse(
		execFileSync('npm', ['view', '@spartan-ng/cli', 'versions', '--json'], { encoding: 'utf-8' }),
	).filter((version) => semver.prerelease(version) === null && semver.satisfies(version, range));
	for (const version of versions.sort(semver.compare)) {
		const dir = mkdtempSync(path.join(tmpdir(), `spartan-cli-${version}-`));
		try {
			const tarball = execFileSync('npm', ['pack', `@spartan-ng/cli@${version}`, '--pack-destination', dir], {
				encoding: 'utf-8',
			})
				.trim()
				.split('\n')
				.at(-1);
			execFileSync('tar', ['xzf', path.join(dir, tarball), '-C', dir]);
			yield { source: `@spartan-ng/cli@${version}`, files: await renderPackage(path.join(dir, 'package')) };
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	}
}

async function* sources() {
	const from = option('--from');
	const range = option('--from-npm');
	if (from) {
		const version = JSON.parse(readFileSync(path.join(from, 'package.json'), 'utf-8')).version;
		yield { source: `@spartan-ng/cli@${version}`, files: await renderPackage(path.resolve(from)) };
	} else if (range) {
		yield* npmReleases(range);
	} else {
		const version = JSON.parse(readFileSync(path.join(ROOT, 'libs/cli/package.json'), 'utf-8')).version;
		yield {
			source: `templates of @spartan-ng/cli@${version} in the repository`,
			files: await renderedFiles(path.join(ROOT, LIBS), path.join(ROOT, STYLES_DIR)),
		};
	}
}

const sortObject = (object) => Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)));
const entries = (files) =>
	Object.entries(files).flatMap(([file, digests]) =>
		Object.entries(digests).flatMap(([digest, styles]) => styles.map((style) => `${file} ${digest} ${style}`)),
	);

const listPath = path.join(ROOT, LIST);
const empty = { format: HELM_DIGEST_FORMAT, sources: [], files: {} };
const read = () => (existsSync(listPath) ? JSON.parse(readFileSync(listPath, 'utf-8')) : empty);

/** The list at `base`: null when the file is not there yet; exits when the ref cannot be read. */
function listAt(base) {
	const git = (gitArgs) =>
		execFileSync('git', gitArgs, { cwd: ROOT, encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] });
	try {
		git(['rev-parse', '--verify', '--quiet', `${base}^{commit}`]);
	} catch {
		console.error(MESSAGES.baseUnreadable(base));
		process.exit(1);
	}
	try {
		return JSON.parse(git(['show', `${base}:${LIST}`]));
	} catch {
		console.log(`${LIST} is not at ${base}; nothing to compare with.`);
		return null;
	}
}

if (args.includes('--check')) {
	const list = read();
	const failures = [];
	if (list.format !== HELM_DIGEST_FORMAT) {
		failures.push(MESSAGES.format(LIST, list.format, HELM_DIGEST_FORMAT));
	} else {
		const known = new Set(entries(list.files));
		const current = await renderedFiles(path.join(ROOT, LIBS), path.join(ROOT, STYLES_DIR));
		const missing = entries(current).filter((entry) => !known.has(entry));
		if (missing.length > 0) failures.push(MESSAGES.missing(LIST, missing));
		const base = option('--base');
		const previous = base ? listAt(base) : null;
		if (previous !== null && previous.format !== HELM_DIGEST_FORMAT) {
			console.warn(MESSAGES.formatChanged(LIST, base, previous.format, HELM_DIGEST_FORMAT));
		} else if (previous !== null) {
			const removed = entries(previous.files).filter((entry) => !known.has(entry));
			if (removed.length > 0) failures.push(MESSAGES.removed(LIST, base, removed));
		}
	}
	if (failures.length > 0) {
		for (const failure of failures) console.error(failure);
		process.exit(1);
	}
	console.log(`${LIST} knows every current helm file and keeps every earlier entry.`);
} else {
	const list = args.includes('--reset') ? empty : read();
	if (list.format !== HELM_DIGEST_FORMAT) {
		console.error(MESSAGES.format(LIST, list.format, HELM_DIGEST_FORMAT));
		process.exit(1);
	}
	const files = { ...list.files };
	const added = [...list.sources];
	for await (const { source, files: rendered } of sources()) {
		for (const [file, digests] of Object.entries(rendered)) {
			const known = { ...files[file] };
			for (const [digest, styles] of Object.entries(digests)) {
				known[digest] = [...new Set([...(known[digest] ?? []), ...styles])].sort();
			}
			files[file] = sortObject(known);
		}
		if (!added.includes(source)) added.push(source);
		console.log(`Added ${source}.`);
	}
	const json = JSON.stringify({
		description: DESCRIPTION,
		format: HELM_DIGEST_FORMAT,
		sources: added,
		files: sortObject(files),
	});
	const options = await prettier.resolveConfig(listPath);
	if (options === null) {
		console.error(MESSAGES.noPrettierConfig(LIST));
		process.exit(1);
	}
	writeFileSync(listPath, await prettier.format(json, { ...options, filepath: listPath }));
	console.log(`Wrote ${LIST}.`);
}
