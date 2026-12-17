import { readJson } from '@nx/devkit';
import type { PackageJson } from 'nx/src/utils/package-json';
import * as semver from 'semver';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';

export const versionHealthcheck: Healthcheck = {
	name: 'Spartan - Dependency Check',
	async detect(tree, failure, skip) {
		// If there is no package.json, skip this healthcheck
		if (!tree.exists('package.json')) {
			skip('No package.json found.');
			return;
		}

		// read the package.json
		const packageJson = readJson(tree, 'package.json');

		// merge the dependencies and devDependencies
		const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies };

		const dependenciesToCheck = ['@spartan-ng/brain', '@spartan-ng/cli'];

		for (const dep of dependenciesToCheck) {
			if (!dependencies[dep]) {
				failure(
					`The dependency ${dep} is not installed. Spartan needs it at the version of the CLI. Fix: run \`npm install ${dep}\`, or accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.`,
					HealthcheckSeverity.Error,
					true,
				);
				continue;
			}

			const installedVersion = dependencies[dep];

			// check if the installed version is the latest version
			const metadata = await fetchLatestMetadata(dep);

			if (!metadata) {
				failure(
					`Failed to fetch metadata for ${dep}. Without it the latest version cannot be compared. Fix: check the network and the npm registry, then run \`nx g @spartan-ng/cli:healthcheck\` again.`,
					HealthcheckSeverity.Error,
					false,
				);
				continue;
			}

			if (!semver.satisfies(metadata.version, installedVersion)) {
				failure(
					`The installed version of ${dep} is not the latest version ${metadata.version}. Fixes and migrations land in the latest version. Fix: run \`npm install ${dep}@${metadata.version}\`, or accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.`,
					HealthcheckSeverity.Warning,
					true,
				);
				continue;
			}
		}
	},
	fix: async (tree) => {
		const packageJson = readJson(tree, 'package.json');
		const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies };
		const dependenciesToCheck = ['@spartan-ng/brain', '@spartan-ng/cli'];

		for (const dep of dependenciesToCheck) {
			if (!dependencies[dep]) {
				return false;
			}

			const metadata = await fetchLatestMetadata(dep);

			if (!metadata) {
				return false;
			}

			// update the dependency to the latest version in the respective section
			if (packageJson.dependencies?.[dep]) {
				packageJson.dependencies[dep] = `^${metadata.version}`;
			} else if (packageJson.devDependencies?.[dep]) {
				packageJson.devDependencies[dep] = `^${metadata.version}`;
			}
		}

		tree.write('package.json', JSON.stringify(packageJson, null, 2));

		return true;
	},
	prompt: 'Would you like to update to the latest versions of the dependencies?',
};

async function fetchLatestMetadata(dep: string): Promise<PackageJson | null> {
	try {
		// Respect the project's configured npm registry rather than hardcoding npmjs. This keeps the check
		// correct against private registries, and lets the cli-smoke local registry (which publishes the
		// freshly built packages as "latest") match the installed version instead of flagging a false drift.
		const registry = (process.env.npm_config_registry || 'https://registry.npmjs.org').replace(/\/$/, '');
		const request = await fetch(`${registry}/${dep}/latest`);

		if (!request.ok) {
			return null;
		}

		return (await request.json()) as PackageJson;
	} catch {
		// offline, DNS failure, timeout, malformed JSON - treat as "could not determine latest"
		return null;
	}
}
