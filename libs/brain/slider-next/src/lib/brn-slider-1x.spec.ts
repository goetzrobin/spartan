import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { fireEvent, render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnSliderImports } from '../index';
import { renderSlider } from './brn-slider-host.test';
import { byTestId, inputs, pointer, thumbInput, x } from './brn-slider-testing.test';

const THUMB = '<div brnSliderThumb></div>';
const control = (thumbs = THUMB) =>
	`<div brnSliderControl data-testid="control" style="position: relative; display: block; width: 100px; height: 20px">${thumbs}</div>`;

describe('BrnSlider 1.x accessibility, ported', () => {
	const imports = [...BrnSliderImports];

	it('should forward aria-labelledby from slider to thumb [old-sld-1]', async () => {
		await render(
			`<span id="volume-label">Volume</span><div brnSliderRoot aria-labelledby="volume-label" [defaultValue]="50">${control()}</div>`,
			{
				imports,
			},
		);
		expect(thumbInput()).toHaveAttribute('aria-labelledby', 'volume-label');
	});

	it('should not set aria-labelledby when not provided [old-sld-4]', async () => {
		await render(`<div brnSliderRoot [defaultValue]="30">${control()}</div>`, { imports });
		expect(thumbInput().getAttribute('aria-labelledby')).toBeNull();
	});

	it('should generate unique IDs for multiple slider instances [old-sld-5]', async () => {
		await render(
			`<div brnSliderRoot data-testid="a" [defaultValue]="30">${control()}</div><div brnSliderRoot data-testid="b" [defaultValue]="70">${control()}</div>`,
			{ imports },
		);
		const [first, second] = [screen.getByTestId('a').id, screen.getByTestId('b').id];
		expect(first).toBeTruthy();
		expect(second).toBeTruthy();
		expect(first).not.toBe(second);
		const [input1, input2] = inputs();
		expect(input1?.id).not.toBe(input2?.id);
	});
});

describe('BrnSlider 1.x reactive form, ported', () => {
	const imports = [...BrnSliderImports, ReactiveFormsModule];

	async function reactive(start = 46) {
		const temperature = new FormControl<number>(start);
		const view = await render(
			`<pre data-testid="pre">Temperature: {{ temperature.getRawValue() }}</pre>
			<div brnSliderRoot [min]="0" [formControl]="temperature">${control()}</div>`,
			{ imports, componentProperties: { temperature } },
		);
		const update = (value: number) => {
			temperature.patchValue(value);
			view.detectChanges();
		};
		return { temperature, update };
	}

	it('should reflect correct initial values [old-sld-6]', async () => {
		await reactive();
		expect(screen.getByTestId('pre').textContent?.trim()).toBe('Temperature: 46');
		expect(thumbInput()).toHaveAttribute('aria-valuenow', '46');
		expect(thumbInput()).toHaveAttribute('min', '0');
		expect(thumbInput()).toHaveAttribute('max', '100');
	});

	it('should update correctly when selecting a value within bounds [old-sld-7]', async () => {
		const { update } = await reactive();
		update(25);
		expect(screen.getByTestId('pre').textContent?.trim()).toBe('Temperature: 25');
		expect(thumbInput()).toHaveAttribute('aria-valuenow', '25');
	});

	it('should clamp thumb to min when selecting a value below min [old-sld-8]', async () => {
		const { update } = await reactive();
		update(-25);
		expect(screen.getByTestId('pre').textContent?.trim()).toBe('Temperature: -25');
		expect(thumbInput()).toHaveAttribute('aria-valuenow', '0');
	});

	it('should clamp thumb to max when selecting a value above max [old-sld-9]', async () => {
		const { update } = await reactive();
		update(225);
		expect(screen.getByTestId('pre').textContent?.trim()).toBe('Temperature: 225');
		expect(thumbInput()).toHaveAttribute('aria-valuenow', '100');
	});

	it('should update via button click and clamp thumb accordingly [old-sld-10, ng-sld-5]', async () => {
		const { update } = await reactive();
		update(24);
		expect(screen.getByTestId('pre').textContent?.trim()).toBe('Temperature: 24');
		expect(thumbInput()).toHaveAttribute('aria-valuenow', '24');
	});

	it('marks slider aria-invalid when control invalid [old-sld-21, ng-sld-7]', async () => {
		const level = new FormControl<number>(5, Validators.min(10));
		await render(`<div brnSliderRoot data-testid="root" [formControl]="level">${control()}</div>`, {
			imports,
			componentProperties: { level },
		});
		expect(level.invalid).toBe(true);
		fireEvent.focusIn(thumbInput());
		fireEvent.focusOut(thumbInput());
		expect(thumbInput()).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByTestId('root')).toHaveAttribute('data-invalid', '');
	});
});

