import { provideBrnTextDirection } from '@spartan-ng/brain/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { checked, imports } from './brn-radio-group-testing.test';

const TWO = `<brn-radio value="1">One</brn-radio><brn-radio value="2">Two</brn-radio>`;
const THREE = `${TWO}<brn-radio value="3">Three</brn-radio>`;

function named(name: string): HTMLElement {
	return screen.getByRole('radio', { name });
}

async function arrow(key: string, from: HTMLElement, detectChanges: () => void): Promise<void> {
	from.focus();
	fireEvent.keyDown(from, { key });
	detectChanges();
}

describe('BrnRadioGroup, ng-primitives radio-primitive: keyboard', () => {
	describe('keyboard navigation', () => {
		it.each([
			{ id: 'ngrg-33', orientation: 'horizontal', key: 'ArrowRight', from: 'One', to: 'Two', value: '2' },
			{ id: 'ngrg-34', orientation: 'horizontal', key: 'ArrowLeft', from: 'Two', to: 'One', value: '1' },
			{ id: 'ngrg-35', orientation: 'vertical', key: 'ArrowDown', from: 'One', to: 'Two', value: '2' },
			{ id: 'ngrg-36', orientation: 'vertical', key: 'ArrowUp', from: 'Two', to: 'One', value: '1' },
		])(
			'should navigate with $key in $orientation orientation [ngrg-33, ngrg-34, ngrg-35, ngrg-36]',
			async ({ orientation, key, from, to, value }) => {
				const valueChange = vi.fn();
				const view = await render(
					`<div brnRadioGroup [orientation]="orientation" (valueChange)="valueChange($event)">${THREE}</div>`,
					{ imports, componentProperties: { valueChange, orientation } },
				);
				await arrow(key, named(from), view.detectChanges);
				expect(named(to)).toHaveFocus();
				expect(valueChange).toHaveBeenCalledWith(value);
				expect(named(to)).toHaveAttribute('data-checked', '');
			},
		);

		it('leaves Home and End to the page, as Base UI does [ng-rg-14]', async () => {
			const valueChange = vi.fn();
			const view = await render(`<div brnRadioGroup (valueChange)="valueChange($event)">${THREE}</div>`, {
				imports,
				componentProperties: { valueChange },
			});
			const two = named('Two');
			two.focus();
			expect(fireEvent.keyDown(two, { key: 'End' })).toBe(true);
			expect(fireEvent.keyDown(two, { key: 'Home' })).toBe(true);
			view.detectChanges();
			expect(two).toHaveFocus();
			expect(valueChange).not.toHaveBeenCalled();
		});

		it('should skip disabled items during navigation [ngrg-38]', async () => {
			const valueChange = vi.fn();
			const view = await render(
				`<div brnRadioGroup (valueChange)="valueChange($event)">
					<brn-radio value="1">One</brn-radio>
					<brn-radio value="2" disabled>Two</brn-radio>
					<brn-radio value="3">Three</brn-radio>
				</div>`,
				{ imports, componentProperties: { valueChange } },
			);
			await arrow('ArrowRight', named('One'), view.detectChanges);
			expect(named('Three')).toHaveFocus();
			expect(valueChange).toHaveBeenCalledWith('3');
		});

		it('should not select via click when the group is disabled [ngrg-39]', async () => {
			const valueChange = vi.fn();
			await render(`<div brnRadioGroup disabled (valueChange)="valueChange($event)">${TWO}</div>`, {
				imports,
				componentProperties: { valueChange },
			});
			fireEvent.click(named('One'));
			expect(valueChange).not.toHaveBeenCalled();
			expect(checked()).toEqual(['false', 'false']);
		});

		it('should not navigate when the group is disabled [ngrg-40]', async () => {
			const valueChange = vi.fn();
			const view = await render(`<div brnRadioGroup disabled (valueChange)="valueChange($event)">${TWO}</div>`, {
				imports,
				componentProperties: { valueChange },
			});
			fireEvent.keyDown(named('One'), { key: 'ArrowRight' });
			view.detectChanges();
			expect(named('Two')).not.toHaveFocus();
			expect(valueChange).not.toHaveBeenCalled();
		});

		it('should wrap to the first item past the last (ArrowRight) [ngrg-41]', async () => {
			const valueChange = vi.fn();
			const view = await render(`<div brnRadioGroup (valueChange)="valueChange($event)">${THREE}</div>`, {
				imports,
				componentProperties: { valueChange },
			});
			await arrow('ArrowRight', named('Three'), view.detectChanges);
			expect(named('One')).toHaveFocus();
			expect(valueChange).toHaveBeenCalledWith('1');
		});

		it('should wrap to the last item before the first (ArrowLeft) [ngrg-42]', async () => {
			const valueChange = vi.fn();
			const view = await render(`<div brnRadioGroup (valueChange)="valueChange($event)">${THREE}</div>`, {
				imports,
				componentProperties: { valueChange },
			});
			await arrow('ArrowLeft', named('One'), view.detectChanges);
			expect(named('Three')).toHaveFocus();
			expect(valueChange).toHaveBeenCalledWith('3');
		});

		it.each([
			{ orientation: 'horizontal', keys: ['ArrowDown', 'ArrowUp'] },
			{ orientation: 'vertical', keys: ['ArrowRight', 'ArrowLeft'] },
		])('should ignore the other axis in $orientation orientation [ngrg-43, ngrg-44]', async ({ orientation, keys }) => {
			const valueChange = vi.fn();
			const view = await render(
				`<div brnRadioGroup [orientation]="orientation" (valueChange)="valueChange($event)">${THREE}</div>`,
				{ imports, componentProperties: { valueChange, orientation } },
			);
			for (const key of keys) await arrow(key, named('Two'), view.detectChanges);
			expect(named('Two')).toHaveFocus();
			expect(valueChange).not.toHaveBeenCalled();
		});
	});

	describe('direction (RTL)', () => {
		it.each([
			{ id: 'ngrg-45', key: 'ArrowLeft', from: 'One', to: 'Two' },
			{ id: 'ngrg-46', key: 'ArrowRight', from: 'Two', to: 'One' },
		])('should move from $from to $to on $key in horizontal RTL [ngrg-45, ngrg-46]', async ({ key, from, to }) => {
			const view = await render(`<div brnRadioGroup orientation="horizontal">${THREE}</div>`, {
				imports,
				providers: [provideBrnTextDirection('rtl')],
			});
			await arrow(key, named(from), view.detectChanges);
			expect(named(to)).toHaveFocus();
			expect(named(to)).toHaveAttribute('data-checked', '');
		});

		it('reads the direction from the dir input and from the DOM [ng-rg-15]', async () => {
			const view = await render(
				`<div brnRadioGroup dir="rtl" data-testid="input">${TWO}</div>
				<div dir="rtl"><div brnRadioGroup><brn-radio value="3">Three</brn-radio><brn-radio value="4">Four</brn-radio></div></div>`,
				{ imports },
			);
			expect(screen.getByTestId('input')).toHaveAttribute('dir', 'rtl');
			await arrow('ArrowLeft', named('One'), view.detectChanges);
			expect(named('Two')).toHaveFocus();
			await arrow('ArrowLeft', named('Three'), view.detectChanges);
			expect(named('Four')).toHaveFocus();
		});
	});
});
