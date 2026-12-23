import { readJson, type Tree, updateJson, visitNotIgnoredFiles, writeJson } from '@nx/devkit';
import * as semver from 'semver';
import { HELM_FILES_KEY } from './helm-files';
import { getCliPackageVersion } from './version-utils';

const CONFIG_PATH = 'components.json';

/** The key in components.json that lists the one-time 2.0 rewrites this workspace no longer needs. */
export const APPLIED_MIGRATIONS_KEY = 'appliedMigrations';

/**
 * The rewrites of 1.x code whose result reads like code written for 2.0: a bare accordion, bare tabs,
 * numeric resizable sizes and a sheet that names no side are valid in both, with a different meaning,
 * and so is a button without a type in a form, and a field without a validation mode in its application config. Whether one still has to run
 * is therefore recorded, never read off a template.
 */
export const REWRITE_MIGRATIONS = [
	'accordion-arrow-keys',
	'button-type',
	'field-forms',
	'resizable-sizes',
	'sheet-side',
	'tabs-activation',
] as const;
export type RewriteMigration = (typeof REWRITE_MIGRATIONS)[number];

/** The major version of the installed `@spartan-ng/brain`, or null when package.json does not say. */
export function majorOfBrain(tree: Tree): number | null {
	if (!tree.exists('package.json')) return null;
	const packageJson = readJson(tree, 'package.json');
	const range = { ...packageJson.dependencies, ...packageJson.devDependencies }['@spartan-ng/brain'];
	const version = typeof range === 'string' && semver.validRange(range) ? semver.minVersion(range) : null;
	return version?.major ?? null;
}

function recorded(tree: Tree): string[] {
	if (!tree.exists(CONFIG_PATH)) return [];
	const applied = readJson(tree, CONFIG_PATH)[APPLIED_MIGRATIONS_KEY];
	return Array.isArray(applied) ? applied.filter((entry): entry is string => typeof entry === 'string') : [];
}

export function hasAppliedMigration(tree: Tree, migration: RewriteMigration): boolean {
	return recorded(tree).includes(migration);
}

/** Records in components.json that the rewrite has run (or never had to). Creates the file when missing. */
export function recordAppliedMigration(tree: Tree, migration: RewriteMigration): void {
	if (hasAppliedMigration(tree, migration)) return;
	const applied = [...recorded(tree), migration].sort();
	if (tree.exists(CONFIG_PATH))
		updateJson(tree, CONFIG_PATH, (json) => ({ ...json, [APPLIED_MIGRATIONS_KEY]: applied }));
	else writeJson(tree, CONFIG_PATH, { [APPLIED_MIGRATIONS_KEY]: applied });
}

/**
 * The key in components.json that says which major version the workspace started on. The CLI writes it
 * once, when it creates components.json in a workspace that starts on 2.0 or later. It is one fact, not
 * a list of rewrites, so a rewrite added in a later release skips that workspace as well.
 */
export const STARTED_ON_KEY = 'startedOn';

/** The major version the rewrites of 1.x code lead to: a workspace that started on it has none to run. */
export const REWRITE_MAJOR = 2;

/** The major version components.json says the workspace started on, or null when it does not say. */
export function startedOnMajor(tree: Tree): number | null {
	if (!tree.exists(CONFIG_PATH)) return null;
	const value = readJson(tree, CONFIG_PATH)[STARTED_ON_KEY];
	const major = typeof value === 'string' || typeof value === 'number' ? Number.parseInt(String(value), 10) : NaN;
	return Number.isInteger(major) ? major : null;
}

/**
 * Whether a rewrite of 1.x code has nothing to do in this workspace: it started on 2.0 or later, or
 * components.json records the rewrite as applied (by a health check, a migrate generator, or the list
 * an earlier 2.0 prerelease of the CLI wrote into a new workspace).
 */
export function isRewriteSettled(tree: Tree, migration: RewriteMigration): boolean {
	return (startedOnMajor(tree) ?? 0) >= REWRITE_MAJOR || hasAppliedMigration(tree, migration);
}

const BRAIN = '@spartan-ng/brain';
const declares = (packageJson: Record<string, Record<string, unknown> | undefined>) =>
	[packageJson.dependencies, packageJson.devDependencies, packageJson.peerDependencies].some(
		(deps) => deps !== undefined && BRAIN in deps,
	);

/**
 * The major version of `@spartan-ng/brain` for deciding where a new workspace starts: the installed
 * one (`node_modules/@spartan-ng/brain/package.json` at the workspace root), else the root
 * package.json's range when it is semver. `unknown` when brain is declared (in any package.json) but
 * its version cannot be read (`catalog:`, `workspace:*`, `latest`, a git url, an npm alias, ...);
 * null when brain is declared nowhere.
 */
export function brainMajorOfNewWorkspace(tree: Tree): number | 'unknown' | null {
	const installed = `node_modules/${BRAIN}/package.json`;
	if (tree.exists(installed)) {
		const version = semver.valid(readJson(tree, installed).version);
		if (version) return semver.major(version);
	}
	const fromRange = majorOfBrain(tree);
	if (fromRange !== null) return fromRange;
	let declared = false;
	visitNotIgnoredFiles(tree, '/', (file) => {
		if (declared || !(file === 'package.json' || file.endsWith('/package.json'))) return;
		try {
			declared = declares(readJson(tree, file));
		} catch {
			// not JSON: says nothing
		}
	});
	return declared ? 'unknown' : null;
}

/**
 * What a components.json created now says about where the workspace started: the major version, when
 * it is 2 or later (the installed `@spartan-ng/brain` is 2.0 or later, or brain is declared nowhere and
 * this CLI is 2.0 or later). When in doubt, nothing: a missing marker shows as a finding the user can
 * decline, a wrong one leaves 1.x code unmigrated without a word. So nothing when the workspace is on
 * 1.x, when brain's version cannot be read, and when components.json already holds anything the CLI
 * records (applied migrations, helm files): then a health check ran on the workspace before it had
 * settings, so it came from 1.x. The `ui` generator also looks for 1.x helm copies, see
 * `hasHelmOfEarlierRelease`.
 */
export function startedOnOfNewWorkspace(tree: Tree): string | null {
	if (tree.exists(CONFIG_PATH)) {
		const existing = readJson(tree, CONFIG_PATH);
		if (typeof existing !== 'object' || existing === null || RECORD_KEYS.some((key) => key in existing)) return null;
	}
	const brain = brainMajorOfNewWorkspace(tree);
	if (brain === 'unknown') return null;
	const major = brain ?? semver.major(getCliPackageVersion());
	return major >= REWRITE_MAJOR ? String(major) : null;
}

/** The keys of components.json that the CLI writes for itself; every other key is a setting. */
export const RECORD_KEYS: readonly string[] = [APPLIED_MIGRATIONS_KEY, STARTED_ON_KEY, HELM_FILES_KEY];

/** Whether components.json holds settings, and not only what the CLI records for itself. */
export function hasConfigSettings(tree: Tree): boolean {
	if (!tree.exists(CONFIG_PATH)) return false;
	const raw = readJson(tree, CONFIG_PATH);
	if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return true;
	return Object.keys(raw).some((key) => !RECORD_KEYS.includes(key));
}
