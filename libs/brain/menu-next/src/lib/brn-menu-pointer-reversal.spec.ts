import { ChangeDetectionStrategy, Component, type Provider } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { BrnMenuImports, provideBrnMenuConfig } from '../index';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

interface Point {
	readonly x: number;
	readonly y: number;
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="root-trigger" style="margin: 40px">Open Menu</button>
			<div
				brnMenuPopup
				*brnMenuPortal
				data-testid="root-menu"
				style="display: flex; flex-direction: column; width: 200px; height: 160px; background: white"
			>
				<ng-container brnSubmenu [sideOffset]="4">
					<div
						brnSubmenuTrigger
						[delay]="0"
						[closeOnPointerReversal]="reversal"
						data-testid="submenu-trigger"
						style="height: 32px"
					>
						Open Submenu
					</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu" style="width: 180px; height: 240px; background: white">
						<div brnMenuItem data-testid="submenu-item-1">Submenu Item 1</div>
					</div>
				</ng-container>
				<div brnMenuItem data-testid="item-1" style="height: 40px">Item 1</div>
			</div>
		</div>
	`,
})
class ReversalHost {
	public reversal: boolean | undefined = undefined;
}

const REST_MS = 100;

describe('BrnSubmenuTrigger closeOnPointerReversal', () => {
	let fixture: ComponentFixture<ReversalHost>;

	afterEach(() => {
		vi.useRealTimers();
		fixture.destroy();
	});

	const submenuOpen = () => find('submenu')?.hasAttribute('data-open') ?? false;

	async function moveTo(point: Point): Promise<void> {
		const target = document.elementFromPoint(point.x, point.y) ?? document.body;
		const box = target.getBoundingClientRect();
		await userEvent.hover(target, { position: { x: point.x - box.left, y: point.y - box.top }, force: true });
	}

	async function headForSubmenu(reversal: boolean | undefined, providers: Provider[] = []): Promise<Point> {
		await page.viewport(1000, 700);
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(ReversalHost);
		fixture.componentInstance.reversal = reversal;
		await settle(fixture);
		await userEvent.click(get('root-trigger'));
		await until(fixture, () => expect(find('submenu-trigger')).not.toBeNull());
		const trigger = get('submenu-trigger').getBoundingClientRect();
		await moveTo({ x: trigger.left + 100, y: trigger.top + trigger.height / 2 });
		await until(fixture, () => expect(find('submenu')).not.toBeNull());
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		const row = get('item-1').getBoundingClientRect();
		await moveTo({ x: trigger.left + 100, y: trigger.bottom + 1 });
		const ahead = { x: trigger.left + 150, y: row.top + 10 };
		await moveTo(ahead);
		fixture.detectChanges();
		expect(submenuOpen()).toBe(true);
		return ahead;
	}

	it.each([
		{ by: 'by default', reversal: undefined, closes: undefined },
		{ by: 'when the input overrules the config', reversal: false, closes: true },
	])('keeps the submenu open while the pointer moves back inside the corridor $by', async ({ reversal, closes }) => {
		const ahead = await headForSubmenu(reversal, [provideBrnMenuConfig({ closeOnPointerReversal: closes })]);

		await moveTo({ x: ahead.x - 20, y: ahead.y });
		vi.advanceTimersByTime(REST_MS - 1);
		fixture.detectChanges();

		expect(submenuOpen()).toBe(true);
		expect(focused()).not.toBe('item-1');

		vi.advanceTimersByTime(1);
		fixture.detectChanges();

		expect(submenuOpen()).toBe(false);
		expect(focused()).toBe('item-1');
	});

	it.each([
		{ by: 'with the input', reversal: true, closes: undefined },
		{ by: 'with the config', reversal: undefined, closes: true },
	])('closes the submenu at once when the pointer moves back $by', async ({ reversal, closes }) => {
		const ahead = await headForSubmenu(reversal, [provideBrnMenuConfig({ closeOnPointerReversal: closes })]);

		await moveTo({ x: ahead.x - 20, y: ahead.y });
		vi.advanceTimersByTime(0);
		fixture.detectChanges();

		expect(submenuOpen()).toBe(false);
		expect(find('root-menu')).not.toBeNull();
		expect(focused()).toBe('item-1');
	});

	it('keeps the submenu open when the pointer moves back onto its trigger', async () => {
		const ahead = await headForSubmenu(true);
		const trigger = get('submenu-trigger').getBoundingClientRect();

		await moveTo({ x: ahead.x - 20, y: trigger.top + trigger.height / 2 });
		vi.advanceTimersByTime(300);
		await settle(fixture);

		expect(submenuOpen()).toBe(true);
	});
});
