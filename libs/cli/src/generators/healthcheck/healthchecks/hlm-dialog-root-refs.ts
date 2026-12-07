import { applyRootRewrites, findRootUsages } from '../../migrate-root-ng-container/generator';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';

export const hlmDialogRootRefsHealthcheck: Healthcheck = {
	name: 'Helm dialog roots 2.0',
	async detect(tree, failure) {
		for (const usage of findRootUsages(tree)) {
			if (usage.rewrites.length === 0) continue;
			failure(
				`${usage.path}:${usage.line} <${usage.tag}> is a directive in spartan 2: name the export of its bare ` +
					'template refs (a bare ref reads the element, not the dialog) and remove the empty overlay written ' +
					'inside it (the root applies the overlay itself).',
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
