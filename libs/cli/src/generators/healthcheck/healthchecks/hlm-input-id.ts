import { visitNotIgnoredFiles } from '@nx/devkit';
import migrateInputIdGenerator from '../../migrate-input-id/generator';
import { legacyIdTags } from '../../migrate-input-id/legacy-ids';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';

export const hlmInputIdHealthcheck: Healthcheck = {
	name: 'Helm input id rename',
	async detect(tree, failure) {
		const tagsIn = legacyIdTags(tree);
		visitNotIgnoredFiles(tree, '/', (file) => {
			if (!file.endsWith('.ts') && !file.endsWith('.html')) {
				return;
			}

			const contents = tree.read(file, 'utf-8');

			if (!contents) {
				return;
			}

			if (tagsIn(file).test(contents)) {
				failure(
					`${file}: a helm checkbox, switch, radio or command input sets the renamed id input. The input is now called inputId. Fix: set \`inputId\`, or accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.`,
					HealthcheckSeverity.Error,
					true,
				);
			}
		});
	},
	fix: async (tree) => {
		await migrateInputIdGenerator(tree, { skipFormat: true });
		return true;
	},
	prompt: 'Would you like to migrate renamed Helm id inputs?',
};
