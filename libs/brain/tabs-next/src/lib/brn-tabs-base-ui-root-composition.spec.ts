import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { BrnDialogImports } from '@spartan-ng/brain/dialog-next';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { itemsOf } from '@spartan-ng/brain/testing';
import { userEvent } from 'vitest/browser';
import { BrnTabsImports } from '../index';
import { find, focus, get, mount, press, settle, tabs } from './brn-tabs-testing.test';

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs defaultValue="outer-1">
			<div brnTabsList data-testid="outer-list">
				<button brnTabsTrigger value="outer-1">Outer 1</button>
				<button brnTabsTrigger value="outer-2">Outer 2</button>
			</div>
			<div *brnTabsPresence="'outer-1'" brnTabsContent data-testid="outer-panel-1">
				<div brnTabs defaultValue="inner-1">
					<div brnTabsList data-testid="inner-list">
						<button brnTabsTrigger value="inner-1">Inner 1</button>
						<button brnTabsTrigger value="inner-2">Inner 2</button>
					</div>
					<div *brnTabsPresence="'inner-1'" brnTabsContent data-testid="inner-panel-1">Inner panel 1</div>
					<div *brnTabsPresence="'inner-2'" brnTabsContent data-testid="inner-panel-2">Inner panel 2</div>
				</div>
			</div>
			<div *brnTabsPresence="'outer-2'" brnTabsContent data-testid="outer-panel-2">Outer panel 2</div>
		</div>
	`,
})
class Nested {}

@Component({
	imports: [BrnTabsImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="popup">
				<div brnTabs defaultValue="overview">
					<div brnTabsList>
						<button brnTabsTrigger value="overview" data-testid="overview">Overview</button>
						<button brnTabsTrigger value="projects" data-testid="projects">Projects</button>
						<button brnTabsTrigger value="account" data-testid="account">Account</button>
					</div>
					<div *brnTabsPresence="'overview'" brnTabsContent></div>
					<div *brnTabsPresence="'projects'" brnTabsContent></div>
					<div *brnTabsPresence="'account'" brnTabsContent></div>
				</div>
			</div>
		</div>
	`,
})
class InPopover {}

