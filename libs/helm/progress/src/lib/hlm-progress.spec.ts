import { render } from '@testing-library/angular';
import { HlmProgress } from './hlm-progress';
import { HlmProgressIndicator } from './hlm-progress-indicator';

describe('HlmProgressIndicator', () => {
	const setup = async (value: number | null, max = 100) => {
		const result = await render(
			`<hlm-progress [value]="${value}" [max]="${max}"><hlm-progress-indicator /></hlm-progress>`,
			{
				imports: [HlmProgress, HlmProgressIndicator],
			},
		);
		result.detectChanges();
		const indicator = result.container.querySelector('hlm-progress-indicator') as HTMLElement;
		return { ...result, indicator };
	};

	it('fills the indicator relative to the max', async () => {
		const { indicator } = await setup(15, 20);

		expect(indicator.style.width).toBe('75%');
	});

	it('fills the indicator relative to the default max [prg-2, ngprg-4]', async () => {
		const { indicator } = await setup(60);

		expect(indicator.style.width).toBe('60%');
	});

	it('keeps the indicator full width while indeterminate [ng-prg-1]', async () => {
		const { indicator } = await setup(null);

		expect(indicator.style.width).toBe('100%');
		expect(indicator.classList).toContain('animate-indeterminate');
	});
});
