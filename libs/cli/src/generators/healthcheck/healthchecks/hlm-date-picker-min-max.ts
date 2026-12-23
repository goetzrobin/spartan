import { visitNotIgnoredFiles } from '@nx/devkit';
import migrateDatePickerMinMaxGenerator from '../../migrate-date-picker-min-max/generator';
import { legacyMinMaxTags } from '../../migrate-date-picker-min-max/legacy-min-max';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';

export const datePickerMinMaxHealthcheck: Healthcheck = {
	name: 'Helm DatePicker min/max rename',
	async detect(tree, failure) {
		const tagsIn = legacyMinMaxTags(tree);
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
					`${file}: the date picker sets the renamed min/max inputs. They have been renamed to minDate/maxDate. Fix: set \`minDate\` and \`maxDate\`, or accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.`,
					HealthcheckSeverity.Error,
					true,
				);
			}
		});
	},
	fix: async (tree, { angularCli }) => {
		await migrateDatePickerMinMaxGenerator(tree, { skipFormat: true, angularCli });
		return true;
	},
	prompt: 'Would you like to migrate renamed date picker min/max inputs?',
};