@Component({
	imports: [BrnTabsImports, BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog>
			<button brnDialogTrigger data-testid="trigger">Open</button>
			<div brnDialogContent *brnDialogPortal data-testid="popup">
				<div brnTabs defaultValue="overview">
					<div brnTabsList>
						<button brnTabsTrigger value="overview" data-testid="overview">Overview</button>
						<button brnTabsTrigger value="projects" data-testid="projects">Projects</button>
						<button brnTabsTrigger value="account" data-testid="account">Account</button>
					</div>
					<div *brnTabsPresence="'overview'" brnTabsContent></div>
					<div *brnTabsPresence="'projects'" brnTabsContent></div>
					<div *brnTabsPresence="'account'" brnTabsContent></div>
				</div>
			</div>
		</div>
	`,
})
class InDialog {}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="value()" (valueChange)="changed($event)">
			<div brnTabsList [activateOnFocus]="activateOnFocus()">
				<button brnTabsTrigger [value]="0">First</button>
				<button brnTabsTrigger [value]="1" disabled>Disabled</button>
				<button brnTabsTrigger [value]="2">Third</button>
			</div>
		</div>
	`,
})
class AsyncControlled {
	public readonly value = signal<number | null>(0);
	public readonly activateOnFocus = signal(false);
	public readonly changes: unknown[] = [];

	public changed(next: number | null): void {
		this.changes.push(next);
		void Promise.resolve().then(() => {
			this.value.set(next);
		});
	}
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="value()">
			<div brnTabsList>
				<button brnTabsTrigger [value]="0">Tab 1</button>
				<button brnTabsTrigger [value]="1">Tab 2</button>
				<button brnTabsTrigger [value]="2">Tab 3</button>
			</div>
		</div>
	`,
})
class External {
	public readonly value = signal(0);
}

function tabsIn(testId: string): HTMLElement[] {
	return Array.from(get(testId).querySelectorAll<HTMLElement>('[role="tab"]'));
}

async function keyboard(fixture: ComponentFixture<unknown>, keys: string): Promise<void> {
	await userEvent.keyboard(keys);
	await settle(fixture);
}

async function openPopup(fixture: ComponentFixture<unknown>): Promise<void> {
	await userEvent.click(get('trigger'));
	await settle(fixture);
	await expect.poll(() => document.activeElement).toBe(get('overview'));
}

describe('Base UI <Tabs.Root /> nested tabs', () => {
	it('keeps a nested root independent from the one hosting its panel [tab-130]', async () => {
		const fixture = await mount(Nested);

		const [outerTab1, outerTab2] = itemsOf(tabsIn('outer-list'), 2, 'tabsIn("outer-list")');
		const [innerTab1, innerTab2] = itemsOf(tabsIn('inner-list'), 2, 'tabsIn("inner-list")');
		expect(tabsIn('outer-list')).toHaveLength(2);
		expect(tabsIn('inner-list')).toHaveLength(2);

		const outerPanel1 = get('outer-panel-1');
		const innerPanel1 = get('inner-panel-1');

		expect(outerPanel1.id).not.toBe('');
		expect(innerPanel1.id).not.toBe('');
		expect(outerTab1).toHaveAttribute('aria-controls', outerPanel1.id);
		expect(innerTab1).toHaveAttribute('aria-controls', innerPanel1.id);
		expect(innerPanel1).toHaveAttribute('aria-labelledby', innerTab1.id);

		await focus(fixture, innerTab1);
		await keyboard(fixture, '{ArrowRight}');

		expect(innerTab2).toHaveFocus();
		expect(innerTab2).toHaveAttribute('aria-selected', 'false');

		await keyboard(fixture, '{Enter}');

		expect(innerTab2).toHaveAttribute('aria-selected', 'true');
		expect(get('inner-panel-2')).not.toHaveAttribute('hidden');
		expect(outerTab1).toHaveAttribute('aria-selected', 'true');
		expect(outerTab2).toHaveAttribute('aria-selected', 'false');

		await userEvent.click(outerTab2);
		await settle(fixture);

		expect(find('inner-list')).toBe(null);
		expect(get('outer-panel-2')).not.toHaveAttribute('hidden');
	});
});

describe('Base UI <Tabs.Root /> popups', () => {
	it('works inside Popover [tab-131]', async () => {
		const fixture = await mount(InPopover);
		await openPopup(fixture);
		expect(get('overview')).toHaveFocus();

		await keyboard(fixture, '{ArrowRight}');

		await expect.poll(() => document.activeElement).toBe(get('projects'));
		expect(get('popup')).toBeTruthy();
	});

	it('works inside Dialog [tab-132]', async () => {
		const fixture = await mount(InDialog);
		await openPopup(fixture);
		expect(get('overview')).toHaveFocus();

		await keyboard(fixture, '{ArrowRight}');

		await expect.poll(() => document.activeElement).toBe(get('projects'));
		expect(get('popup')).toBeTruthy();
	});
});

describe('Base UI <Tabs.Root /> highlight synchronization on external value change relative to focus', () => {
	it.each([true, false])(
		'keeps controlled async activation and focus aligned with activateOnFocus=%s [tab-133]',
		async (activateOnFocus) => {
			const fixture = await mount(AsyncControlled, (host) => host.activateOnFocus.set(activateOnFocus));
			const host = fixture.componentInstance;
			const [firstTab, disabledTab, thirdTab] = itemsOf(tabs(), 3, 'tabs()');

			await focus(fixture, firstTab);
			await keyboard(fixture, '{ArrowRight}');
			expect(disabledTab).toHaveFocus();
			expect(firstTab).toHaveAttribute('aria-selected', 'true');

			await userEvent.keyboard('{ArrowRight}');
			expect(thirdTab).toHaveFocus();

			expect(host.changes).toEqual(activateOnFocus ? [2] : []);
			if (!activateOnFocus) {
				await userEvent.keyboard('{Enter}');
			}

			await settle(fixture);
			await expect.poll(() => thirdTab.getAttribute('aria-selected')).toBe('true');
			expect(thirdTab).toHaveFocus();
			expect(host.changes).toEqual([2]);
		},
	);

	it('when focus is outside the tablist, highlight follows the new active tab (tabIndex=0 moves) [tab-134]', async () => {
		const fixture = await mount(External);
		const [firstTab, secondTab, thirdTab] = itemsOf(tabs(), 3, 'tabs()');

		expect(firstTab.tabIndex).toBe(0);

		fixture.componentInstance.value.set(2);
		await settle(fixture);

		expect(firstTab.tabIndex).toBe(-1);
		expect(secondTab.tabIndex).toBe(-1);
		expect(thirdTab.tabIndex).toBe(0);

		fixture.componentInstance.value.set(1);
		await settle(fixture);

		expect(firstTab.tabIndex).toBe(-1);
		expect(secondTab.tabIndex).toBe(0);
		expect(thirdTab.tabIndex).toBe(-1);
	});

	it('when focus is inside the tablist, highlight stays put on external change and arrow keys continue from the focused tab [tab-135]', async () => {
		const fixture = await mount(External);
		const [firstTab, secondTab, thirdTab] = itemsOf(tabs(), 3, 'tabs()');

		await focus(fixture, firstTab);
		expect(firstTab.tabIndex).toBe(0);

		fixture.componentInstance.value.set(2);
		await settle(fixture);

		expect(firstTab.tabIndex).toBe(0);
		expect(secondTab.tabIndex).toBe(-1);
		expect(thirdTab.tabIndex).toBe(-1);
		expect(firstTab).toHaveAttribute('aria-selected', 'false');
		expect(thirdTab).toHaveAttribute('aria-selected', 'true');

		await press(fixture, 'ArrowRight');

		expect(secondTab).toHaveFocus();
		expect(thirdTab).toHaveAttribute('aria-selected', 'true');
		expect(secondTab).toHaveAttribute('aria-selected', 'false');
	});
});
