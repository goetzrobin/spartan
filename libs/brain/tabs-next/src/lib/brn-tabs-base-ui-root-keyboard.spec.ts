import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type BrnTextDirection, provideBrnTextDirection } from '@spartan-ng/brain/core';
import { itemAt, itemsOf } from '@spartan-ng/brain/testing';
import { userEvent } from 'vitest/browser';
import { BrnTabsImports } from '../index';
import { focus, get, mount, panels, press, selected, settle, tabIndexes, tabs } from './brn-tabs-testing.test';

type Orientation = 'horizontal' | 'vertical';

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [attr.dir]="dir()">
			<div brnTabs [value]="value()" [orientation]="orientation()" (valueChange)="changes.push($event)">
				<div brnTabsList data-testid="list" [activateOnFocus]="activateOnFocus()" (keydown)="keys.push($event)">
					<button brnTabsTrigger [value]="0" [disabled]="disabled() === 0">Tab 1</button>
					<button brnTabsTrigger [value]="1" [disabled]="disabled() === 1">Tab 2</button>
					<button brnTabsTrigger [value]="2" [disabled]="disabled() === 2">Tab 3</button>
				</div>
			</div>
		</div>
	`,
})
class Controlled {
	public readonly value = signal(0);
	public readonly orientation = signal<Orientation>('horizontal');
	public readonly dir = signal<BrnTextDirection | null>(null);
	public readonly activateOnFocus = signal<boolean | undefined>(undefined);
	public readonly disabled = signal<number | null>(null);
	public readonly changes: unknown[] = [];
	public readonly keys: KeyboardEvent[] = [];
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="0" orientation="vertical">
			<div brnTabsList data-testid="list"></div>
		</div>
	`,
})
class Vertical {}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [defaultValue]="0">
			<div brnTabsList>
				<button brnTabsTrigger [value]="0" data-testid="tab-1">Tab 1</button>
				<button brnTabsTrigger [value]="1" data-testid="tab-2" [disabled]="disabled()">Tab 2</button>
				<button brnTabsTrigger [value]="2" data-testid="tab-3">Tab 3</button>
			</div>
			<div brnTabsContent [value]="0">Panel 1</div>
			<div brnTabsContent [value]="1">Panel 2</div>
			<div brnTabsContent [value]="2">Panel 3</div>
		</div>
	`,
})
class Pointer {
	public readonly disabled = signal(false);
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [defaultValue]="0">
			<div brnTabsList>
				<button brnTabsTrigger [value]="0">Tab 1</button>
				<button brnTabsTrigger [value]="1">Tab 2</button>
			</div>
		</div>
	`,
})
class TwoTabs {}

interface ListCase {
	readonly name: string;
	readonly orientation: Orientation;
	readonly provided: BrnTextDirection | null;
	readonly dir: BrnTextDirection | null;
	readonly previousItemKey: string;
	readonly nextItemKey: string;
}

const LISTS: readonly ListCase[] = [
	{
		name: 'horizontal ltr',
		orientation: 'horizontal',
		provided: 'ltr',
		dir: null,
		previousItemKey: 'ArrowLeft',
		nextItemKey: 'ArrowRight',
	},
	{
		name: 'horizontal rtl (provideBrnTextDirection)',
		orientation: 'horizontal',
		provided: 'rtl',
		dir: null,
		previousItemKey: 'ArrowRight',
		nextItemKey: 'ArrowLeft',
	},
	{
		name: 'horizontal rtl (dir ancestor)',
		orientation: 'horizontal',
		provided: null,
		dir: 'rtl',
		previousItemKey: 'ArrowRight',
		nextItemKey: 'ArrowLeft',
	},
	{
		name: 'vertical',
		orientation: 'vertical',
		provided: null,
		dir: null,
		previousItemKey: 'ArrowUp',
		nextItemKey: 'ArrowDown',
	},
];

interface Setup {
	readonly value: number;
	readonly activateOnFocus?: boolean;
	readonly disabled?: number;
}

async function render(list: Pick<ListCase, 'orientation' | 'provided' | 'dir'>, setup: Setup) {
	if (list.provided !== null) {
		TestBed.configureTestingModule({ providers: [provideBrnTextDirection(list.provided)] });
	}
	const fixture: ComponentFixture<Controlled> = await mount(Controlled, (host) => {
		host.value.set(setup.value);
		host.orientation.set(list.orientation);
		host.dir.set(list.dir);
		host.activateOnFocus.set(setup.activateOnFocus);
		host.disabled.set(setup.disabled ?? null);
	});
	return { fixture, host: fixture.componentInstance };
}

