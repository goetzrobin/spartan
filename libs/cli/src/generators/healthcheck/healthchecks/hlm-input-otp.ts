import { visitNotIgnoredFiles } from '@nx/devkit';
import migrateInputOtp from '../../migrate-input-otp/generator';
import {
	findInputOtpElements,
	findOpeningTags,
	hasContainerStyles,
	hasHelmAttribute,
	hasInputOtpInputDirective,
	parseAttributes,
	type ParsedAttribute,
	splitInputAttributes,
} from '../../migrate-input-otp/utils';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import { codeOf2 } from '../utils/code-of-1x';

const INPUTS_ONLY_IN_1X = ['inputClass', 'inputStyles', 'inputAutocomplete'];

/** What a brain input-otp has that is of 1.x for sure, or null. */
function partOnlyIn1x(attributes: ParsedAttribute[], inner: string): string | null {
	const names = attributes.map(({ name }) => name.replace(/[[\]]/g, ''));
	const input = INPUTS_ONLY_IN_1X.find((only) => names.includes(only));
	if (input !== undefined) return `the ${input} input, which 2.0 does not have`;
	if (/<brn-input-otp-slot(?![\w-])/.test(inner)) return 'a <brn-input-otp-slot>, which 2.0 does not have';
	return inner.trim() === '' ? 'no input inside, and 2.0 needs one for each character' : null;
}

export const inputOtpHealthcheck: Healthcheck = {
	name: 'Input OTP directives',
	async detect(tree, failure) {
		const isCodeOf2 = codeOf2(tree);
		visitNotIgnoredFiles(tree, '/', (file) => {
			if (!file.endsWith('.ts') && !file.endsWith('.html')) {
				return;
			}

			const contents = tree.read(file, 'utf-8');

			if (!contents) {
				return;
			}

			for (const element of findInputOtpElements(contents)) {
				const attrs = parseAttributes(element.attrs);

				if (hasContainerStyles(attrs)) {
					failure(
						`${file}: the containerStyles input was removed. ` +
							'The health check cannot tell where its styles belong. ' +
							'Fix: move the `containerStyles` styles to the host or the input before migrating input-otp.',
						HealthcheckSeverity.Error,
						false,
					);
					continue;
				}

				if (hasHelmAttribute(attrs)) {
					failure(
						`${file}: legacy <brn-input-otp hlmInputOtp> usage found. <hlm-input-otp> replaces it. ` +
							'Fix: use `<hlm-input-otp>`, or accept the fix that `nx g @spartan-ng/cli:healthcheck` offers.',
						HealthcheckSeverity.Error,
						true,
					);
					continue;
				}

				// in 2.0 each slot has its input, and the attributes stay on the root
				if (isCodeOf2(file, 'input-otp')) {
					const found = partOnlyIn1x(attrs, element.inner);
					if (found === null) continue;
					failure(
						`${file}: brain <brn-input-otp> usage has ${found}. ` +
							'The health check cannot rewrite it, because each slot is an input of its own in 2.0. ' +
							'Fix: put an `<input brnInputOtpInput />` for each character inside `<brn-input-otp>` by hand.',
						HealthcheckSeverity.Error,
						false,
					);
					continue;
				}

				const { inputAttrs } = splitInputAttributes(attrs);

				if (inputAttrs.length > 0 || !hasInputOtpInputDirective(element.inner)) {
					failure(
						`${file}: brain <brn-input-otp> usage is missing <input brnInputOtpInput /> or still has input-specific attributes on the root. ` +
							'The input attributes now belong on the inner input. ' +
							'Fix: add `<input brnInputOtpInput />` and move the input attributes to it, or accept the fix that `nx g @spartan-ng/cli:healthcheck` offers.',
						HealthcheckSeverity.Error,
						true,
					);
				}
			}

			for (const tag of findOpeningTags(contents, 'hlm-input-otp')) {
				if (hasContainerStyles(parseAttributes(tag.attrs))) {
					failure(
						`${file}: the containerStyles input was removed. ` +
							'The health check cannot tell where its styles belong. ' +
							'Fix: move the `containerStyles` styles to the host or the input before migrating input-otp.',
						HealthcheckSeverity.Error,
						false,
					);
				}
			}
		});
	},
	fix: async (tree) => {
		await migrateInputOtp(tree, { skipFormat: true });
		return true;
	},
	prompt: 'Would you like to migrate input-otp to the directive-based API?',
};