describe('BrnSlider 1.x template-driven form, ported', () => {
	const imports = [...BrnSliderImports, FormsModule];

	async function templateDriven(start: number | null) {
		const host = { temperature: start };
		const view = await render(
			`<pre data-testid="pre">Temperature: {{ temperature ?? 0 }}</pre>
			<form><div brnSliderRoot name="temperature" [min]="0" [(ngModel)]="temperature">${control()}</div></form>`,
			{ imports, componentProperties: host },
		);
		await view.fixture.whenStable();
		view.detectChanges();
		const update = async (value: number) => {
			await view.rerender({ componentProperties: { temperature: value } });
			await view.fixture.whenStable();
			view.detectChanges();
		};
		return { update };
	}

	const shows = (text: string, now: string) => {
		expect(screen.getByTestId('pre').textContent?.trim()).toBe(`Temperature: ${text}`);
		expect(thumbInput()).toHaveAttribute('aria-valuenow', now);
	};

	it('should default to 0 when no initial value is provided [old-sld-11, ng-sld-1]', async () => {
		await templateDriven(null);
		shows('0', '0');
		expect(thumbInput()).toHaveAttribute('min', '0');
		expect(thumbInput()).toHaveAttribute('max', '100');
	});

	it('should handle initial value within bounds [old-sld-12]', async () => {
		await templateDriven(12);
		shows('12', '12');
	});

	it('should clamp thumb if initial value is below min [old-sld-13, ng-sld-2]', async () => {
		await templateDriven(-25);
		shows('-25', '0');
	});

	it('should clamp thumb if initial value is above max [old-sld-14]', async () => {
		await templateDriven(225);
		shows('225', '100');
	});

	it('should update correctly when selecting a value within bounds [old-sld-15, ng-sld-3]', async () => {
		const { update } = await templateDriven(0);
		await update(25);
		shows('25', '25');
	});

	it('should clamp thumb to min when selecting a value below min [old-sld-16]', async () => {
		const { update } = await templateDriven(0);
		await update(-25);
		shows('-25', '0');
	});

	it('should clamp thumb to max when selecting a value above max [old-sld-17]', async () => {
		const { update } = await templateDriven(0);
		await update(225);
		shows('225', '100');
	});

	it('should update via button click and clamp thumb accordingly [old-sld-18]', async () => {
		const { update } = await templateDriven(0);
		await update(24);
		shows('24', '24');
	});

	it('should correctly handle value exactly at min (0) [old-sld-19, ng-sld-4]', async () => {
		const { update } = await templateDriven(50);
		await update(0);
		shows('0', '0');
	});

	it('should correctly handle value exactly at max (100) [old-sld-20]', async () => {
		const { update } = await templateDriven(0);
		await update(100);
		shows('100', '100');
	});
});

describe('BrnSlider 1.x e2e, ported', () => {
	it('should render the slider with the correct initial value [old-sld-26]', async () => {
		await renderSlider((h) => h.defaultValue.set(50));
		expect(thumbInput()).toHaveAttribute('aria-valuenow', '50');
		expect(thumbInput()).toHaveAttribute('min', '0');
		expect(thumbInput()).toHaveAttribute('max', '100');
	});

	it('should allow dragging to change the value [old-sld-22, ngsld-71]', async () => {
		const { host } = await renderSlider((h) => h.defaultValue.set(50));
		const thumb = byTestId('thumb');
		pointer('pointerdown', thumb, x(50));
		pointer('pointermove', document, x(80));
		pointer('pointerup', document, x(80));
		expect(host.changes.at(-1)).toBe(80);
		expect(host.commits).toEqual([80]);
	});

	it('should support keyboard interactions [old-sld-23]', async () => {
		await renderSlider((h) => h.defaultValue.set(50));
		await userEvent.keyboard('{Tab}');
		const steps: [string, string][] = [
			['{ArrowRight}', '51'],
			['{ArrowLeft}', '50'],
			['{Shift>}{ArrowRight}{/Shift}', '60'],
			['{Shift>}{ArrowLeft}{/Shift}', '50'],
			['{End}', '100'],
			['{Home}', '0'],
		];
		for (const [keys, now] of steps) {
			await userEvent.keyboard(keys);
			expect(thumbInput()).toHaveAttribute('aria-valuenow', now);
		}
	});
});
