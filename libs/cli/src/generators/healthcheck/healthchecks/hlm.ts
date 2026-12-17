import { visitNotIgnoredFiles } from '@nx/devkit';
import migrateHlmGenerator from '../../migrate-hlm/generator';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';

export const hlmImportHealthcheck: Healthcheck = {
	name: 'Helm imports',
	async detect(tree, failure) {
		visitNotIgnoredFiles(tree, '/', (file) => {
			// if the file is a .ts or .json file, check for helm imports/packages
			if (!file.endsWith('.ts')) {
				return;
			}

			const contents = tree.read(file, 'utf-8');
			if (!contents) {
				return;
			}

			// If any import from @spartan-ng/brain/core contains hlm
			if (/import\s*{[^}]*\bhlm\b[^}]*}\s*from\s*['"]@spartan-ng\/brain\/core['"]/.test(contents)) {
				failure(
					`${file}: the { hlm } import from '@spartan-ng/brain/core' is deprecated. hlm moved to '@spartan-ng/helm/utils'. Fix: import it from \`@spartan-ng/helm/utils\`, or accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.`,
					HealthcheckSeverity.Error,
					true,
				);
			}
		});
	},
	fix: async (tree, { angularCli }) => {
		await migrateHlmGenerator(tree, { skipFormat: true, angularCli });
		return true;
	},
	prompt: 'Would you like to migrate hlm import?',
};
