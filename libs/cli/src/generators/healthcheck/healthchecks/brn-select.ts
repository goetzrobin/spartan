import migrateBrnSelectGenerator from '../../migrate-brn-select/generator';
import { HealthcheckSeverity, type Healthcheck } from '../healthchecks';
import { usesOnlyBrain } from '../utils/rewrite-files';
import { visitUserFiles } from '../utils/user-files';

export const brnSelectHealthcheck: Healthcheck = {
	name: 'Brain Select',
	async detect(tree, failure, _, { importAlias }) {
		visitUserFiles(tree, (file) => {
			if (!file.endsWith('.ts') && !file.endsWith('.html')) {
				return;
			}

			if (file.match(/hlm-select(-.*)?\.ts$/) || usesOnlyBrain(tree, file, 'select')) {
				return;
			}

			const contents = tree.read(file, 'utf-8');

			if (!contents) {
				return;
			}

			if (contents.includes("'@spartan-ng/brain/select'")) {
				failure(
					`${file}: the select package (@spartan-ng/brain/select) is deprecated. The select now lives in the helm library ${importAlias}/select. Fix: import from \`${importAlias}/select\`, or accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.`,
					HealthcheckSeverity.Error,
					true,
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
