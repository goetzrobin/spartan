import { visitNotIgnoredFiles } from '@nx/devkit';
import { ownedHelmCopies } from '../../../utils/helm-files';
import migrateBrnToggleGroupGenerator from '../../migrate-brn-toggle-group/generator';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';

export const brainToggleGroup2Healthcheck: Healthcheck = {
	name: 'Brain Toggle Group',
	async detect(tree, failure) {
		const owned = ownedHelmCopies(tree);
		visitNotIgnoredFiles(tree, '/', (file) => {
			// if the file is a .ts or .htlm file
			if (!file.endsWith('.ts') && !file.endsWith('.html')) {
				return;
			}

			// skip HlmToggleGroup itself, and every helm copy the CLI replaces instead of migrating
			if (owned(file) || file.endsWith('hlm-toggle-group.ts') || file.endsWith('hlm-toggle-group-item.ts')) {
				return;
			}

			const contents = tree.read(file, 'utf-8');

			if (!contents) {
				return;
			}

			if (contents.includes("'@spartan-ng/brain/toggle-group'") || contents.includes('brn-toggle-group')) {
				failure(
					`${file}: the <brn-toggle-group> component is deprecated. It was replaced by <hlm-toggle-group>. Fix: accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.`,
					HealthcheckSeverity.Error,
					true,
				);
			}
		});
	},
	fix: async (tree) => {
		await migrateBrnToggleGroupGenerator(tree, { skipFormat: true });
		return true;
	},
	prompt: 'Would you like to migrate brn-toggle-group to hlm-toggle-group?',
};
