import { visitNotIgnoredFiles } from '@nx/devkit';
import migrateModuleImportsGenerator from '../../migrate-module-imports/generator';
import importMap from '../../migrate-module-imports/import-map';
import { hasNameOf1x } from '../../migrate-module-imports/names-in-2';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';

export const moduleImportsHealthcheck: Healthcheck = {
	name: 'Module imports',
	async detect(tree, failure) {
		const isOf1x = hasNameOf1x(tree);
		visitNotIgnoredFiles(tree, '/', (file) => {
			if (!file.endsWith('.ts')) {
				return;
			}

			const contents = tree.read(file, 'utf-8');

			if (!contents) {
				return;
			}

			for (const [importPath, helmPackage] of Object.entries(importMap)) {
				const regex = new RegExp(`(?<!export\\s+class\\s+)\\b${importPath}\\b`, 'g');

				if (regex.test(contents) && isOf1x(file, contents, importPath)) {
					failure(
						`${file}: the import ${importPath} is deprecated. Its code moved to the ${helmPackage} package. Fix: import from \`${helmPackage}\`, or accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.`,
						HealthcheckSeverity.Error,
						true,
					);
				}
			}
		});
	},
	fix: async (tree) => {
		await migrateModuleImportsGenerator(tree, { skipFormat: true });
		return true;
	},
	prompt: 'Would you like to migrate helm imports?',
};
