import migrateToggleGenerator, { findToggleMigrations } from '../../migrate-toggle/generator';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import { isRewriteReleased } from '../utils/rewrite-files';
import { visitUserFiles } from '../utils/user-files';

export const brainToggleHealthcheck: Healthcheck = {
	name: 'Brain Toggle',
	async detect(tree, failure) {
		const migrations = findToggleMigrations(tree);
		const released = isRewriteReleased(tree);
		visitUserFiles(tree, (file) => {
			if ((!file.endsWith('.ts') && !file.endsWith('.html')) || file.endsWith('hlm-toggle.ts')) {
				return;
			}

			if (migrations.has(file)) {
				failure(
					`${file}: the brnToggle directive is used directly. The helm hlmToggle replaces it. Fix: use \`hlmToggle\`, or accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.`,
					HealthcheckSeverity.Error,
					true,
				);
				return;
			}

			const contents = released ? '' : (tree.read(file, 'utf-8') ?? '');

			if (
				contents.includes("import { BrnToggle } from '@spartan-ng/brain/toggle';") ||
				/\bbrnToggle\b/.test(contents)
			) {
				failure(
					`${file}: the brnToggle directive is used directly. The helm hlmToggle replaces it. Fix: use \`hlmToggle\`.`,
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
