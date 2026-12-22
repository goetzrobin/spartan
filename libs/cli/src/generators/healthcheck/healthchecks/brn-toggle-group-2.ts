import migrateBrnToggleGroupGenerator, { toggleGroupOf } from '../../migrate-brn-toggle-group/generator';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import { migrateBrainToHelm } from '../utils/brain-to-helm';
import { mayBeOn2 } from '../utils/code-of-1x';
import { visitUserFiles } from '../utils/user-files';

export const brainToggleGroup2Healthcheck: Healthcheck = {
	name: 'Brain Toggle Group',
	async detect(tree, failure) {
		const part = toggleGroupOf(tree);
		const { changed, unclear } = migrateBrainToHelm(tree, part);
		const onlyOn1x = !mayBeOn2(tree);
		visitUserFiles(tree, (file) => {
			if ((!file.endsWith('.ts') && !file.endsWith('.html')) || part.isHelm(file)) {
				return;
			}

			if (changed.has(file)) {
				failure(
					`${file}: the <brn-toggle-group> component is deprecated. It was replaced by <hlm-toggle-group>. Fix: accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.`,
					HealthcheckSeverity.Error,
					true,
				);
			}

			const contents = onlyOn1x && !changed.has(file) ? (tree.read(file, 'utf-8') ?? '') : '';

			if (unclear.includes(file) || contents.includes("'@spartan-ng/brain/toggle-group'") || part.uses.test(contents)) {
				failure(
					`${file}: the <brn-toggle-group> component is deprecated. It was replaced by <hlm-toggle-group>. Fix: import \`HlmToggleGroupImports\` and use \`<hlm-toggle-group>\`.`,
					HealthcheckSeverity.Error,
					false,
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
