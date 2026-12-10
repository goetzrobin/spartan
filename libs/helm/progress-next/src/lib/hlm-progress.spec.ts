import { render } from '@testing-library/angular';
import { HlmMeterImports, HlmProgressImports } from '../index';

const imports = [...HlmProgressImports, ...HlmMeterImports];

describe('HlmProgress', () => {
	const setup = async (value: number | null, max = 100) => {
		const view = await render(
			`<hlm-progress [value]="value" [max]="max" [min]="min" [format]="format" [locale]="locale">
				<hlm-progress-label>Upload</hlm-progress-label>
				<hlm-progress-value />
				<hlm-progress-track><hlm-progress-indicator /></hlm-progress-track>
			</hlm-progress>`,
			{
				imports,
				componentProperties: {
					value,
					max,
					min: 0,
					format: null as Intl.NumberFormatOptions | null,
					locale: null as string | null,
				},
			},
		);
		const part = (name: string) => view.container.querySelector(`hlm-progress${name}`) as HTMLElement;
		return {
			...view,
			root: part(''),
			label: part('-label'),
			valueText: part('-value'),
			track: part('-track'),
			indicator: part('-indicator'),
		};
	};

	it('fills the indicator relative to the max [old-prg-11]', async () => {
		const { indicator } = await setup(15, 20);
		expect(indicator.style.width).toBe('75%');
	});

	it('fills the indicator relative to the default max [prg-2, ngprg-4, old-prg-12]', async () => {
		const { indicator } = await setup(60);
		expect(indicator.style.width).toBe('60%');
		expect(indicator.classList).not.toContain('animate-indeterminate');
	});

	it('keeps the indicator full width while indeterminate [ng-prg-1, old-prg-13]', async () => {
		const { indicator } = await setup(null);

		expect(indicator.style.width).toBe('');
		expect(indicator.classList).toContain('w-full');
		expect(indicator.classList).toContain('animate-indeterminate');
	});

	it('has the progressbar role and its range attributes, and updates the width with the value [ngprg-2, ngprg-5]', async () => {
		const { root, indicator, rerender, detectChanges } = await setup(40);
		expect(root).toHaveAttribute('role', 'progressbar');
		expect(root).toHaveAttribute('aria-valuenow', '40');
		expect(root).toHaveAttribute('aria-valuemin', '0');
		expect(root).toHaveAttribute('aria-valuemax', '100');
		expect(root).toHaveAttribute('aria-valuetext', '40%');

		await rerender({ componentProperties: { value: 75 }, partialUpdate: true });
		detectChanges();
		expect(indicator.style.width).toBe('75%');
	});

	it('wires the label, the value text and the status to every styled part', async () => {
		const { root, label, valueText, track, indicator, rerender, detectChanges } = await setup(30);

		expect(root.getAttribute('aria-labelledby')).toBe(label.id);
		expect(valueText.textContent).toBe('30%');
		expect(valueText).toHaveAttribute('aria-hidden', 'true');
		for (const part of [root, label, valueText, track, indicator]) expect(part).toHaveAttribute('data-progressing');
		expect(root).toHaveAttribute('data-slot', 'progress');
		expect(label).toHaveAttribute('data-slot', 'progress-label');
		expect(valueText).toHaveAttribute('data-slot', 'progress-value');
		expect(track).toHaveAttribute('data-slot', 'progress-track');
		expect(indicator).toHaveAttribute('data-slot', 'progress-indicator');

		await rerender({
			componentProperties: { min: 20, max: 40, format: { style: 'currency', currency: 'USD' }, locale: 'de-DE' },
			partialUpdate: true,
		});
		detectChanges();
		expect(indicator.style.width).toBe('50%');
		expect(valueText.textContent).toBe(
			new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'USD' }).format(30),
		);
	});

	it('keeps an aria-labelledby written on the styled root, as the 1.x stories do', async () => {
		const view = await render(
			`<h2 id="loading">Loading</h2>
			<hlm-progress aria-labelledby="loading" [value]="30"><hlm-progress-track><hlm-progress-indicator /></hlm-progress-track></hlm-progress>`,
			{ imports },
		);
		expect(view.getByRole('progressbar', { name: 'Loading' })).toHaveAttribute('aria-labelledby', 'loading');
	});

	it('carries the shadcn classes on each part', async () => {
		const { root, track, indicator, label, valueText } = await setup(30);

		expect(root).toHaveClass('flex', 'flex-wrap', 'gap-3');
		expect(track).toHaveClass('spartan-progress-track', 'relative', 'flex', 'w-full', 'overflow-x-hidden');
		expect(indicator).toHaveClass('spartan-progress-indicator', 'h-full', 'transition-all');
		expect(label).toHaveClass('spartan-progress-label');
		expect(valueText).toHaveClass('spartan-progress-value');
	});
});

describe('HlmMeter', () => {
	it('is a meter with a label, a value text and an indicator [mtr-13, ngmtr-2, ngmtr-3]', async () => {
		const view = await render(
			`<hlm-meter [value]="40">
				<hlm-meter-label>Storage</hlm-meter-label>
				<hlm-meter-value />
				<hlm-meter-track><hlm-meter-indicator /></hlm-meter-track>
			</hlm-meter>`,
			{ imports },
		);
		const meter = view.getByRole('meter');
		const part = (name: string) => view.container.querySelector(`hlm-meter-${name}`) as HTMLElement;

		expect(meter).toHaveAttribute('aria-valuenow', '40');
		expect(meter).toHaveAttribute('aria-valuemin', '0');
		expect(meter).toHaveAttribute('aria-valuemax', '100');
		expect(meter).toHaveAttribute('aria-valuetext', '40%');
		expect(meter.getAttribute('aria-labelledby')).toBe(part('label').id);
		expect(part('value').textContent).toBe('40%');
		expect(part('indicator').style.width).toBe('40%');
		expect(part('track')).toHaveClass('spartan-progress-track');
		expect(meter).toHaveAttribute('data-slot', 'meter');
	});
});
