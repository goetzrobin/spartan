import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { BrnTabsImports } from '../index';
import { click, focus, mount, press, settle, tabs } from './brn-tabs-testing.test';

function byText(text: string): HTMLElement {
	const tab = tabs().find((candidate) => candidate.textContent.trim() === text);
	if (tab === undefined) throw new Error(`no tab with text ${text}`);
	return tab;
}

function tabAt(index: number): HTMLElement {
	const tab = tabs()[index];
	if (tab === undefined) throw new Error(`no tab at ${index}`);
	return tab;
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [defaultValue]="1">
			<div brnTabsList>
				<button brnTabsTrigger [value]="1">Tab 1</button>
				<button brnTabsTrigger [value]="2">Tab 2</button>
				<button brnTabsTrigger [value]="3">Tab 3</button>
			</div>
		</div>
	`,
})
class Selected {}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="value()">
			<div brnTabsList [loopFocus]="false">
				<button brnTabsTrigger [value]="0">Tab 0</button>
				<button brnTabsTrigger [value]="1">Tab 1</button>
				<button brnTabsTrigger [value]="2">Tab 2</button>
			</div>
		</div>
	`,
})
class NoLoop {
	public readonly value = signal(0);
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="0">
			<div brnTabsList>
				<button brnTabsTrigger [value]="0">Tab 0</button>
				<button brnTabsTrigger [value]="1" disabled>Tab 1</button>
				<button brnTabsTrigger [value]="2">Tab 2</button>
			</div>
		</div>
	`,
})
class DisabledProp {}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="0">
			<div brnTabsList>
				<button brnTabsTrigger [value]="0">Tab 0</button>
				<button brnTabsTrigger [value]="1" [attr.disabled]="''">Tab 1</button>
				<button brnTabsTrigger [value]="2">Tab 2</button>
			</div>
		</div>
	`,
})
class NativelyDisabled {}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [defaultValue]="0">
			<div brnTabsList>
				<button brnTabsTrigger [value]="0">Tab 0</button>
				@if (showMiddleTab()) {
					<button brnTabsTrigger [value]="1">Tab 1</button>
				}
				<button brnTabsTrigger [value]="2" hidden>Tab 2</button>
				<button brnTabsTrigger [value]="3">Tab 3</button>
			</div>
		</div>
	`,
})
class HiddenSuccessor {
	public readonly showMiddleTab = signal(true);
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="2">
			<div brnTabsList>
				<button brnTabsTrigger [value]="0" disabled>Tab 0</button>
				<button brnTabsTrigger [value]="1">Tab 1</button>
				@if (showSelectedTab()) {
					<button brnTabsTrigger [value]="2">Tab 2</button>
				}
			</div>
		</div>
	`,
})
class DisabledFallback {
	public readonly showSelectedTab = signal(true);
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="2">
			<div brnTabsList>
				@if (showFirstTab()) {
					<button brnTabsTrigger [value]="0">Tab 0</button>
				}
				<button brnTabsTrigger [value]="1">Tab 1</button>
				<button brnTabsTrigger [value]="2">Tab 2</button>
			</div>
		</div>
	`,
})
class FocusInside {
	public readonly showFirstTab = signal(true);
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="1">
			<div brnTabsList>
				@if (showFirstTab()) {
					<button brnTabsTrigger [value]="0">Tab 0</button>
				}
				@if (showSelectedTab()) {
					<button brnTabsTrigger [value]="1">Tab 1</button>
				}
				<button brnTabsTrigger [value]="2">Tab 2</button>
				<button brnTabsTrigger [value]="3">Tab 3</button>
			</div>
		</div>
	`,
})
class Successor {
	public readonly showFirstTab = signal(true);
	public readonly showSelectedTab = signal(true);
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [defaultValue]="0">
			<div brnTabsList aria-label="string label">
				<button brnTabsTrigger [value]="0">Tab 0</button>
			</div>
		</div>
	`,
})
class AriaLabel {}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<h3 id="label-id">complex name</h3>
		<div brnTabs [defaultValue]="0">
			<div brnTabsList aria-labelledby="label-id">
				<button brnTabsTrigger [value]="0">Tab 0</button>
			</div>
		</div>
	`,
})
class AriaLabelledBy {}

