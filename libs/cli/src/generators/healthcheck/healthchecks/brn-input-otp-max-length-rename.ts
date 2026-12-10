import { visitNotIgnoredFiles } from '@nx/devkit';
import migrateBrnInputOtpMaxLength from '../../migrate-brn-input-otp-max-length/generator';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';

export const brnInputOtpMaxLengthRename: Healthcheck = {
	name: 'Input OTP maxLength rename',
	async detect(tree, failure) {
		visitNotIgnoredFiles(tree, '/', (file) => {
			if (!file.endsWith('.ts') && !file.endsWith('.html')) {
				return;
			}

			const contents = tree.read(file, 'utf-8');

			if (!contents) {
				return;
			}

			// matches the legacy maxLength input on a brn-input-otp or hlm-input-otp element ([maxLength] or maxLength=)
			if (/<(?:brn|hlm)-input-otp(?![\w-])[^>]*\bmaxLength\b/g.test(contents)) {
				failure(
					`${file}: brn-input-otp sets the renamed maxLength input. The input is now called length. Fix: set \`length\`, or accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.`,
					HealthcheckSeverity.Error,
					true,
				);
			}
		});
	},
	fix: async (tree) => {
		await migrateBrnInputOtpMaxLength(tree, { skipFormat: true });
		return true;
	},
	prompt: 'Would you like to migrate brn-input-otp maxLength input rename?',
};
