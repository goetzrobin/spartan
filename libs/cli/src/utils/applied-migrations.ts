import { readJson, type Tree, updateJson, writeJson } from '@nx/devkit';
import * as semver from 'semver';
import { getCliPackageVersion } from './version-utils';

const CONFIG_PATH = 'components.json';

/** The key in components.json that lists the one-time 2.0 rewrites this workspace no longer needs. */
export const APPLIED_MIGRATIONS_KEY = 'appliedMigrations';

/**
 * The rewrites of 1.x code whose result reads like code written for 2.0: bare tabs, numeric
 * resizable sizes and a sheet that names no side are valid in both, with a different meaning, and so
 * is a field without a validation mode in its application config. Whether one still has to run is
 * therefore recorded, never read off a template.
 */
export const REWRITE_MIGRATIONS = ['field-forms', 'resizable-sizes', 'sheet-side', 'tabs-activation'] as const;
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
 * What a components.json created now records: every rewrite, when the workspace starts on 2.0 (its
 * `@spartan-ng/brain` is 2.0 or later, or not installed yet and this CLI is 2.0 or later); nothing
 * when it is on 1.x, where the rewrites still have to run once after the upgrade.
 */
export function migrationsOfNewWorkspace(tree: Tree): RewriteMigration[] {
	const major = majorOfBrain(tree) ?? semver.major(getCliPackageVersion());
	return major >= 2 ? [...REWRITE_MIGRATIONS] : [];
}

/** Whether components.json holds settings, and not only the record of applied migrations. */
export function hasConfigSettings(tree: Tree): boolean {
	if (!tree.exists(CONFIG_PATH)) return false;
	const raw = readJson(tree, CONFIG_PATH);
	if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return true;
	return Object.keys(raw).some((key) => key !== APPLIED_MIGRATIONS_KEY);
}
