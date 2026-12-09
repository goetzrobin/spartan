import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type BrnTextDirection, provideBrnTextDirection } from '@spartan-ng/brain/core';
import type { BrnOrientation } from '@spartan-ng/brain/resizable-next';
import { BrnToggle } from '@spartan-ng/brain/toggle-next';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnToggleGroup } from './brn-toggle-group';
import { BRN_TOGGLE_GROUP_VALUELESS_ITEM, type BrnToggleGroupChangeDetails } from './brn-toggle-group-token';

const imports = [BrnToggleGroup, BrnToggle];

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnToggleGroup
			data-testid="toggle-group"
			[value]="value()"
			[defaultValue]="defaultValue"
			[multiple]="multiple()"
			[orientation]="orientation()"
			(valueChange)="changes.push($event)"
			(valueChangeDetails)="asked($event)"
		>
			<button brnToggle value="one">One</button>
			<button brnToggle value="two">Two</button>
			<button brnToggle value="three">Three</button>
		</div>
	`,
})
class Host {
	public readonly value = signal<readonly string[] | undefined>(undefined);
	public defaultValue: readonly string[] = [];
	public readonly multiple = signal(false);
	public readonly orientation = signal<BrnOrientation>('horizontal');
	public readonly cancels = signal(false);
	public readonly changes: (readonly string[])[] = [];

	public asked(details: BrnToggleGroupChangeDetails<string>): void {
		if (this.cancels()) details.cancel();
	}
}

async function host(setup: (instance: Host) => void = () => undefined, direction: BrnTextDirection = 'ltr') {
	TestBed.configureTestingModule({ providers: [provideBrnTextDirection(direction)] });
	const fixture = TestBed.createComponent(Host);
	setup(fixture.componentInstance);
	await fixture.whenStable();
	const [one, two, three] = screen.getAllByRole('button');
	if (one === undefined || two === undefined || three === undefined) throw new Error('three toggles expected');
	return { fixture, instance: fixture.componentInstance, group: screen.getByRole('group'), one, two, three };
}

describe('BrnToggleGroup: Base UI', () => {
	it('renders a `group` [tgg-2]', async () => {
		await render(`<div brnToggleGroup aria-label="My Toggle Group"></div>`, { imports });
		expect(screen.queryByRole('group', { name: 'My Toggle Group' })).not.toBeNull();
	});

	describe('uncontrolled', () => {
		it('pressed state [tgg-3]', async () => {
			const { fixture, one, two } = await host();
			expect(one).toHaveAttribute('aria-pressed', 'false');
			expect(two).toHaveAttribute('aria-pressed', 'false');

			one.click();
			await fixture.whenStable();
			expect(one).toHaveAttribute('aria-pressed', 'true');
			expect(one).toHaveAttribute('data-pressed');
			expect(two).toHaveAttribute('aria-pressed', 'false');

			two.click();
			await fixture.whenStable();
			expect(two).toHaveAttribute('aria-pressed', 'true');
			expect(two).toHaveAttribute('data-pressed');
			expect(one).toHaveAttribute('aria-pressed', 'false');
		});

		it('prop: defaultValue [tgg-4]', async () => {
			const { fixture, one, two } = await host((instance) => {
				instance.defaultValue = ['two'];
			});
			expect(two).toHaveAttribute('aria-pressed', 'true');
			expect(two).toHaveAttribute('data-pressed');
			expect(one).toHaveAttribute('aria-pressed', 'false');

			one.click();
			await fixture.whenStable();
			expect(one).toHaveAttribute('aria-pressed', 'true');
			expect(one).toHaveAttribute('data-pressed');
			expect(two).toHaveAttribute('aria-pressed', 'false');
		});

		it('when Toggles omit value [tgg-5]', async () => {
			const { fixture } = await render(
				`<div brnToggleGroup><button brnToggle>A</button><button brnToggle value="">B</button></div>`,
				{ imports },
			);
			const [one, two] = screen.getAllByRole('button');
			expect(one).toHaveAttribute('aria-pressed', 'false');
			expect(two).toHaveAttribute('aria-pressed', 'false');

			one?.click();
			await fixture.whenStable();
			expect(one).toHaveAttribute('aria-pressed', 'true');
			expect(two).toHaveAttribute('aria-pressed', 'false');

			two?.click();
			await fixture.whenStable();
			expect(one).toHaveAttribute('aria-pressed', 'false');
			expect(two).toHaveAttribute('aria-pressed', 'true');
		});

		it('should warn if Toggle value is not set and ToggleGroup value is defined [tgg-6]', async () => {
			const reported = vi.spyOn(console, 'error').mockImplementation(() => undefined);
			await render(
				`<div brnToggleGroup [defaultValue]="['one']"><button brnToggle>A</button><button brnToggle>B</button></div>`,
				{ imports },
			);
			expect(reported).toHaveBeenCalledExactlyOnceWith(BRN_TOGGLE_GROUP_VALUELESS_ITEM);
			reported.mockRestore();
		});

		it('does not warn when the group is given no value: undefined is not a value', async () => {
			const reported = vi.spyOn(console, 'error').mockImplementation(() => undefined);
			await render(`<div brnToggleGroup [defaultValue]="undefined"><button brnToggle>A</button></div>`, { imports });
			expect(reported).not.toHaveBeenCalled();
			reported.mockRestore();
		});

		it('does not warn about a toggle without a value while the group has no value of its own', async () => {
			const reported = vi.spyOn(console, 'error').mockImplementation(() => undefined);
			await render(`<div brnToggleGroup><button brnToggle>A</button></div>`, { imports });
			expect(reported).not.toHaveBeenCalled();
			reported.mockRestore();
		});
	});

	describe('controlled', () => {
		it('pressed state, controlled [tgg-7]', async () => {
			const { fixture, instance, one, two } = await host((created) => created.value.set(['two']));
			expect(one).toHaveAttribute('aria-pressed', 'false');
			expect(two).toHaveAttribute('aria-pressed', 'true');
			expect(two).toHaveAttribute('data-pressed');

			instance.value.set(['one']);
			await fixture.whenStable();
			expect(one).toHaveAttribute('aria-pressed', 'true');
			expect(one).toHaveAttribute('data-pressed');
			expect(two).toHaveAttribute('aria-pressed', 'false');

			instance.value.set(['two']);
			await fixture.whenStable();
			expect(two).toHaveAttribute('aria-pressed', 'true');
			expect(two).toHaveAttribute('data-pressed');
			expect(one).toHaveAttribute('aria-pressed', 'false');
		});

		it('prop: value [tgg-8]', async () => {
			const { fixture, instance, one, two } = await host((created) => created.value.set(['two']));
			expect(two).toHaveAttribute('aria-pressed', 'true');
			expect(two).toHaveAttribute('data-pressed');
			expect(one).toHaveAttribute('aria-pressed', 'false');

			instance.value.set(['one']);
			await fixture.whenStable();
			expect(one).toHaveAttribute('aria-pressed', 'true');
			expect(one).toHaveAttribute('data-pressed');
			expect(two).toHaveAttribute('aria-pressed', 'false');
		});

		it('a click asks for the change and the items keep showing the bound value', async () => {
			const { fixture, instance, one, two } = await host((created) => created.value.set(['two']));
			one.click();
			await fixture.whenStable();
			expect(instance.changes).toEqual([['one']]);
			expect(one).toHaveAttribute('aria-pressed', 'false');
			expect(two).toHaveAttribute('aria-pressed', 'true');
		});
	});

	describe('prop: disabled', () => {
		it('can disable the whole group [tgg-9]', async () => {
			await render(
				`<div brnToggleGroup disabled><button brnToggle value="one">A</button><button brnToggle value="two">B</button></div>`,
				{ imports },
			);
			const [one, two] = screen.getAllByRole('button');
			expect(one).toHaveAttribute('aria-disabled', 'true');
			expect(one).toHaveAttribute('data-disabled');
			expect(one).toBeDisabled();
			expect(two).toHaveAttribute('aria-disabled', 'true');
			expect(two).toHaveAttribute('data-disabled');
			expect(screen.getByRole('group')).toHaveAttribute('data-disabled');
		});

		it('can disable individual items [tgg-10]', async () => {
			await render(
				`<div brnToggleGroup><button brnToggle value="one">A</button><button brnToggle value="two" disabled>B</button></div>`,
				{ imports },
			);
			const [one, two] = screen.getAllByRole('button');
			expect(one).toHaveAttribute('aria-disabled', 'false');
			expect(one).not.toHaveAttribute('data-disabled');
			expect(two).toHaveAttribute('aria-disabled', 'true');
			expect(two).toHaveAttribute('data-disabled');
			expect(two).toBeDisabled();
			expect(screen.getByRole('group')).not.toHaveAttribute('data-disabled');
		});
	});

	describe('prop: orientation', () => {
		it('vertical [tgg-11]', async () => {
			const { group } = await host((instance) => instance.orientation.set('vertical'));
			expect(group).toHaveAttribute('data-orientation', 'vertical');
		});

		it('does not render aria-orientation on role="group" [tgg-12]', async () => {
			const { group } = await host();
			expect(group).toHaveAttribute('data-orientation', 'horizontal');
			expect(group).not.toHaveAttribute('aria-orientation');
		});
	});

	describe('prop: multiple', () => {
		it('sets data-multiple only when true [tgg-13]', async () => {
			const { fixture, instance, group } = await host();
			expect(group).not.toHaveAttribute('data-multiple');

			instance.multiple.set(true);
			await fixture.whenStable();
			expect(group).toHaveAttribute('data-multiple');

			instance.multiple.set(false);
			await fixture.whenStable();
			expect(group).not.toHaveAttribute('data-multiple');
		});

		it('multiple items can be pressed when true [tgg-14]', async () => {
			const { fixture, one, two } = await host((instance) => {
				instance.multiple.set(true);
				instance.defaultValue = ['one'];
			});
			expect(one).toHaveAttribute('aria-pressed', 'true');
			expect(two).toHaveAttribute('aria-pressed', 'false');

			two.click();
			await fixture.whenStable();
			expect(one).toHaveAttribute('aria-pressed', 'true');
			expect(two).toHaveAttribute('aria-pressed', 'true');
		});

		it('only one item can be pressed when false [tgg-15]', async () => {
			const { fixture, one, two } = await host((instance) => {
				instance.defaultValue = ['one'];
			});
			expect(one).toHaveAttribute('aria-pressed', 'true');
			expect(two).toHaveAttribute('aria-pressed', 'false');

			two.click();
			await fixture.whenStable();
			expect(one).toHaveAttribute('aria-pressed', 'false');
			expect(two).toHaveAttribute('aria-pressed', 'true');
		});

		it('when Toggles omit value, multiple [tgg-16]', async () => {
			const { fixture } = await render(
				`<div brnToggleGroup multiple><button brnToggle value="">A</button><button brnToggle>B</button></div>`,
				{ imports },
			);
			const [one, two] = screen.getAllByRole('button');
			expect(one).toHaveAttribute('aria-pressed', 'false');
			expect(two).toHaveAttribute('aria-pressed', 'false');

			one?.click();
			await fixture.whenStable();
			expect(one).toHaveAttribute('aria-pressed', 'true');
			expect(two).toHaveAttribute('aria-pressed', 'false');

			two?.click();
			await fixture.whenStable();
			expect(one).toHaveAttribute('aria-pressed', 'true');
			expect(two).toHaveAttribute('aria-pressed', 'true');

			one?.click();
			await fixture.whenStable();
			expect(one).toHaveAttribute('aria-pressed', 'false');
			expect(two).toHaveAttribute('aria-pressed', 'true');
		});
	});

	describe('prop: multiple transitions', () => {
		it('preserves selection and roving focus when standalone [tgg-17]', async () => {
			const user = userEvent.setup();
			const { fixture, instance, group, one, two } = await host((created) => {
				created.defaultValue = ['one'];
			});
			expect(group).not.toHaveAttribute('data-multiple');
			expect(one).toHaveAttribute('aria-pressed', 'true');
			expect(two).toHaveAttribute('aria-pressed', 'false');

			await user.keyboard('[Tab][ArrowRight]');
			expect(two).toHaveFocus();

			await user.click(two);
			expect(one).toHaveAttribute('aria-pressed', 'false');
			expect(two).toHaveAttribute('aria-pressed', 'true');

			instance.multiple.set(true);
			await fixture.whenStable();
			expect(group).toHaveAttribute('data-multiple');

			await user.click(one);
			expect(one).toHaveAttribute('aria-pressed', 'true');
			expect(two).toHaveAttribute('aria-pressed', 'true');

			await user.click(two);
			expect(one).toHaveAttribute('aria-pressed', 'true');
			expect(two).toHaveAttribute('aria-pressed', 'false');

			instance.multiple.set(false);
			await fixture.whenStable();
			expect(group).not.toHaveAttribute('data-multiple');

			await user.click(two);
			expect(one).toHaveAttribute('aria-pressed', 'false');
			expect(two).toHaveAttribute('aria-pressed', 'true');

			await user.keyboard('[ArrowLeft]');
			expect(one).toHaveFocus();
		});
	});

	describe('keyboard interactions', () => {
		const arrowKeyCases: {
			direction: BrnTextDirection;
			orientation: BrnOrientation;
			nextKey: string;
			prevKey: string;
			ignoredNextKey: string;
			ignoredPrevKey: string;
		}[] = [
			{
				direction: 'ltr',
				orientation: 'horizontal',
				nextKey: 'ArrowRight',
				prevKey: 'ArrowLeft',
				ignoredNextKey: 'ArrowDown',
				ignoredPrevKey: 'ArrowUp',
			},
			{
				direction: 'ltr',
				orientation: 'vertical',
				nextKey: 'ArrowDown',
				prevKey: 'ArrowUp',
				ignoredNextKey: 'ArrowRight',
				ignoredPrevKey: 'ArrowLeft',
			},
			{
				direction: 'rtl',
				orientation: 'horizontal',
				nextKey: 'ArrowLeft',
				prevKey: 'ArrowRight',
				ignoredNextKey: 'ArrowDown',
				ignoredPrevKey: 'ArrowUp',
			},
			{
				direction: 'rtl',
				orientation: 'vertical',
				nextKey: 'ArrowDown',
				prevKey: 'ArrowUp',
				ignoredNextKey: 'ArrowLeft',
				ignoredPrevKey: 'ArrowRight',
			},
		];

		it.each(arrowKeyCases)(
			'$direction, orientation: $orientation moves focus with arrow keys [tgg-18]',
			async ({ direction, orientation, nextKey, prevKey, ignoredNextKey, ignoredPrevKey }) => {
				const user = userEvent.setup();
				const { one, two, three } = await host((instance) => instance.orientation.set(orientation), direction);

				await user.keyboard('[Tab]');
				expect(one).toHaveAttribute('tabindex', '0');
				expect(one).toHaveFocus();

				await user.keyboard(`[${nextKey}]`);
				expect(two).toHaveAttribute('tabindex', '0');
				expect(two).toHaveFocus();

				await user.keyboard(`[${nextKey}]`);
				expect(three).toHaveAttribute('tabindex', '0');
				expect(three).toHaveFocus();

				await user.keyboard(`[${nextKey}]`);
				expect(one).toHaveAttribute('tabindex', '0');
				expect(one).toHaveFocus();

				await user.keyboard(`[${prevKey}]`);
				expect(three).toHaveAttribute('tabindex', '0');
				expect(three).toHaveFocus();

				await user.keyboard(`[${prevKey}]`);
				expect(two).toHaveAttribute('tabindex', '0');
				expect(two).toHaveFocus();

				await user.keyboard(`[${ignoredNextKey}]`);
				expect(two).toHaveAttribute('tabindex', '0');
				expect(two).toHaveFocus();

				await user.keyboard(`[${ignoredPrevKey}]`);
				expect(two).toHaveAttribute('tabindex', '0');
				expect(two).toHaveFocus();
			},
		);

		it('Home key moves focus to the first item [tgg-19]', async () => {
			const user = userEvent.setup();
			const { one, two, three } = await host();

			await user.keyboard('[Tab]');
			expect(one).toHaveFocus();

			await user.keyboard('[ArrowRight][ArrowRight]');
			expect(three).toHaveFocus();

			await user.keyboard('[Home]');
			expect(one).toHaveAttribute('tabindex', '0');
			expect(one).toHaveFocus();

			await user.keyboard('[ArrowRight]');
			expect(two).toHaveFocus();

			await user.keyboard('[Home]');
			expect(one).toHaveAttribute('tabindex', '0');
			expect(one).toHaveFocus();
		});

		it('End key moves focus to the last item [tgg-20]', async () => {
			const user = userEvent.setup();
			const { one, two, three } = await host();

			await user.keyboard('[Tab]');
			expect(one).toHaveFocus();

			await user.keyboard('[End]');
			expect(three).toHaveAttribute('tabindex', '0');
			expect(three).toHaveFocus();

			await user.keyboard('[ArrowLeft]');
			expect(two).toHaveFocus();

			await user.keyboard('[End]');
			expect(three).toHaveAttribute('tabindex', '0');
			expect(three).toHaveFocus();
		});

		it.each([{ key: 'Enter' }, { key: 'Space' }])('key: $key toggles the pressed state [tgg-21]', async ({ key }) => {
			const user = userEvent.setup();
			const { one } = await host();
			expect(one).toHaveAttribute('aria-pressed', 'false');

			one.focus();
			await user.keyboard(`[${key}]`);
			expect(one).toHaveAttribute('aria-pressed', 'true');

			await user.keyboard(`[${key}]`);
			expect(one).toHaveAttribute('aria-pressed', 'false');
		});
	});

	describe('prop: onValueChange', () => {
		it('fires when an Item is clicked [tgg-22]', async () => {
			const { fixture, instance, one, two } = await host();
			expect(instance.changes).toEqual([]);

			one.click();
			await fixture.whenStable();
			expect(instance.changes).toEqual([['one']]);

			two.click();
			await fixture.whenStable();
			expect(instance.changes).toEqual([['one'], ['two']]);
		});

		it('does not change the value when the event is canceled [tgg-23]', async () => {
			const asked = vi.fn((details: BrnToggleGroupChangeDetails<string>) => {
				details.cancel();
			});
			const { fixture } = await render(
				`<div brnToggleGroup (valueChangeDetails)="asked($event)" (valueChange)="changed($event)">
					<button brnToggle value="one">A</button><button brnToggle value="two">B</button>
				</div>`,
				{ imports, componentProperties: { asked, changed: vi.fn() } },
			);
			const [one] = screen.getAllByRole('button');

			one?.click();
			await fixture.whenStable();
			expect(asked).toHaveBeenCalledTimes(1);
			expect(asked.mock.calls[0]?.[0].value).toEqual(['one']);
			expect(one).toHaveAttribute('aria-pressed', 'false');
		});

		it.each([{ key: 'Enter' }, { key: 'Space' }])('fires when the $key is pressed [tgg-24]', async ({ key }) => {
			const user = userEvent.setup();
			const { instance, one, two } = await host();
			expect(instance.changes).toEqual([]);

			one.focus();
			await user.keyboard(`[${key}]`);
			expect(instance.changes).toEqual([['one']]);

			two.focus();
			await user.keyboard(`[${key}]`);
			expect(instance.changes).toEqual([['one'], ['two']]);
		});
	});
});
