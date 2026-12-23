import { visitNotIgnoredFiles } from '@nx/devkit';
import { migrateRadioGenerator } from '../../migrate-radio/generator';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import { elementsStyledBy } from '../utils/helm-attribute-elements';

export const brainRadioHealthcheck: Healthcheck = {
	name: 'Brain Radio',
	async detect(tree, failure) {
		visitNotIgnoredFiles(tree, '/', (file) => {
			if (!file.endsWith('.ts') && !file.endsWith('.html')) {
				return;
			}
			if (file.endsWith('hlm-radio.component.ts') || file.endsWith('hlm-radio.ts')) {
				return;
			}

			const contents = tree.read(file, 'utf-8');

			if (!contents) {
				return;
			}

			if (elementsStyledBy(contents, 'brn-radio', 'hlm').length > 0) {
				failure(
					`${file}: <brn-radio hlm> is deprecated. It was replaced by <hlm-radio>. Fix: accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.`,
					HealthcheckSeverity.Error,
					true,
				);
			}
		});
	},
	fix: async (tree) => {
		await migrateRadioGenerator(tree, { skipFormat: true });
		return true;
	},
	prompt: 'Would you like to migrate brain radio?',
};
