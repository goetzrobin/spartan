import { BRN_COLLAPSIBLE, migrateCollapsibleGenerator } from '../../migrate-collapsible/generator';
import { HELM_COLLAPSIBLE_FILES } from '../../migrate-collapsible/helm-collapsible-files';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import { usesOnlyBrain } from '../utils/rewrite-files';
import { visitUserFiles } from '../utils/user-files';

export const brainCollapsibleHealthcheck: Healthcheck = {
	name: 'Brain Collapsible',
	async detect(tree, failure) {
		visitUserFiles(tree, (file) => {
			if (!file.endsWith('.ts') && !file.endsWith('.html')) {
				return;
			}

			// skip the Helm Collapsible and Trace implementations
			if (HELM_COLLAPSIBLE_FILES.some((name) => file.endsWith(name))) {
				return;
			}

			if (usesOnlyBrain(tree, file, 'collapsible')) {
				return;
			}

			const contents = tree.read(file, 'utf-8');

			if (!contents) {
				return;
			}

			if (contents.includes("'@spartan-ng/brain/collapsible'") || BRN_COLLAPSIBLE.test(contents)) {
				failure(
					`${file}: the <brn-collapsible> component is deprecated. It was replaced by <hlm-collapsible>. Fix: accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.`,
					HealthcheckSeverity.Error,
					true,
				);
			}
		});
	},
	fix: async (tree) => {
		await migrateCollapsibleGenerator(tree, { skipFormat: true });
		return true;
	},
	prompt: 'Would you like to migrate brn-collapsible to hlm-collapsible?',
};
