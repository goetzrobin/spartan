import { visitNotIgnoredFiles } from '@nx/devkit';
import { migrateSeparatorGenerator } from '../../migrate-separator/generator';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import { elementsStyledBy } from '../utils/helm-attribute-elements';

export const brainSeparatorHealthcheck: Healthcheck = {
	name: 'Brain Separator',
	async detect(tree, failure) {
		visitNotIgnoredFiles(tree, '/', (file) => {
			if (!file.endsWith('.ts') && !file.endsWith('.html')) {
				return;
			}

			if (file.endsWith('hlm-separator.ts')) {
				return;
			}

			const contents = tree.read(file, 'utf-8');

			if (!contents) {
				return;
			}

			if (elementsStyledBy(contents, 'brn-separator', 'hlmSeparator').length > 0) {
				failure(
					`${file}: <brn-separator hlmSeparator> is deprecated. It was replaced by <hlm-separator>. Fix: accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.`,
					HealthcheckSeverity.Error,
					true,
				);
			}
		});
	},
	fix: async (tree) => {
		await migrateSeparatorGenerator(tree, { skipFormat: true });
		return true;
	},
	prompt: 'Would you like to migrate brain separator?',
};
