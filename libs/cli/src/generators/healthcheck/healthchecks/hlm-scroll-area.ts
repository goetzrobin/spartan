import { visitNotIgnoredFiles } from '@nx/devkit';
import { migrateScrollAreaGenerator } from '../../migrate-scroll-area/generator';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import { codeOf2 } from '../utils/code-of-1x';

export const scrollAreaHealthcheck: Healthcheck = {
	name: 'Helm Scroll Area',
	async detect(tree, failure) {
		const isCodeOf2 = codeOf2(tree);
		visitNotIgnoredFiles(tree, '/', (file) => {
			if ((!file.endsWith('.ts') && !file.endsWith('.html')) || isCodeOf2(file, 'scroll-area')) {
				return;
			}

			const contents = tree.read(file, 'utf-8');

			if (!contents) {
				return;
			}

			if (contents.includes('<hlm-scroll-area')) {
				failure(
					`${file}: the <hlm-scroll-area> component is deprecated. It was replaced by <ng-scrollbar hlm>. Fix: accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.`,
					HealthcheckSeverity.Error,
					true,
				);
			}
		});
	},
	fix: async (tree) => {
		await migrateScrollAreaGenerator(tree, { skipFormat: true });
		return true;
	},
	prompt: 'Would you like to migrate helm scroll areas?',
};
