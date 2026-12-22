import migrateBrnToggleGroupGenerator, { TOGGLE_GROUP_ONLY_IN_1X } from '../../migrate-brn-toggle-group/generator';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import { visitCodeOf1x } from '../utils/code-of-1x';

export const brainToggleGroup2Healthcheck: Healthcheck = {
	name: 'Brain Toggle Group',
	async detect(tree, failure) {
		visitCodeOf1x(tree, TOGGLE_GROUP_ONLY_IN_1X, (file) => {
			if (!file.endsWith('.ts') && !file.endsWith('.html')) {
				return;
			}

			// skip HlmToggleGroup itself
			if (file.endsWith('hlm-toggle-group.ts') || file.endsWith('hlm-toggle-group-item.ts')) {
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
