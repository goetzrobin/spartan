import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { provideBrnSliderConfig } from '@spartan-ng/brain/slider-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import { HlmSliderImports, provideHlmSliderConfig } from '../index';

const imports = [...HlmSliderImports, ReactiveFormsModule];

describe('HlmSlider', () => {
	it('renders the shadcn parts with their classes and one thumb per value', async () => {
		await render(`<hlm-slider data-testid="slider" [defaultValue]="[20, 60]" />`, { imports });
		const slider = screen.getByTestId('slider');
		expect(slider).toHaveAttribute('data-slot', 'slider');
		expect(slider).toHaveAttribute('role', 'group');
		expect(slider).toHaveClass('block', 'data-horizontal:w-full', 'data-vertical:h-full');
		const control = slider.querySelector('[data-brn-slider-control]');
		expect(control).toHaveClass(
			'spartan-slider',
			'relative',
			'flex',
			'w-full',
			'touch-none',
			'items-center',
			'select-none',
		);
		expect(slider.querySelector('[data-slot="slider-track"]')).toHaveClass(
			'spartan-slider-track',
			'relative',
			'grow',
			'overflow-hidden',
		);
		expect(slider.querySelector('[data-slot="slider-range"]')).toHaveClass('spartan-slider-range', 'select-none');
		const thumbs = slider.querySelectorAll('[data-slot="slider-thumb"]');
		expect(thumbs).toHaveLength(2);
		expect(thumbs[0]).toHaveClass('spartan-slider-thumb', 'block', 'shrink-0', 'select-none');
		expect(screen.getAllByRole('slider').map((input) => input.getAttribute('aria-valuenow'))).toEqual(['20', '60']);
	});

	it('passes rangeDrag on and shows a move cursor on the range', async () => {
		await render(`<hlm-slider data-testid="slider" rangeDrag="range" [defaultValue]="[20, 60]" />`, { imports });
		const range = screen.getByTestId('slider').querySelector('[data-slot="slider-range"]');
		expect(range).toHaveAttribute('data-range-drag', 'range');
		expect(range).toHaveClass('data-range-drag:cursor-move');
	});

	it('passes getAriaLabel and getAriaValueText to every thumb', async () => {
		await render(`<hlm-slider [defaultValue]="[20, 60]" [getAriaLabel]="label" [getAriaValueText]="text" />`, {
			imports,
			componentProperties: {
				label: (index: number) => `Thumb ${index}`,
				text: (formatted: string, _value: number, index: number) => `${formatted} at ${index}`,
			},
		});
		const inputs = screen.getAllByRole('slider');
		expect(inputs.map((input) => input.getAttribute('aria-label'))).toEqual(['Thumb 0', 'Thumb 1']);
		expect(inputs.map((input) => input.getAttribute('aria-valuetext'))).toEqual(['20 at 0', '60 at 1']);
	});

	it('aligns thumbs to the edges by default, as shadcn', async () => {
		await render(`<hlm-slider [defaultValue]="30" />`, { imports });
		expect(
			document.querySelector<HTMLElement>('[data-slot="slider-thumb"]')?.style.getPropertyValue('--position'),
		).not.toBe('');
	});

	const position = () =>
		document.querySelector<HTMLElement>('[data-slot="slider-thumb"]')?.style.getPropertyValue('--position');

	it('takes the brain config over the helm default', async () => {
		await render(`<hlm-slider [defaultValue]="30" />`, {
			imports,
			providers: [provideBrnSliderConfig({ thumbAlignment: 'center' })],
		});
		expect(position()).toBe('');
	});

	it('takes the helm config over the brain config', async () => {
		await render(`<hlm-slider [defaultValue]="30" />`, {
			imports,
			providers: [
				provideBrnSliderConfig({ thumbAlignment: 'center' }),
				provideHlmSliderConfig({ thumbAlignment: 'edge' }),
			],
		});
		expect(position()).not.toBe('');
	});

	it('takes the input over the helm config', async () => {
		await render(`<hlm-slider thumbAlignment="center" [defaultValue]="30" />`, {
			imports,
			providers: [provideHlmSliderConfig({ thumbAlignment: 'edge' })],
		});
		expect(position()).toBe('');
	});

	it('works with a reactive form and marks the thumb invalid', async () => {
		const level = new FormControl<number>(5, Validators.min(10));
		const view = await render(`<hlm-slider [formControl]="level" />`, { imports, componentProperties: { level } });
		const input = screen.getByRole('slider');
		expect(input).toHaveAttribute('aria-valuenow', '5');
		fireEvent.keyDown(input, { key: 'End' });
		expect(level.value).toBe(100);
		level.setValue(3);
		fireEvent.focusIn(input);
		fireEvent.focusOut(input);
		view.detectChanges();
		expect(input).toHaveAttribute('aria-valuenow', '3');
		expect(input).toHaveAttribute('aria-invalid', 'true');
	});
});
