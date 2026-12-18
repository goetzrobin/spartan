import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { render, screen, within } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnSliderImports } from '../index';
import { inputs } from './brn-slider-testing.test';

const imports = [...BrnFieldImports, ...BrnSliderImports];

describe('BrnSliderLabel (Base UI)', () => {
	it('focuses the registered thumb when composed within a Field [sld-23]', async () => {
		await render(
			`<div brnField><div brnSliderRoot [defaultValue]="50">
				<div brnSliderLabel data-testid="label">Volume</div>
				<div brnSliderControl><input aria-label="Unrelated range" type="range" /><div brnSliderThumb></div></div>
			</div></div>`,
			{ imports },
		);
		await userEvent.click(screen.getByTestId('label'));
		expect(screen.getByRole('slider', { name: 'Volume' })).toHaveFocus();
		expect(screen.getByRole('slider', { name: 'Unrelated range' })).not.toHaveFocus();
	});

	it('focuses the thumb in its shadow root when the outer document has a matching ID [sld-24]', async () => {
		const host = document.createElement('div');
		const shadow = host.attachShadow({ mode: 'open' });
		const container = document.createElement('div');
		shadow.appendChild(container);
		document.body.appendChild(host);
		const unrelated = document.createElement('input');
		unrelated.setAttribute('aria-label', 'Unrelated control');
		document.body.appendChild(unrelated);
		try {
			const { fixture } = await render(
				`<div brnField><div brnSliderRoot [defaultValue]="50">
					<div brnSliderLabel>Volume</div>
					<div brnSliderControl><div brnSliderThumb></div></div>
				</div></div>`,
				{ imports },
			);
			container.appendChild(fixture.nativeElement);
			const thumb = shadow.querySelector<HTMLInputElement>('input[type="range"]');
			expect(thumb?.id).not.toBe('');
			unrelated.id = thumb?.id ?? '';
			const label = shadow.querySelector<HTMLElement>('[brnSliderLabel]');
			label?.click();
			expect(shadow.activeElement).toBe(thumb);
			expect(unrelated).not.toHaveFocus();
		} finally {
			unrelated.remove();
			host.remove();
		}
	});

	it('focuses a thumb in the light DOM from a label in a shadow root [sld-25]', async () => {
		const host = document.createElement('div');
		const shadow = host.attachShadow({ mode: 'open' });
		const container = document.createElement('div');
		shadow.appendChild(container);
		document.body.appendChild(host);
		try {
			await render(
				`<div brnField><div brnSliderRoot [defaultValue]="50">
					<div brnSliderLabel data-testid="label">Volume</div>
					<div brnSliderControl><input aria-label="Unrelated range" type="range" /><div brnSliderThumb></div></div>
				</div></div>`,
				{ imports },
			);
			const label = screen.getByTestId('label');
			container.appendChild(label);
			label.click();
			expect(inputs()[1]).toHaveFocus();
		} finally {
			host.remove();
		}
	});

	it('does not throw when the label is clicked in a detached root [sld-26]', async () => {
		const errors: unknown[] = [];
		const handleError = (event: ErrorEvent) => {
			event.preventDefault();
			errors.push(event);
		};
		const logged = vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => errors.push(args));
		const { fixture } = await render(
			`<div brnField><div brnSliderRoot [defaultValue]="50">
				<div brnSliderLabel data-testid="label">Volume</div>
				<div brnSliderControl><div brnSliderThumb></div></div>
			</div></div>`,
			{ imports },
		);
		const container = document.createElement('div');
		container.appendChild(fixture.nativeElement);
		window.addEventListener('error', handleError);
		try {
			within(container).getByText('Volume').click();
			await fixture.whenStable();
			expect(errors).toHaveLength(0);
		} finally {
			window.removeEventListener('error', handleError);
			logged.mockRestore();
		}
	});

	it('labels the thumb with the id of the label element [sld-28]', async () => {
		await render(
			`<div brnSliderRoot [defaultValue]="50">
				<div brnSliderLabel id="custom">Volume</div>
				<div brnSliderControl><div brnSliderThumb></div></div>
			</div>`,
			{ imports },
		);
		expect(screen.getByText('Volume')).toHaveAttribute('id', 'custom');
		expect(screen.getByRole('slider')).toHaveAttribute('aria-labelledby', 'custom');
	});

	it('follows a label id that changes after the first render [sld-28]', async () => {
		const { rerender } = await render(
			`<div brnSliderRoot [defaultValue]="50">
				<div brnSliderLabel [id]="labelId">Volume</div>
				<div brnSliderControl><div brnSliderThumb></div></div>
			</div>`,
			{ imports, componentProperties: { labelId: 'first' } },
		);
		expect(screen.getByRole('slider')).toHaveAttribute('aria-labelledby', 'first');
		await rerender({ componentProperties: { labelId: 'second' } });
		expect(screen.getByText('Volume')).toHaveAttribute('id', 'second');
		expect(screen.getByRole('slider')).toHaveAttribute('aria-labelledby', 'second');
	});

	it('does nothing when a Field slider has no thumb to focus [sld-27]', async () => {
		await render(
			`<div brnField><div brnSliderRoot [defaultValue]="50">
				<div brnSliderLabel data-testid="label">Volume</div>
				<div brnSliderControl></div>
			</div></div>`,
			{ imports },
		);
		await userEvent.click(screen.getByTestId('label'));
		expect(document.body).toHaveFocus();
	});
});
