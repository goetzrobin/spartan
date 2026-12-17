import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnTabsImports } from '../index';
import { focus, mount, settle, tabs } from './brn-tabs-testing.test';

function tabAt(index: number): HTMLElement {
	const tab = tabs()[index];
	if (tab === undefined) throw new Error(`no tab at ${index}`);
	return tab;
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs defaultValue="overview">
			<div brnTabsList>
				<a brnTabsTrigger value="overview" href="#overview">Overview</a>
				<a brnTabsTrigger value="details" href="#details">Details</a>
			</div>
		</div>
	`,
})
class Anchors {}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs>
			<button brnTabsTrigger value="1">Tab 1</button>
		</div>
	`,
})
class OutsideList {}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [defaultValue]="0" (valueChange)="changes.push($event)">
			<div brnTabsList activateOnFocus>
				<button brnTabsTrigger [value]="0">One</button>
				<button brnTabsTrigger [value]="1" [disabled]="disabledSecond()">Two</button>
			</div>
		</div>
	`,
})
class TwoTabs {
	public readonly changes: unknown[] = [];
	public readonly disabledSecond = signal(false);
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [defaultValue]="0">
			<div brnTabsList [activateOnFocus]="false">
				<button brnTabsTrigger [value]="0">One</button>
				<button brnTabsTrigger [value]="1">Two</button>
			</div>
		</div>
	`,
})
class Manual {}

function pointer(type: string, target: HTMLElement, button: number): void {
	target.dispatchEvent(
		new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, button, pointerType: 'mouse' }),
	);
}

describe('Base UI <Tabs.Tab />', () => {
	describe('prop: nativeButton', () => {
		it('renders as an anchor and toggles selection when `nativeButton` is false [tab-137]', async () => {
			const fixture = await mount(Anchors);
			const first = tabAt(0);
			const second = tabAt(1);
			expect(first.tagName).toBe('A');
			expect(first).not.toHaveAttribute('type');
			expect(first).toHaveAttribute('aria-selected', 'true');
			expect(second).toHaveAttribute('aria-selected', 'false');

			await userEvent.click(second);
			await settle(fixture);

			expect(first).toHaveAttribute('aria-selected', 'false');
			expect(second).toHaveAttribute('aria-selected', 'true');
		});
	});

	it('throws a descriptive error when rendered outside <Tabs.List> [tab-140]', () => {
		expect(() => TestBed.createComponent(OutsideList)).toThrow(
			'BrnTabsList: the tabs trigger must be placed inside an element with brnTabsList.',
		);
	});

	describe('pointer interaction', () => {
		it('does not re-commit the value when the active tab is pressed [tab-141]', async () => {
			const fixture = await mount(TwoTabs);
			const firstTab = tabAt(0);

			await userEvent.click(firstTab);
			await settle(fixture);

			expect(fixture.componentInstance.changes).toEqual([]);
			expect(firstTab).toHaveAttribute('aria-selected', 'true');
		});

		it('does not activate a disabled tab that is pressed and focused [tab-142]', async () => {
			const fixture = await mount(TwoTabs, (host) => {
				host.disabledSecond.set(true);
			});
			const firstTab = tabAt(0);
			const secondTab = tabAt(1);

			await userEvent.click(secondTab, { force: true });
			await settle(fixture);
			await focus(fixture, secondTab);

			expect(secondTab).toHaveFocus();
			expect(fixture.componentInstance.changes).toEqual([]);
			expect(firstTab).toHaveAttribute('aria-selected', 'true');
			expect(secondTab).toHaveAttribute('aria-selected', 'false');
		});

		it('does not activate a tab focused by a held secondary-button press [tab-143]', async () => {
			const fixture = await mount(TwoTabs);
			const secondTab = tabAt(1);

			pointer('pointerdown', secondTab, 2);
			secondTab.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 2 }));
			await focus(fixture, secondTab);

			expect(secondTab).toHaveFocus();
			expect(fixture.componentInstance.changes).toEqual([]);
			expect(secondTab).toHaveAttribute('aria-selected', 'false');
		});

		it('activates on focus again once a secondary-button press has ended [tab-144]', async () => {
			const fixture = await mount(TwoTabs);
			const firstTab = tabAt(0);
			const secondTab = tabAt(1);

			await userEvent.click(secondTab, { button: 'right' });
			await settle(fixture);

			expect(fixture.componentInstance.changes).toEqual([]);

			await focus(fixture, firstTab);
			await userEvent.keyboard('{ArrowRight}');
			await settle(fixture);

			expect(fixture.componentInstance.changes).toEqual([1]);
			expect(secondTab).toHaveAttribute('aria-selected', 'true');
		});

		it('activates on focus again once a secondary-button press is cancelled [tab-145]', async () => {
			const fixture = await mount(TwoTabs);
			const firstTab = tabAt(0);
			const secondTab = tabAt(1);

			pointer('pointerdown', secondTab, 2);
			pointer('pointercancel', secondTab, 0);

			await focus(fixture, firstTab);
			await userEvent.keyboard('{ArrowRight}');
			await settle(fixture);

			expect(fixture.componentInstance.changes).toEqual([1]);
			expect(secondTab).toHaveAttribute('aria-selected', 'true');
		});
	});

	describe('keyboard activation', () => {
		it.each([
			['Enter', '{Enter}'],
			['Space', ' '],
		])('activates the focused tab with %s when `activateOnFocus` is false [tab-146]', async (_label, key) => {
			const fixture = await mount(Manual);
			const firstTab = tabAt(0);
			const secondTab = tabAt(1);
			await focus(fixture, firstTab);
			await userEvent.keyboard('{ArrowRight}');
			await settle(fixture);

			expect(secondTab).toHaveFocus();
			expect(secondTab).toHaveAttribute('aria-selected', 'false');

			await userEvent.keyboard(key);
			await settle(fixture);

			expect(secondTab).toHaveAttribute('aria-selected', 'true');
			expect(firstTab).toHaveAttribute('aria-selected', 'false');
		});
	});
});
