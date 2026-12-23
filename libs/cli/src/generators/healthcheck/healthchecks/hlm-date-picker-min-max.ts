import { visitNotIgnoredFiles } from '@nx/devkit';
import migrateDatePickerMinMaxGenerator from '../../migrate-date-picker-min-max/generator';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import { codeOf2 } from '../utils/code-of-1x';

const datePickerSelectors = [
	'hlm-date-picker-multi',
	'hlm-date-range-picker',
	'hlm-month-year-picker',
	'hlm-date-picker',
];

const legacyMinMaxPattern = new RegExp(
	`<(?:${datePickerSelectors.join('|')})(?=[\\s/>])[^>]*(\\s\\[min\\]\\s*=|\\s\\[max\\]\\s*=|\\smin\\s*=|\\smax\\s*=)`,
);

export const datePickerMinMaxHealthcheck: Healthcheck = {
	name: 'Helm DatePicker min/max rename',
	async detect(tree, failure) {
		const isCodeOf2 = codeOf2(tree);
		visitNotIgnoredFiles(tree, '/', (file) => {
			if ((!file.endsWith('.ts') && !file.endsWith('.html')) || isCodeOf2(file, 'date-picker')) {
				return;
			}

			const contents = tree.read(file, 'utf-8');

			if (!contents) {
				return;
			}

			if (legacyMinMaxPattern.test(contents)) {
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
