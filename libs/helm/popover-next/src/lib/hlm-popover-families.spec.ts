import {
	ChangeDetectionStrategy,
	Component,
	type EnvironmentProviders,
	type Provider,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
} from '@angular/core';
import { type ComponentFixture, ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { BrnMenuImports, createBrnMenuHandle } from '@spartan-ng/brain/menu-next';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { BrnTooltipImports } from '@spartan-ng/brain/tooltip-next';
import { userEvent } from 'vitest/browser';

const changeDetectionModes: [string, (Provider | EnvironmentProviders)[]][] = [
	['zone', [provideZoneChangeDetection(), { provide: ComponentFixtureAutoDetect, useValue: true }]],
	['zoneless', [provideZonelessChangeDetection()]],
];

@Component({
	imports: [BrnPopoverImports, BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false">
			<button brnPopoverTrigger data-testid="trigger">Popover</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popover">
				<span brnTooltip>
					<button brnTooltipTrigger [delay]="0" data-testid="tooltip-trigger">Tooltip</button>
					<span brnTooltipPopup *brnTooltipPortal data-testid="tooltip">Hint</span>
				</span>
			</div>
		</div>
	`,
})
class TooltipHost {}

@Component({
	imports: [BrnPopoverImports, BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false" defaultOpen (openChange)="changes.push($event)">
			<button brnPopoverTrigger>Popover</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popover">
				<button brnMenuTrigger [handle]="menu" id="menu-trigger-1" payload="1" data-testid="menu-1">Menu 1</button>
				<button brnMenuTrigger [handle]="menu" id="menu-trigger-2" payload="2" data-testid="menu-2">Menu 2</button>
			</div>
			<div brnMenu [handle]="menu" [modal]="false">
				<div brnMenuPopup *brnMenuPortal data-testid="menu">
					<div brnMenuItem data-testid="item">Item {{ menu.payload() }}</div>
				</div>
			</div>
		</div>
	`,
})
class MenuTriggersHost {
	public readonly menu = createBrnMenuHandle<string>();
	public readonly changes: boolean[] = [];
}

@Component({
	imports: [BrnPopoverImports, BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<dialog open #shared>
			<button>Before</button>
			<div brnPopover [modal]="false">
				<button brnPopoverTrigger data-testid="trigger">Toggle</button>
				<button data-testid="focus-target">Save</button>
				<div brnPopoverPopup *brnPopoverPortal="let context; container: shared" data-testid="popover">
					<div brnMenu>
						<button brnMenuTrigger data-testid="menu-trigger">Open nested</button>
						<div brnMenuPopup *brnMenuPortal="let menu; container: shared" data-testid="menu">
							<div brnMenuItem data-testid="item">Item</div>
						</div>
					</div>
				</div>
			</div>
			<button>After</button>
		</dialog>
	`,
})
class SharedContainerHost {}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function until(fixture: ComponentFixture<unknown>, done: () => boolean): Promise<void> {
	for (let attempt = 0; attempt < 40 && !done(); attempt++) {
		await new Promise((resolve) => setTimeout(resolve, 25));
		await settle(fixture);
	}
	expect(done()).toBe(true);
}

function hover(target: Element): void {
	target.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
	target.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', bubbles: true }));
}

describe.each(changeDetectionModes)('BrnPopover with popups of other families (%s)', (_mode, providers) => {
	const fixtures: ComponentFixture<unknown>[] = [];

	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	afterEach(() => {
		for (const fixture of fixtures.splice(0)) fixture.destroy();
	});

	it('closes only a tooltip open inside it on the first Escape, and itself on the next [root-101]', async () => {
		const fixture = TestBed.createComponent(TooltipHost);
		fixtures.push(fixture);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => find('popover') !== null);
		await until(fixture, () => document.activeElement === find('tooltip-trigger'));
		hover(get('tooltip-trigger'));
		await until(fixture, () => find('tooltip') !== null);

		await userEvent.keyboard('{Escape}');
		await until(fixture, () => find('tooltip') === null);
		expect(find('popover')).not.toBeNull();

		await userEvent.keyboard('{Escape}');
		await until(fixture, () => find('popover') === null);
	});

	describe('with two triggers of one nested menu', () => {
		let fixture: ComponentFixture<MenuTriggersHost>;
		const shows = (text: string) => find('item')?.textContent?.trim() === text;

		beforeEach(async () => {
			fixture = TestBed.createComponent(MenuTriggersHost);
			fixtures.push(fixture);
			await until(fixture, () => find('popover') !== null);
			fixture.componentInstance.changes.splice(0);
			await userEvent.click(get('menu-1'));
			await until(fixture, () => shows('Item 1'));
			expect(get('menu-1').getAttribute('aria-expanded')).toBe('true');
			await userEvent.click(get('menu-2'));
			await until(fixture, () => shows('Item 2'));
		});

		it('keeps the popover open while pressing between the triggers of a nested menu [root-105]', () => {
			expect(get('menu-2').getAttribute('aria-expanded')).toBe('true');
			expect(get('menu-1').getAttribute('aria-expanded')).toBe('false');
			expect(find('popover')).not.toBeNull();
			expect(fixture.componentInstance.changes).toEqual([]);
		});

		it('closes on Escape after a nested menu that switched triggers has closed [root-100]', async () => {
			await userEvent.keyboard('{Escape}');
			await until(fixture, () => find('menu') === null);
			expect(find('popover')).not.toBeNull();

			await userEvent.keyboard('{Escape}');
			await until(fixture, () => find('popover') === null);
		});
	});

	it.each([
		{ name: 'Escape', key: '{Escape}' },
		{ name: 'choosing an item', key: '{Enter}' },
	])(
		'keeps the popover content tabbable after closing a nested menu with $name using a shared container [root-91]',
		async ({ key }) => {
			const fixture = TestBed.createComponent(SharedContainerHost);
			fixtures.push(fixture);
			await settle(fixture);
			get('trigger').focus();
			await userEvent.keyboard('{Enter}');
			await until(fixture, () => find('popover') !== null);
			get('menu-trigger').focus();
			await userEvent.keyboard('{Enter}');
			await until(fixture, () => document.activeElement === find('item'));

			await userEvent.keyboard(key);
			await until(fixture, () => find('menu') === null && document.activeElement === get('menu-trigger'));
			expect(get('menu-trigger').getAttribute('tabindex')).not.toBe('-1');

			await userEvent.keyboard('{Tab}');
			expect(document.activeElement).toBe(get('focus-target'));
		},
	);
});
