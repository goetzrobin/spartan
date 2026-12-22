import migrateToggleGenerator, { TOGGLE } from '../../migrate-toggle/generator';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import { migrateBrainToHelm } from '../utils/brain-to-helm';
import { mayBeOn2 } from '../utils/code-of-1x';
import { visitUserFiles } from '../utils/user-files';

export const brainToggleHealthcheck: Healthcheck = {
	name: 'Brain Toggle',
	async detect(tree, failure) {
		const part = TOGGLE;
		const { changed, unclear } = migrateBrainToHelm(tree, part);
		const onlyOn1x = !mayBeOn2(tree);
		visitUserFiles(tree, (file) => {
			if ((!file.endsWith('.ts') && !file.endsWith('.html')) || part.isHelm(file)) {
				return;
			}

			if (changed.has(file)) {
				failure(
					`${file}: the brnToggle directive is used directly. The helm hlmToggle replaces it. Fix: accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.`,
					HealthcheckSeverity.Error,
					true,
				);
			}

			const contents = onlyOn1x && !changed.has(file) ? (tree.read(file, 'utf-8') ?? '') : '';

			if (unclear.includes(file) || contents.includes("'@spartan-ng/brain/toggle'") || part.uses.test(contents)) {
				failure(
					`${file}: the brnToggle directive is used directly. The helm hlmToggle replaces it. Fix: import \`HlmToggleImports\` and use \`hlmToggle\`.`,
					HealthcheckSeverity.Error,
					false,
				);
			}
		});
	},
	fix: async (tree) => {
		await migrateToggleGenerator(tree, { skipFormat: true });
		return true;
	},
	prompt: 'Would you like to migrate brain toggle?',
};