describe('Base UI <Tabs.List />', () => {
	describe('accessibility attributes', () => {
		it('sets the aria-selected attribute on the active tab [tab-33]', async () => {
			const fixture = await mount(Selected);
			const tab1 = byText('Tab 1');
			const tab2 = byText('Tab 2');
			const tab3 = byText('Tab 3');

			expect(tab1).toHaveAttribute('aria-selected', 'true');
			expect(tab2).toHaveAttribute('aria-selected', 'false');
			expect(tab3).toHaveAttribute('aria-selected', 'false');

			await click(fixture, tab2);

			expect(tab1).toHaveAttribute('aria-selected', 'false');
			expect(tab2).toHaveAttribute('aria-selected', 'true');
			expect(tab3).toHaveAttribute('aria-selected', 'false');

			await click(fixture, tab3);

			expect(tab1).toHaveAttribute('aria-selected', 'false');
			expect(tab2).toHaveAttribute('aria-selected', 'false');
			expect(tab3).toHaveAttribute('aria-selected', 'true');

			await click(fixture, tab1);

			expect(tab1).toHaveAttribute('aria-selected', 'true');
			expect(tab2).toHaveAttribute('aria-selected', 'false');
			expect(tab3).toHaveAttribute('aria-selected', 'false');
		});
	});

	describe('prop: loopFocus', () => {
		it('does not wrap focus past the first tab when `loopFocus` is false [tab-34]', async () => {
			const fixture = await mount(NoLoop);
			const firstTab = tabAt(0);
			const lastTab = tabAt(2);
			await focus(fixture, firstTab);

			await press(fixture, 'ArrowLeft');

			expect(firstTab).toHaveFocus();
			expect(lastTab).not.toHaveFocus();
		});

		it('does not wrap focus past the last tab when `loopFocus` is false [tab-35]', async () => {
			const fixture = await mount(NoLoop, (host) => {
				host.value.set(2);
			});
			const firstTab = tabAt(0);
			const lastTab = tabAt(2);
			await focus(fixture, lastTab);

			await press(fixture, 'ArrowRight');

			expect(lastTab).toHaveFocus();
			expect(firstTab).not.toHaveFocus();
		});
	});

	describe('keyboard navigation', () => {
		it('moves focus to a tab disabled with the `disabled` prop [tab-36]', async () => {
			const fixture = await mount(DisabledProp);
			const firstTab = tabAt(0);
			const disabledTab = tabAt(1);
			await focus(fixture, firstTab);

			await press(fixture, 'ArrowRight');

			expect(disabledTab).toHaveFocus();
		});

		it('skips a natively disabled tab in a single keypress [tab-37]', async () => {
			const fixture = await mount(NativelyDisabled);
			const firstTab = tabAt(0);
			const lastTab = tabAt(2);
			expect(tabAt(1)).toBeDisabled();
			await focus(fixture, firstTab);

			await press(fixture, 'ArrowRight');

			expect(lastTab).toHaveFocus();

			await press(fixture, 'ArrowLeft');

			expect(firstTab).toHaveFocus();
		});
	});

	describe('roving focus after tab removal', () => {
		it('moves the tab stop off a hidden successor when the highlighted tab is removed [tab-38]', async () => {
			const fixture = await mount(HiddenSuccessor);
			const selectedTab = byText('Tab 0');
			await focus(fixture, selectedTab);
			await press(fixture, 'ArrowRight');
			expect(byText('Tab 1')).toHaveFocus();
			expect(byText('Tab 1').tabIndex).toBe(0);

			fixture.componentInstance.showMiddleTab.set(false);
			await settle(fixture);

			expect(tabs().map((tab) => tab.tabIndex)).toEqual([0, -1, -1]);
		});

		it('can fall back to a tab that is focusable when disabled [tab-39]', async () => {
			const fixture = await mount(DisabledFallback);

			fixture.componentInstance.showSelectedTab.set(false);
			await settle(fixture);

			expect(byText('Tab 0')).toHaveAttribute('tabindex', '0');
			expect(byText('Tab 1')).toHaveAttribute('tabindex', '-1');
		});

		it('keeps the tab stop on the selected tab when focus is inside the list [tab-40]', async () => {
			const fixture = await mount(FocusInside);
			const selectedTab = byText('Tab 2');
			await focus(fixture, selectedTab);

			fixture.componentInstance.showFirstTab.set(false);
			await settle(fixture);

			const unselectedTab = tabAt(0);

			expect([unselectedTab.tabIndex, selectedTab.tabIndex]).toEqual([-1, 0]);
		});

		it('keeps tracking a successor through subsequent removals [tab-41]', async () => {
			const fixture = await mount(Successor);

			fixture.componentInstance.showSelectedTab.set(false);
			await settle(fixture);

			expect(byText('Tab 2')).toHaveAttribute('tabindex', '0');

			fixture.componentInstance.showFirstTab.set(false);
			await settle(fixture);

			expect(byText('Tab 2')).toHaveAttribute('tabindex', '0');
			expect(byText('Tab 3')).toHaveAttribute('tabindex', '-1');
		});
	});

	it('can be named via `aria-label` [tab-42]', async () => {
		await mount(AriaLabel);

		expect(document.querySelector('[role="tablist"]')).toHaveAccessibleName('string label');
	});

	it('can be named via `aria-labelledby` [tab-43]', async () => {
		await mount(AriaLabelledBy);

		expect(document.querySelector('[role="tablist"]')).toHaveAccessibleName('complex name');
	});
});
