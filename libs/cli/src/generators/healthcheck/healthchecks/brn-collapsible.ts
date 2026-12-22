import {
	BRAIN_COLLAPSIBLE_IMPORT,
	BRN_COLLAPSIBLE,
	convertCollapsible,
	migrateCollapsibleGenerator,
	usesBrainCollapsibleParts,
} from '../../migrate-collapsible/generator';
import { HELM_COLLAPSIBLE_FILES } from '../../migrate-collapsible/helm-collapsible-files';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import { visitCodeOf1x } from '../utils/code-of-1x';

export const brainCollapsibleHealthcheck: Healthcheck = {
	name: 'Brain Collapsible',
	async detect(tree, failure) {
		const keepsBrain = usesBrainCollapsibleParts(tree);
		visitCodeOf1x(tree, null, (file) => {
			if (!file.endsWith('.ts') && !file.endsWith('.html')) {
				return;
			}

			// skip the Helm Collapsible and Trace implementations
			if (HELM_COLLAPSIBLE_FILES.some((name) => file.endsWith(name))) {
				return;
			}

			const contents = tree.read(file, 'utf-8');

			if (!contents) {
				return;
			}

			if (BRAIN_COLLAPSIBLE_IMPORT.test(contents) || BRN_COLLAPSIBLE.test(contents)) {
				if (keepsBrain(file) || convertCollapsible(contents) === contents) {
					failure(
						`${file}: the <brn-collapsible> component is deprecated. It was replaced by <hlm-collapsible>. Fix: write \`<hlm-collapsible>\` and its parts by hand.`,
						HealthcheckSeverity.Error,
						false,
					);
					return;
				}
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
