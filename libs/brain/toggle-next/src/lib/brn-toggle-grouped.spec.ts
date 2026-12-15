import { ChangeDetectionStrategy, Component, signal, viewChildren } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnToggleGroup, type BrnToggleGroupChangeDetails } from '@spartan-ng/brain/toggle-group-next';
import { render, screen } from '@testing-library/angular';
import { BrnToggle, type BrnToggleChangeDetails } from './brn-toggle';

const imports = [BrnToggleGroup, BrnToggle];

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnToggleGroup
			[multiple]="multiple()"
			[nullable]="nullable()"
			[disabled]="groupDisabled()"
			(valueChange)="groupChanged($event)"
			(valueChangeDetails)="groupAsked($event)"
		>
			<button
				brnToggle
				#toggle="brnToggle"
				value="one"
				[pressed]="pressedInput()"
				[disabled]="oneDisabled()"
				(pressedChange)="changes.push('one ' + $event)"
				(pressedChangeDetails)="asked('one', $event)"
			>
				One
			</button>
			<button
				brnToggle
				#toggle="brnToggle"
				value="two"
				(pressedChange)="changes.push('two ' + $event)"
				(pressedChangeDetails)="asked('two', $event)"
			>
				Two
			</button>
		</div>
		<button brnToggle data-testid="alone">Alone</button>
	`,
})
class Host {
	public readonly toggles = viewChildren<BrnToggle<string>>('toggle');
	public readonly multiple = signal(false);
	public readonly nullable = signal(true);
	public readonly groupDisabled = signal(false);
	public readonly oneDisabled = signal(false);
	public readonly pressedInput = signal<boolean | undefined>(undefined);
	public readonly toggleCancels = signal(false);
	public readonly groupCancels = signal(false);
	public readonly changes: string[] = [];
	public readonly asks: string[] = [];
	public readonly groupChanges: (readonly string[])[] = [];
	public readonly groupAsks: (readonly string[])[] = [];
	public readonly causes: string[] = [];
	public readonly toggleEvents: Event[] = [];
	public readonly groupEvents: Event[] = [];

	public asked(name: string, details: BrnToggleChangeDetails): void {
		this.asks.push(`${name} ${details.value}`);
		this.toggleEvents.push(details.event);
		if (this.toggleCancels()) details.cancel();
	}

	public onGroupChange: (value: readonly string[]) => void = () => undefined;
	public onGroupAsk: (details: BrnToggleGroupChangeDetails<string>) => void = () => undefined;

	public groupChanged(value: readonly string[]): void {
		this.groupChanges.push(value);
		this.onGroupChange(value);
	}

	public groupAsked(details: BrnToggleGroupChangeDetails<string>): void {
		this.groupAsks.push(details.value);
		this.causes.push(details.event.type);
		this.groupEvents.push(details.event);
		if (this.groupCancels()) details.cancel();
		this.onGroupAsk(details);
	}
}

async function host(setup: (instance: Host) => void = () => undefined) {
	const fixture = TestBed.createComponent(Host);
	setup(fixture.componentInstance);
	await fixture.whenStable();
	const [one, two] = screen.getAllByRole('button');
	if (one === undefined || two === undefined) throw new Error('two toggles expected');
	return { fixture, instance: fixture.componentInstance, one, two, alone: screen.getByTestId('alone') };
}

describe('BrnToggle in a toggle group', () => {
	describe('Base UI: prop: onPressedChange', () => {
		it('canceling in a grouped Toggle prevents the group value from changing [tgl-6]', async () => {
			const onValueChange = vi.fn();
			const { fixture } = await render(
				`<div brnToggleGroup (valueChange)="onValueChange($event)" (valueChangeDetails)="onValueChange($event.value)">
					<button brnToggle value="one" (pressedChangeDetails)="$event.cancel()">One</button>
					<button brnToggle value="two">Two</button>
				</div>`,
				{ imports, componentProperties: { onValueChange } },
			);
			const [one] = screen.getAllByRole('button');

			one?.click();
			await fixture.whenStable();
			expect(one).toHaveAttribute('aria-pressed', 'false');
			expect(onValueChange).not.toHaveBeenCalled();
		});
	});

	it('is pressed by the group value, whatever its own pressed input says', async () => {
		const { fixture, instance, one, two } = await host((created) => created.pressedInput.set(true));
		expect(one).toHaveAttribute('aria-pressed', 'false');

		two.click();
		await fixture.whenStable();
		expect(two).toHaveAttribute('aria-pressed', 'true');
		instance.pressedInput.set(false);
		await fixture.whenStable();
		expect(one).toHaveAttribute('aria-pressed', 'false');
		expect(two).toHaveAttribute('aria-pressed', 'true');
	});

	it('asks its own listeners first, then the group, and both in the same click', async () => {
		const { fixture, instance, one } = await host();
		one.click();
		await fixture.whenStable();
		expect(instance.asks).toEqual(['one true']);
		expect(instance.changes).toEqual(['one true']);
		expect(instance.groupAsks).toEqual([['one']]);
		expect(instance.groupChanges).toEqual([['one']]);
		expect(instance.causes).toEqual(['click']);
		expect(one).toHaveAttribute('aria-pressed', 'true');
	});

	it('the group can veto the change of a toggle: the toggle stays as it was', async () => {
		const { fixture, instance, one } = await host((created) => created.groupCancels.set(true));
		one.click();
		await fixture.whenStable();
		expect(instance.asks).toEqual(['one true']);
		expect(instance.groupAsks).toEqual([['one']]);
		expect(instance.groupChanges).toEqual([]);
		expect(instance.changes).toEqual([]);
		expect(one).toHaveAttribute('aria-pressed', 'false');
	});

	it('a toggle the group releases for another one emits no pressedChange: it was not activated', async () => {
		const { fixture, instance, one, two } = await host();
		one.click();
		two.click();
		await fixture.whenStable();
		expect(instance.changes).toEqual(['one true', 'two true']);
		expect(one).toHaveAttribute('aria-pressed', 'false');
		expect(two).toHaveAttribute('aria-pressed', 'true');
	});

	it('asks nothing when the group does not let its last pressed toggle go', async () => {
		const { fixture, instance, one } = await host((created) => created.nullable.set(false));
		one.click();
		await fixture.whenStable();
		expect(instance.asks).toEqual(['one true']);

		one.click();
		await fixture.whenStable();
		expect(instance.asks).toEqual(['one true']);
		expect(instance.changes).toEqual(['one true']);
		expect(instance.groupChanges).toEqual([['one']]);
		expect(one).toHaveAttribute('aria-pressed', 'true');
		expect(one).not.toBeDisabled();
	});

	it('pressedChange comes after the group took the change, also when the group value is bound', async () => {
		const order: string[] = [];
		const { fixture } = await render(
			`<div brnToggleGroup [value]="[]" (valueChange)="order.push('group ' + $event)">
				<button brnToggle value="one" (pressedChange)="order.push('toggle ' + $event)">One</button>
			</div>`,
			{ imports, componentProperties: { order } },
		);
		screen.getByRole('button').click();
		await fixture.whenStable();
		expect(order).toEqual(['group one', 'toggle true']);
		expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');
	});

	it('a toggle() from inside the question of a grouped toggle asks nothing more', async () => {
		const { fixture, instance, one } = await host();
		const first = instance.toggles()[0];
		first?.pressedChangeDetails.subscribe(() => first.toggle());
		one.click();
		await fixture.whenStable();
		expect(instance.asks).toEqual(['one true']);
		expect(instance.groupChanges).toEqual([['one']]);
		expect(one).toHaveAttribute('aria-pressed', 'true');
	});

	it('a toggle pressed from inside the group handler of another one still hears its own change', async () => {
		const { fixture, instance, two } = await host((created) => created.multiple.set(true));
		const [first, second] = instance.toggles();
		instance.onGroupChange = (value) => {
			if (value.length === 1) second?.toggle();
		};
		first?.toggle();
		await fixture.whenStable();
		expect(instance.groupChanges).toEqual([['one'], ['one', 'two']]);
		expect(instance.changes).toEqual(['two true', 'one true']);
		expect(two).toHaveAttribute('aria-pressed', 'true');
	});

	describe('the order of what a grouped toggle and its group emit', () => {
		const template = `<div
				brnToggleGroup
				multiple
				(valueChangeDetails)="order.push('group details ' + $event.value)"
				(valueChange)="order.push('group ' + $event); again($event, second)"
			>
				<button
					brnToggle
					value="one"
					(pressedChangeDetails)="order.push('one details')"
					(pressedChange)="order.push('one ' + $event)"
				>
					One
				</button>
				<button
					brnToggle
					#second="brnToggle"
					value="two"
					(pressedChangeDetails)="order.push('two details')"
					(pressedChange)="order.push('two ' + $event)"
				>
					Two
				</button>
			</div>`;

		it('a press asks the toggle, asks the group, then the group emits, then the toggle', async () => {
			const order: string[] = [];
			const { fixture } = await render(template, {
				imports,
				componentProperties: { order, again: () => undefined },
			});
			screen.getByRole('button', { name: 'One' }).click();
			await fixture.whenStable();
			expect(order).toEqual(['one details', 'group details one', 'group one', 'one true']);
		});

		it('a toggle() from inside the group handler keeps that order for its own change', async () => {
			const order: string[] = [];
			const again = (value: readonly string[], second: BrnToggle<string>): void => {
				if (value.length === 1) second.toggle();
			};
			const { fixture } = await render(template, { imports, componentProperties: { order, again } });
			screen.getByRole('button', { name: 'One' }).click();
			await fixture.whenStable();
			expect(order).toEqual([
				'one details',
				'group details one',
				'group one',
				'two details',
				'group details one,two',
				'group one,two',
				'two true',
				'one true',
			]);
		});
	});

	it('a toggle whose change the group cancels hears nothing, also when the handler presses another one', async () => {
		const { fixture, instance, one, two } = await host((created) => created.multiple.set(true));
		const [, second] = instance.toggles();
		instance.onGroupAsk = (details) => {
			if (details.value.includes('one')) {
				details.cancel();
				second?.toggle();
			}
		};
		one.click();
		await fixture.whenStable();
		expect(instance.groupChanges).toEqual([['two']]);
		expect(instance.changes).toEqual(['two true']);
		expect(one).toHaveAttribute('aria-pressed', 'false');
		expect(two).toHaveAttribute('aria-pressed', 'true');
	});

	it('toggle() goes through the group as a click does, with an event of its own', async () => {
		const { fixture, instance, one, two } = await host((created) => created.multiple.set(true));
		instance.toggles()[0]?.toggle();
		instance.toggles()[1]?.toggle();
		await fixture.whenStable();
		expect(instance.groupChanges).toEqual([['one'], ['one', 'two']]);
		expect(instance.causes).toEqual(['brn', 'brn']);
		expect(one).toHaveAttribute('aria-pressed', 'true');
		expect(two).toHaveAttribute('aria-pressed', 'true');
	});

	it('reports one change with one event, on the toggle and on its group', async () => {
		const { fixture, instance } = await host();
		instance.toggles()[0]?.toggle();
		await fixture.whenStable();
		expect(instance.toggleEvents).toHaveLength(1);
		expect(instance.groupEvents).toHaveLength(1);
		expect(instance.groupEvents[0]).toBe(instance.toggleEvents[0]);
	});

	it('is disabled by itself or by its group, and says so with aria-disabled only inside a group', async () => {
		const { fixture, instance, one, two, alone } = await host();
		expect(one).toHaveAttribute('aria-disabled', 'false');
		expect(alone).not.toHaveAttribute('aria-disabled');

		instance.oneDisabled.set(true);
		await fixture.whenStable();
		expect(one).toBeDisabled();
		expect(one).toHaveAttribute('aria-disabled', 'true');
		expect(two).not.toBeDisabled();

		instance.oneDisabled.set(false);
		instance.groupDisabled.set(true);
		await fixture.whenStable();
		expect(one).toBeDisabled();
		expect(two).toBeDisabled();
		expect(two).toHaveAttribute('data-disabled');
		instance.toggles()[1]?.toggle();
		await fixture.whenStable();
		expect(instance.asks).toEqual([]);
		expect(alone).not.toBeDisabled();
	});

	it('takes the roving tab stop from its group, and has no tabindex on its own', async () => {
		const { fixture, one, two, alone } = await host();
		expect(one).toHaveAttribute('tabindex', '0');
		expect(two).toHaveAttribute('tabindex', '-1');
		expect(alone).not.toHaveAttribute('tabindex');

		two.focus();
		await fixture.whenStable();
		expect(one).toHaveAttribute('tabindex', '-1');
		expect(two).toHaveAttribute('tabindex', '0');
	});
});
