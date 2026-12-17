import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type BrnTextDirection, provideBrnTextDirection } from '@spartan-ng/brain/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checked, group, imports, inputOf, radios, tabIndexes } from './brn-radio-group-testing.test';

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnRadioGroup [value]="value()">
			@for (option of options(); track option) {
				<brn-radio [value]="option" [attr.data-testid]="option" />
			}
		</div>
	`,
})
class Options {
	public readonly options = signal(['a', 'b']);
	public readonly value = signal('a');
}

const DIRECTIONS: { direction: BrnTextDirection; next: string; previous: string }[] = [
	{ direction: 'ltr', next: 'ArrowRight', previous: 'ArrowLeft' },
	{ direction: 'rtl', next: 'ArrowLeft', previous: 'ArrowRight' },
];

const THREE = `
	<button data-testid="before"></button>
	<div brnRadioGroup><brn-radio value="a" /><brn-radio value="b" /><brn-radio value="c" /></div>
	<button data-testid="after"></button>
`;

describe('BrnRadioGroup, Base UI RadioGroup: keyboard', () => {
	it('should automatically select radio upon navigation [rg-38]', async () => {
		const user = userEvent.setup();
		await render(`<div brnRadioGroup><brn-radio value="a" /><brn-radio value="b" /></div>`, { imports });
		const [a, b] = radios() as [HTMLElement, HTMLElement];
		a.focus();
		expect(group()).not.toHaveAttribute('data-touched');
		expect(a).toHaveAttribute('aria-checked', 'false');
		await user.keyboard('{ArrowDown}');
		expect(a).toHaveAttribute('aria-checked', 'false');
		expect(b).toHaveFocus();
		expect(b).toHaveAttribute('aria-checked', 'true');
		expect(group()).toHaveAttribute('data-touched', '');
	});

	it.each(['metaKey', 'ctrlKey', 'altKey', 'single'])(
		'does not select on refocus after an ignored arrow (%s) [rg-39]',
		async (scenario) => {
			const user = userEvent.setup();
			const changes: unknown[] = [];
			await render(
				`<div brnRadioGroup (valueChange)="changes.push($event)">
					<brn-radio value="a" aria-label="A" />
					<brn-radio value="b" aria-label="B" [disabled]="single" />
				</div>
				<button>Outside</button>`,
				{ imports, componentProperties: { changes, single: scenario === 'single' } },
			);
			const radio = screen.getByRole('radio', { name: 'A' });
			radio.focus();
			fireEvent.keyDown(radio, { key: 'ArrowDown', ...(scenario === 'single' ? {} : { [scenario]: true }) });
			expect(radio).toHaveFocus();
			expect(radio).toHaveAttribute('aria-checked', 'false');
			await user.tab();
			expect(screen.getByRole('button', { name: 'Outside' })).toHaveFocus();
			await user.tab({ shift: true });
			expect(radio).toHaveFocus();
			expect(radio).toHaveAttribute('aria-checked', 'false');
			expect(changes).toEqual([]);
		},
	);

	it('does not select the radio a script focuses after an arrow key that moved nothing [ng-rg-22]', async () => {
		const user = userEvent.setup();
		const changes: unknown[] = [];
		await render(
			`<div brnRadioGroup (valueChange)="changes.push($event)">
				<brn-radio value="a" /><brn-radio value="b" /><brn-radio value="c" />
			</div>`,
			{ imports, componentProperties: { changes } },
		);
		const [a, , c] = radios() as [HTMLElement, HTMLElement, HTMLElement];
		a.focus();
		await user.keyboard('{Control>}{ArrowDown}{/Control}');
		expect(a).toHaveFocus();
		c.focus();
		expect(c).toHaveFocus();
		expect(changes).toEqual([]);
		expect(checked()).toEqual(['false', 'false', 'false']);
		await user.keyboard('{ArrowUp}');
		expect(changes).toEqual(['b']);
	});

	describe.each(DIRECTIONS)('direction: $direction', ({ direction, next, previous }) => {
		it('moves focus with arrow keys and Tab [rg-40]', async () => {
			const user = userEvent.setup();
			await render(THREE, { imports, providers: [provideBrnTextDirection(direction)] });
			const [a, b, c] = radios() as [HTMLElement, HTMLElement, HTMLElement];
			a.focus();
			expect(a).toHaveFocus();
			await user.keyboard('{ArrowDown}');
			expect(b).toHaveFocus();
			await user.keyboard('{ArrowDown}');
			expect(c).toHaveFocus();
			await user.keyboard('{ArrowDown}');
			expect(a).toHaveFocus();
			await user.keyboard('{ArrowUp}');
			expect(c).toHaveFocus();
			await user.keyboard('{ArrowUp}');
			expect(b).toHaveFocus();
			await user.keyboard('{ArrowUp}');
			expect(a).toHaveFocus();
			await user.keyboard(`{${previous}}`);
			expect(c).toHaveFocus();
			await user.keyboard(`{${next}}`);
			expect(a).toHaveFocus();
			await user.tab();
			expect(screen.getByTestId('after')).toHaveFocus();
			await user.tab({ shift: true });
			expect(a).toHaveFocus();
			await user.keyboard(`{${previous}}`);
			expect(c).toHaveFocus();
			await user.tab({ shift: true });
			await user.tab();
			expect(c).toHaveFocus();
		});

		it('when Shift is pressed arrow keys move focus normally [rg-41]', async () => {
			const user = userEvent.setup();
			await render(`<div brnRadioGroup><brn-radio value="a" /><brn-radio value="b" /><brn-radio value="c" /></div>`, {
				imports,
				providers: [provideBrnTextDirection(direction)],
			});
			const [a, b, c] = radios() as [HTMLElement, HTMLElement, HTMLElement];
			await user.keyboard('{Tab}');
			expect(a).toHaveFocus();
			await user.keyboard(`{Shift>}{${next}}`);
			expect(b).toHaveFocus();
			await user.keyboard('{Shift>}{ArrowDown}');
			expect(c).toHaveFocus();
		});
	});

	describe('item removal', () => {
		it('moves the tab stop to the checked radio when the highlighted radio is removed [rg-42]', async () => {
			const user = userEvent.setup();
			const view = await render(Options);
			view.fixture.componentInstance.options.set(['a', 'b', 'c']);
			view.fixture.componentInstance.value.set('b');
			view.detectChanges();
			screen.getByTestId('b').querySelector('button')?.focus();
			await user.keyboard('{ArrowDown}');
			expect(tabIndexes()).toEqual([-1, -1, 0]);
			view.fixture.componentInstance.options.set(['a', 'b']);
			view.detectChanges();
			await view.fixture.whenStable();
			expect(tabIndexes()).toEqual([-1, 0]);
		});
	});

	describe('prop: value', () => {
		it('moves the tab stop to the checked radio when the value changes from outside the group [rg-43]', async () => {
			const user = userEvent.setup();
			const view = await render(Options);
			expect(tabIndexes()).toEqual([0, -1]);
			view.fixture.componentInstance.value.set('b');
			view.detectChanges();
			await user.tab();
			expect(radios()[1]).toHaveFocus();
		});

		it.each([
			{ name: 'first', from: ['a', 'c'], to: ['b', 'c'] },
			{ name: 'last', from: ['c', 'a'], to: ['c', 'b'] },
		])(
			'moves the tab stop to a newly mounted checked radio that replaces the $name radio [rg-44]',
			async ({ from, to }) => {
				const user = userEvent.setup();
				const view = await render(Options, { detectChangesOnRender: false });
				view.fixture.componentInstance.options.set(from);
				view.detectChanges();
				await view.fixture.whenStable();
				expect(screen.getByTestId('a').querySelector('button')?.tabIndex).toBe(0);
				view.fixture.componentInstance.options.set(to);
				view.fixture.componentInstance.value.set('b');
				view.detectChanges();
				await view.fixture.whenStable();
				await user.tab();
				expect(screen.getByTestId('b').querySelector('button')).toHaveFocus();
			},
		);

		it('keeps the tab stop on the focused radio when the value changes [rg-45]', async () => {
			const user = userEvent.setup();
			const view = await render(Options, { detectChangesOnRender: false });
			view.fixture.componentInstance.value.set('b');
			view.detectChanges();
			const [a, b] = radios() as [HTMLElement, HTMLElement];
			await user.tab();
			expect(b).toHaveFocus();
			view.fixture.componentInstance.value.set('a');
			view.detectChanges();
			expect(a).toHaveAttribute('aria-checked', 'true');
			expect(inputOf(a).checked).toBe(true);
			expect(b.tabIndex).toBe(0);
		});
	});

	describe('style hooks', () => {
		it('should apply data-checked and data-unchecked to radio root and indicator [rg-46]', async () => {
			await render(
				`<div brnRadioGroup>
					<brn-radio value="a"><span brnRadioIndicator data-testid="indicator-a"></span></brn-radio>
					<brn-radio value="b"><span brnRadioIndicator data-testid="indicator-b"></span></brn-radio>
				</div>`,
				{ imports },
			);
			const [a, b] = radios() as [HTMLElement, HTMLElement];
			const indicators = [screen.getByTestId('indicator-a'), screen.getByTestId('indicator-b')];
			const expectChecked = (index: number | null): void => {
				[a, b].forEach((radio, position) => {
					const on = position === index ? 'data-checked' : 'data-unchecked';
					const off = position === index ? 'data-unchecked' : 'data-checked';
					for (const element of [radio, indicators[position] as HTMLElement]) {
						expect(element).toHaveAttribute(on, '');
						expect(element).not.toHaveAttribute(off);
					}
				});
			};
			expectChecked(null);
			fireEvent.click(a);
			expectChecked(0);
			fireEvent.click(b);
			expectChecked(1);
			fireEvent.click(a);
			expectChecked(0);
		});

		it('sets tabIndex=0 to the correct element initially [rg-48]', async () => {
			await render(`<div brnRadioGroup defaultValue="b"><brn-radio value="a" /><brn-radio value="b" /></div>`, {
				imports,
			});
			const [a, b] = radios();
			expect(a).not.toHaveAttribute('tabindex', '0');
			expect(b).toHaveAttribute('tabindex', '0');
			expect(checked()).toEqual(['false', 'true']);
		});
	});

	describe('with native <label>', () => {
		it('associates implicitly [rg-49]', async () => {
			const changes: unknown[] = [];
			await render(
				`<div brnRadioGroup (valueChange)="changes.push($event)">
					<label data-testid="label"><brn-radio value="apple" />Apple</label>
					<label data-testid="label"><brn-radio value="banana" />Banana</label>
				</div>`,
				{ imports, componentProperties: { changes } },
			);
			const [first, second] = screen.getAllByTestId('label') as [HTMLElement, HTMLElement];
			fireEvent.click(first);
			expect(changes).toEqual(['apple']);
			fireEvent.click(second);
			expect(changes).toEqual(['apple', 'banana']);
		});

		it('associates explicitly [rg-50]', async () => {
			const changes: unknown[] = [];
			await render(
				`<div brnRadioGroup (valueChange)="changes.push($event)">
					<div><label data-testid="label" for="RadioA">Apple</label><brn-radio value="apple" id="RadioA" /></div>
					<div><label data-testid="label" for="RadioB">Banana</label><brn-radio value="banana" id="RadioB" /></div>
				</div>`,
				{ imports, componentProperties: { changes } },
			);
			const [first, second] = screen.getAllByTestId('label') as [HTMLElement, HTMLElement];
			fireEvent.click(first);
			expect(changes).toEqual(['apple']);
			fireEvent.click(second);
			expect(changes).toEqual(['apple', 'banana']);
		});
	});
});