const LTR = { orientation: 'horizontal', provided: null, dir: null } as const;

function expectOneHandledKey(host: Controlled): void {
	expect(host.keys).toHaveLength(1);
	expect(itemAt(host.keys, 0, 'host.keys').defaultPrevented).toBe(true);
}

describe('Base UI <Tabs.Root /> prop: orientation', () => {
	it('adds the proper aria-orientation when vertical [tab-97]', async () => {
		await mount(Vertical);
		expect(get('list')).toHaveAttribute('role', 'tablist');
		expect(get('list')).toHaveAttribute('aria-orientation', 'vertical');
	});
});

describe('Base UI <Tabs.Root /> pointer navigation', () => {
	it('selects the clicked tab [tab-98]', async () => {
		const fixture = await mount(Pointer);
		await userEvent.click(get('tab-2'));
		await settle(fixture);

		const all = panels();
		expect(all).toHaveLength(3);
		expect(all[0]).toHaveAttribute('hidden');
		expect(all[1]).not.toHaveAttribute('hidden');
		expect(all[2]).toHaveAttribute('hidden');
	});

	it('does not select the clicked disabled tab [tab-99]', async () => {
		const fixture = await mount(Pointer, (host) => host.disabled.set(true));
		expect(get('tab-2')).toHaveAttribute('aria-disabled', 'true');
		await userEvent.click(get('tab-2'), { force: true });
		await settle(fixture);

		const all = panels();
		expect(all).toHaveLength(3);
		expect(all[0]).not.toHaveAttribute('hidden');
		expect(all[1]).toHaveAttribute('hidden');
		expect(all[2]).toHaveAttribute('hidden');
	});
});

