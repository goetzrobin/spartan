import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checked, imports, inputOf, radios, tabIndexes } from './brn-radio-group-testing.test';

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<label for="radio-input-a">Label A</label>
		<label for="radio-input-b">Label B</label>
		<div brnRadioGroup><brn-radio value="a" [id]="id()" /></div>
	`,
})
class Relabelled {
	public readonly id = signal('radio-input-a');
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnRadioGroup defaultValue="b">
			<brn-radio value="a" [disabled]="!enabled().includes('a')" />
			<brn-radio value="b" [disabled]="!enabled().includes('b')" />
		</div>
	`,
})
class Availability {
	public readonly enabled = signal<string[]>([]);
}

describe('BrnRadio, Base UI RadioRoot', () => {
	it('sets checked and unchecked data attributes [rdo-2]', async () => {
		await render(
			`<div brnRadioGroup defaultValue="checked"><brn-radio value="checked" /><brn-radio value="unchecked" /></div>`,
			{ imports },
		);
		const [on, off] = radios();
		expect(on).toHaveAttribute('data-checked');
		expect(on).not.toHaveAttribute('data-unchecked');
		expect(off).toHaveAttribute('data-unchecked');
		expect(off).not.toHaveAttribute('data-checked');
	});

	it('allows `null` value [rdo-4]', async () => {
		await render(`<div brnRadioGroup><brn-radio [value]="null" /><brn-radio value="a" /></div>`, { imports });
		const [radioNull, radioA] = radios() as [HTMLElement, HTMLElement];
		expect(radioNull).toHaveAttribute('aria-checked', 'false');
		fireEvent.click(radioNull);
		expect(radioNull).toHaveAttribute('aria-checked', 'true');
		fireEvent.click(radioA);
		expect(radioNull).toHaveAttribute('aria-checked', 'false');
	});

	it('associates `id` with the native button when `nativeButton=true` [rdo-5]', async () => {
		await render(
			`<label data-testid="label" for="myRadio">A</label>
			<div brnRadioGroup defaultValue="b"><brn-radio value="a" id="myRadio" /><brn-radio value="b" /></div>`,
			{ imports },
		);
		const radioA = radios()[0] as HTMLElement;
		expect(radioA).toHaveAttribute('id', 'myRadio');
		expect(radioA.tagName).toBe('BUTTON');
		expect(inputOf(radioA)).not.toHaveAttribute('id');
		expect(radioA).toHaveAttribute('aria-checked', 'false');
		fireEvent.click(screen.getByTestId('label'));
		expect(radioA).toHaveAttribute('aria-checked', 'true');
	});

	it('sets `aria-labelledby` from a sibling label associated with the hidden input [rdo-6]', async () => {
		await render(
			`<label for="radio-input">Label</label><div brnRadioGroup><brn-radio value="a" id="radio-input" /></div>`,
			{ imports },
		);
		const radio = screen.getByRole<HTMLButtonElement>('radio');
		expect([...radio.labels]).toEqual([screen.getByText('Label')]);
		expect(screen.getByRole('radio', { name: 'Label' })).toBe(radio);
	});

	it('updates fallback `aria-labelledby` when the hidden input id changes [rdo-7]', async () => {
		const view = await render(Relabelled);
		const radio = screen.getByRole<HTMLButtonElement>('radio');
		expect(screen.getByRole('radio', { name: 'Label A' })).toBe(radio);
		view.fixture.componentInstance.id.set('radio-input-b');
		view.detectChanges();
		expect([...radio.labels]).toEqual([screen.getByText('Label B')]);
		expect(screen.getByRole('radio', { name: 'Label B' })).toBe(radio);
	});

	it('prefers `aria-label` over an associated label [rdo-8]', async () => {
		await render(`<div brnRadioGroup><label><brn-radio value="a" aria-label="Apple" />Apple</label></div>`, {
			imports,
		});
		const radio = screen.getByRole('radio');
		expect(radio).not.toHaveAttribute('aria-labelledby');
		expect(radio).toHaveAttribute('aria-label', 'Apple');
		expect(radio.closest('brn-radio')).not.toHaveAttribute('aria-label');
		expect(screen.getByRole('radio', { name: 'Apple' })).toBe(radio);
	});

	describe('prop: onClick', () => {
		it('propagates a single click event to ancestors per user click (nativeButton=%s) [rdo-10]', async () => {
			const clicks: Event[] = [];
			await render(`<div brnRadioGroup><div (click)="clicks.push($event)"><brn-radio value="a" /></div></div>`, {
				imports,
				componentProperties: { clicks },
			});
			fireEvent.click(screen.getByRole('radio'));
			expect(clicks).toHaveLength(1);
			expect(screen.getByRole('radio')).toHaveAttribute('aria-checked', 'true');
		});

		it('does not propagate to ancestors when stopPropagation() is called (nativeButton=%s) [rdo-11]', async () => {
			const clicks: Event[] = [];
			await render(
				`<div brnRadioGroup>
					<div (click)="clicks.push($event)">
						<span (click)="$event.stopPropagation()"><brn-radio value="a" /></span>
					</div>
				</div>`,
				{ imports, componentProperties: { clicks } },
			);
			fireEvent.click(screen.getByRole('radio'));
			expect(clicks).toHaveLength(0);
			expect(screen.getByRole('radio')).toHaveAttribute('aria-checked', 'true');
		});

		it('does not propagate a click to ancestors when selecting with arrow keys [rdo-12]', async () => {
			const user = userEvent.setup();
			const clicks: Event[] = [];
			await render(
				`<div (click)="clicks.push($event)">
					<div brnRadioGroup defaultValue="a"><brn-radio value="a" /><brn-radio value="b" /></div>
				</div>`,
				{ imports, componentProperties: { clicks } },
			);
			await user.click(radios()[0] as HTMLElement);
			clicks.length = 0;
			await user.keyboard('{ArrowDown}');
			expect(checked()).toEqual(['false', 'true']);
			expect(clicks).toHaveLength(0);
		});

		it('does not let a click on the hidden input reach ancestors [ng-rg-5]', async () => {
			const clicks: Event[] = [];
			await render(`<div (click)="clicks.push($event)"><div brnRadioGroup><brn-radio value="a" /></div></div>`, {
				imports,
				componentProperties: { clicks },
			});
			inputOf(screen.getByRole('radio')).click();
			expect(clicks).toHaveLength(0);
		});
	});

	describe('prop: disabled', () => {
		it('has the native disabled attribute and aria-disabled, and cannot take focus [ng-rg-6]', async () => {
			await render(`<div brnRadioGroup><brn-radio value="a" disabled /><brn-radio value="b" /></div>`, { imports });
			const radio = radios()[0] as HTMLElement;
			expect(radio).toBeDisabled();
			expect(radio).toHaveAttribute('aria-disabled', 'true');
			expect(radios()[1]).not.toHaveAttribute('aria-disabled');
			radio.focus();
			expect(radio).not.toHaveFocus();
		});

		it('tabs to the first enabled radio when the checked native button is disabled [rdo-15]', async () => {
			const user = userEvent.setup();
			await render(
				`<div brnRadioGroup defaultValue="b">
					<brn-radio value="a" disabled>A</brn-radio>
					<brn-radio value="b" disabled>B</brn-radio>
					<brn-radio value="c">C</brn-radio>
				</div>`,
				{ imports },
			);
			const [, b, c] = radios() as [HTMLElement, HTMLElement, HTMLElement];
			expect(tabIndexes()).toEqual([-1, -1, 0]);
			await user.tab();
			expect(c).toHaveFocus();
			expect(b).toHaveAttribute('aria-checked', 'true');
			expect(inputOf(b).checked).toBe(true);
		});

		it('moves the tab stop as radios become available or unavailable [rdo-16]', async () => {
			const view = await render(Availability);
			const enable = async (enabled: string[]): Promise<void> => {
				view.fixture.componentInstance.enabled.set(enabled);
				view.detectChanges();
				await view.fixture.whenStable();
			};
			await enable([]);
			expect(tabIndexes()).toEqual([-1, 0]);
			await enable(['a']);
			expect(tabIndexes()).toEqual([0, -1]);
			await enable(['a', 'b']);
			expect(tabIndexes()).toEqual([-1, 0]);
			await enable(['a']);
			expect(tabIndexes()).toEqual([0, -1]);
		});
	});

	describe('prop: readOnly', () => {
		it('acquires the field focused state on focus [rdo-17]', async () => {
			const view = await render(`<div brnRadioGroup data-testid="group"><brn-radio value="a" readonly /></div>`, {
				imports,
			});
			const radio = screen.getByRole('radio');
			radio.focus();
			view.detectChanges();
			expect(screen.getByTestId('group')).toHaveAttribute('data-focused', '');
			expect(radio).toHaveAttribute('data-focused', '');
			expect(radio).toHaveAttribute('data-readonly', '');
			expect(inputOf(radio).readOnly).toBe(true);
		});
	});

	describe('without a group', () => {
		it('is checked only when its value is the empty string, and a click changes nothing [ng-rg-7]', async () => {
			await render(`<brn-radio value="" data-testid="empty" /><brn-radio value="a" data-testid="a" />`, { imports });
			const [empty, a] = radios() as [HTMLElement, HTMLElement];
			expect(checked()).toEqual(['true', 'false']);
			expect(inputOf(empty).checked).toBe(true);
			fireEvent.click(a);
			inputOf(a).click();
			expect(checked()).toEqual(['true', 'false']);
			expect(inputOf(a)).not.toHaveAttribute('name');
		});

		it('is a tab stop of its own, and leaves the tab order when disabled [ng-rg-8]', async () => {
			const user = userEvent.setup();
			await render(`<brn-radio value="a" /><brn-radio value="b" disabled /><brn-radio value="c" />`, { imports });
			const [a, b, c] = radios() as [HTMLElement, HTMLElement, HTMLElement];
			expect(a).not.toHaveAttribute('tabindex');
			expect(b).toHaveAttribute('tabindex', '-1');
			expect(b).toHaveAttribute('aria-disabled', 'true');
			await user.tab();
			expect(a).toHaveFocus();
			await user.keyboard('{ArrowDown}');
			expect(a).toHaveFocus();
			await user.tab();
			expect(c).toHaveFocus();
		});
	});
});
