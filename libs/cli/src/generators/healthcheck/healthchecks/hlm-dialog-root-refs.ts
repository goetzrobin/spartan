import { applyRootRewrites, findRootUsages } from '../../migrate-root-ng-container/generator';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';

export const hlmDialogRootRefsHealthcheck: Healthcheck = {
	name: 'Helm dialog roots 2.0',
	async detect(tree, failure) {
		for (const usage of findRootUsages(tree)) {
			if (usage.rewrites.length === 0) continue;
			failure(
				`${usage.path}:${usage.line} <${usage.tag}> is a directive in spartan 2: a bare template ref on it reads ` +
					'the element, not the dialog, and the root renders its overlay itself.',
				HealthcheckSeverity.Error,
				true,
			);
		}
	},
	fix: async (tree) => {
		applyRootRewrites(tree, findRootUsages(tree));
		return true;
	},
	prompt:
		'Would you like to name the export of bare template refs on dialog, alert-dialog, sheet and drawer roots ' +
		'(#d becomes #d="hlmDialog") and drop the empty overlays written inside them?',
};