describe('Base UI <Tabs.Root /> keyboard navigation when focus is on a tab', () => {
	describe.each(LISTS)('in a $name tablist', (list) => {
		const { previousItemKey, nextItemKey } = list;

		describe(`previous key (${previousItemKey})`, () => {
			it('with activateOnFocus = false moves focus to the last tab without activating it if focus is on the first tab [tab-100]', async () => {
				const { fixture, host } = await render(list, { value: 0, activateOnFocus: false });
				const [firstTab, , lastTab] = itemsOf(tabs(), 3, 'tabs()');
				await focus(fixture, firstTab);

				await press(fixture, previousItemKey);

				expect(lastTab).toHaveFocus();
				expect(host.changes).toHaveLength(0);
				expectOneHandledKey(host);
			});

			it('with activateOnFocus = false moves focus to the previous tab without activating it [tab-101]', async () => {
				const { fixture, host } = await render(list, { value: 1, activateOnFocus: false });
				const [firstTab, secondTab] = itemsOf(tabs(), 2, 'tabs()');
				await focus(fixture, secondTab);

				await press(fixture, previousItemKey);

				expect(firstTab).toHaveFocus();
				expect(host.changes).toHaveLength(0);
				expectOneHandledKey(host);
			});

			it('with activateOnFocus = false moves focus to a disabled tab without activating it [tab-102]', async () => {
				const { fixture, host } = await render(list, { value: 2, activateOnFocus: false, disabled: 1 });
				const [, disabledTab, lastTab] = itemsOf(tabs(), 3, 'tabs()');
				await focus(fixture, lastTab);

				await press(fixture, previousItemKey);

				expect(disabledTab).toHaveFocus();
				expect(host.changes).toHaveLength(0);
				expect(selected()).toEqual(['false', 'false', 'true']);
				expectOneHandledKey(host);
			});

			it('with activateOnFocus = true moves focus to the last tab while activating it if focus is on the first tab [tab-103]', async () => {
				const { fixture, host } = await render(list, { value: 0, activateOnFocus: true });
				const [firstTab, , lastTab] = itemsOf(tabs(), 3, 'tabs()');
				await focus(fixture, firstTab);

				await press(fixture, previousItemKey);

				expect(lastTab).toHaveFocus();
				expect(host.changes).toEqual([2]);
				expectOneHandledKey(host);
			});

			it('with activateOnFocus = true moves focus to the previous tab while activating it [tab-104]', async () => {
				const { fixture, host } = await render(list, { value: 1, activateOnFocus: true });
				const [firstTab, secondTab] = itemsOf(tabs(), 2, 'tabs()');
				await focus(fixture, secondTab);

				await press(fixture, previousItemKey);

				expect(firstTab).toHaveFocus();
				expect(host.changes).toEqual([0]);
				expectOneHandledKey(host);
			});

			it('with the default list moves focus to a disabled tab without activating it [tab-105]', async () => {
				const { fixture, host } = await render(list, { value: 2, disabled: 1 });
				const [, disabledTab, lastTab] = itemsOf(tabs(), 3, 'tabs()');
				await focus(fixture, lastTab);

				await press(fixture, previousItemKey);

				expect(disabledTab).toHaveFocus();
				expect(host.changes).toHaveLength(0);
				expect(selected()).toEqual(['false', 'false', 'true']);
				expectOneHandledKey(host);
			});
		});

		describe(`next key (${nextItemKey})`, () => {
			it('with activateOnFocus = false moves focus to the first tab without activating it if focus is on the last tab [tab-106]', async () => {
				const { fixture, host } = await render(list, { value: 2, activateOnFocus: false });
				const [firstTab, , lastTab] = itemsOf(tabs(), 3, 'tabs()');
				await focus(fixture, lastTab);

				await press(fixture, nextItemKey);

				expect(firstTab).toHaveFocus();
				expect(host.changes).toHaveLength(0);
				expectOneHandledKey(host);
			});

			it('with activateOnFocus = false moves focus to the next tab without activating it [tab-107]', async () => {
				const { fixture, host } = await render(list, { value: 1, activateOnFocus: false });
				const [, secondTab, lastTab] = itemsOf(tabs(), 3, 'tabs()');
				await focus(fixture, secondTab);

				await press(fixture, nextItemKey);

				expect(lastTab).toHaveFocus();
				expect(host.changes).toHaveLength(0);
				expectOneHandledKey(host);
			});

			it('with activateOnFocus = false moves focus to a disabled tab without activating it [tab-108]', async () => {
				const { fixture, host } = await render(list, { value: 0, activateOnFocus: false, disabled: 1 });
				const [firstTab, disabledTab, thirdTab] = itemsOf(tabs(), 3, 'tabs()');
				await focus(fixture, firstTab);

				await press(fixture, nextItemKey);

				expect(disabledTab).toHaveFocus();
				expect(host.changes).toHaveLength(0);
				expectOneHandledKey(host);

				await press(fixture, nextItemKey);
				expect(thirdTab).toHaveFocus();
			});

			it('with activateOnFocus = true moves focus to the first tab while activating it if focus is on the last tab [tab-109]', async () => {
				const { fixture, host } = await render(list, { value: 2, activateOnFocus: true });
				const [firstTab, , lastTab] = itemsOf(tabs(), 3, 'tabs()');
				await focus(fixture, lastTab);

				await press(fixture, nextItemKey);

				expect(firstTab).toHaveFocus();
				expect(host.changes).toEqual([0]);
				expectOneHandledKey(host);
			});

			it('with activateOnFocus = true moves focus to the next tab while activating it [tab-110]', async () => {
				const { fixture, host } = await render(list, { value: 1, activateOnFocus: true });
				const [, secondTab, lastTab] = itemsOf(tabs(), 3, 'tabs()');
				await focus(fixture, secondTab);

				await press(fixture, nextItemKey);

				expect(lastTab).toHaveFocus();
				expect(host.changes).toEqual([2]);
				expectOneHandledKey(host);
			});

			it('with the default list moves focus to a disabled tab without activating it [tab-111]', async () => {
				const { fixture, host } = await render(list, { value: 0, disabled: 1 });
				const [firstTab, disabledTab, thirdTab] = itemsOf(tabs(), 3, 'tabs()');
				await focus(fixture, firstTab);

				await press(fixture, nextItemKey);

				expect(disabledTab).toHaveFocus();
				expect(host.changes).toHaveLength(0);
				expectOneHandledKey(host);

				await press(fixture, nextItemKey);
				expect(thirdTab).toHaveFocus();
			});
		});

		describe('modifier keys', () => {
			it.each(['Shift', 'Control', 'Alt', 'Meta'])(
				'does not move focus when modifier key: %s is pressed [tab-112]',
				async (modifierKey) => {
					const { fixture, host } = await render(list, { value: 0 });
					const [firstTab] = tabs();

					await userEvent.keyboard('{Tab}');
					await settle(fixture);
					expect(firstTab).toHaveFocus();
					expect(host.keys).toHaveLength(0);

					try {
						await userEvent.keyboard(`{${modifierKey}>}{${nextItemKey}}`);
						await settle(fixture);
						expect(firstTab).toHaveFocus();
						expect(host.changes).toHaveLength(0);
						expect(host.keys).toHaveLength(2);
						expect(itemAt(host.keys, 1, 'host.keys').key).toBe(nextItemKey);

						await userEvent.keyboard(`{${modifierKey}>}{${previousItemKey}}`);
						await settle(fixture);
						expect(firstTab).toHaveFocus();
						expect(host.changes).toHaveLength(0);
						expect(host.keys).toHaveLength(4);
						expect(itemAt(host.keys, 3, 'host.keys').key).toBe(previousItemKey);
						expect(tabIndexes()).toEqual(['0', '-1', '-1']);
					} finally {
						await userEvent.keyboard(`{/${modifierKey}}`);
					}
				},
			);
		});
	});

	describe('regardless of orientation', () => {
		it('Home with activateOnFocus = false moves focus to the first tab without activating it [tab-113]', async () => {
			const { fixture, host } = await render(LTR, { value: 2, activateOnFocus: false });
			const [firstTab, , lastTab] = itemsOf(tabs(), 3, 'tabs()');
			await focus(fixture, lastTab);

			await press(fixture, 'Home');

			expect(firstTab).toHaveFocus();
			expect(host.changes).toHaveLength(0);
			expectOneHandledKey(host);
		});

		it('Home with activateOnFocus = true moves focus to the first tab while activating it [tab-114]', async () => {
			const { fixture, host } = await render(LTR, { value: 2, activateOnFocus: true });
			const [firstTab, , lastTab] = itemsOf(tabs(), 3, 'tabs()');
			await focus(fixture, lastTab);

			await press(fixture, 'Home');

			expect(firstTab).toHaveFocus();
			expect(host.changes).toEqual([0]);
			expectOneHandledKey(host);
		});

		it.each([false, true])(
			'Home with activateOnFocus = %s moves focus to a disabled tab without activating it [tab-115]',
			async (activateOnFocus) => {
				const { fixture, host } = await render(LTR, { value: 2, activateOnFocus, disabled: 0 });
				const [disabledTab, , lastTab] = itemsOf(tabs(), 3, 'tabs()');
				await focus(fixture, lastTab);

				await press(fixture, 'Home');

				expect(disabledTab).toHaveFocus();
				expect(host.changes).toHaveLength(0);
				expectOneHandledKey(host);
			},
		);

		it('End with activateOnFocus = false moves focus to the last tab without activating it [tab-116]', async () => {
			const { fixture, host } = await render(LTR, { value: 0, activateOnFocus: false });
			const [firstTab, , lastTab] = itemsOf(tabs(), 3, 'tabs()');
			await focus(fixture, firstTab);

			await press(fixture, 'End');

			expect(lastTab).toHaveFocus();
			expect(host.changes).toHaveLength(0);
			expectOneHandledKey(host);
		});

		it('End with activateOnFocus = true moves focus to the last tab while activating it [tab-117]', async () => {
			const { fixture, host } = await render(LTR, { value: 0, activateOnFocus: true });
			const [firstTab, , lastTab] = itemsOf(tabs(), 3, 'tabs()');
			await focus(fixture, firstTab);

			await press(fixture, 'End');

			expect(lastTab).toHaveFocus();
			expect(host.changes).toEqual([2]);
			expectOneHandledKey(host);
		});

		it.each([false, true])(
			'End with activateOnFocus = %s moves focus to a disabled tab without activating it [tab-118]',
			async (activateOnFocus) => {
				const { fixture, host } = await render(LTR, { value: 0, activateOnFocus, disabled: 2 });
				const [firstTab, , disabledTab] = itemsOf(tabs(), 3, 'tabs()');
				await focus(fixture, firstTab);

				await press(fixture, 'End');

				expect(disabledTab).toHaveFocus();
				expect(host.changes).toHaveLength(0);
				expectOneHandledKey(host);
			},
		);
	});

	it('should allow to focus first tab when there are no active tabs [tab-119]', async () => {
		await mount(TwoTabs);
		expect(tabIndexes()).toEqual(['0', '-1']);
	});
});
