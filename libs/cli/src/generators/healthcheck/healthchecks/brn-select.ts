import migrateBrnSelectGenerator, { SELECT_ONLY_IN_1X, usesBrainSelectParts } from '../../migrate-brn-select/generator';
import { HealthcheckSeverity, type Healthcheck } from '../healthchecks';
import { visitCodeOf1x } from '../utils/code-of-1x';

export const brnSelectHealthcheck: Healthcheck = {
	name: 'Brain Select',
	async detect(tree, failure, _, { importAlias }) {
		const keepsBrain = usesBrainSelectParts(tree);
		visitCodeOf1x(tree, SELECT_ONLY_IN_1X, (file) => {
			if (!file.endsWith('.ts') && !file.endsWith('.html')) {
				return;
			}

			if (file.match(/hlm-select(-.*)?\.ts$/)) {
				return;
			}

			const contents = tree.read(file, 'utf-8');

			if (!contents) {
				return;
			}

			if (contents.includes("'@spartan-ng/brain/select'")) {
				const canFix = !keepsBrain(file);
				failure(
					`${file}: the select package (@spartan-ng/brain/select) is deprecated. The select now lives in the helm library ${importAlias}/select. Fix: import from \`${importAlias}/select\`, ${canFix ? 'or accept the fix that `nx g @spartan-ng/cli:healthcheck` offers' : 'and move the brain parts of its templates by hand'}.`,
					HealthcheckSeverity.Error,
					canFix,
				);
			}
		});
	},
	fix: async (tree) => {
		await migrateBrnSelectGenerator(tree, { skipFormat: true });
		return true;
	},
	prompt:
		'Would you like to migrate @spartan-ng/brain/select imports and selectors? Regenerate the helm select package.',
};
