import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { createBrnMenuHandle } from './brn-menu-handle';
import type { BrnMenuTriggerMode } from './brn-menu-handle-fixture.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (mode() === 'detached') {
			<button brnMenuTrigger [handle]="handle" data-testid="trigger-1">Trigger 1</button>
			<button brnMenuTrigger [handle]="handle" data-testid="trigger-2">Trigger 2</button>
		}
		<div brnMenu [handle]="mode() === 'detached' ? handle : undefined">
			@if (mode() === 'contained') {
				<button brnMenuTrigger data-testid="trigger-1">Trigger 1</button>
				<button brnMenuTrigger data-testid="trigger-2">Trigger 2</button>
			}
			<div brnMenuPopup *brnMenuPortal data-testid="level-1">
				<div brnMenuItem data-testid="item-1">Item 1</div>
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="submenu-trigger-1" [openOnHover]="openOnHover()">Level 2</div>
					<div brnMenuPopup *brnMenuPortal data-testid="level-2">
						<div brnMenuItem data-testid="item-2">Item 2</div>
						<ng-container brnSubmenu>
							<div brnSubmenuTrigger data-testid="submenu-trigger-2" [openOnHover]="openOnHover()">Level 3</div>
							<div brnMenuPopup *brnMenuPortal data-testid="level-3">
								<div brnMenuItem data-testid="deep-item">Deep Item</div>
							</div>
						</ng-container>
					</div>
				</ng-container>
			</div>
		</div>
		<button type="button" data-testid="outside" style="position: fixed; right: 8px; bottom: 8px">Outside</button>
	`,
})
class TwoTriggerNestedHost {
	public readonly mode = signal<BrnMenuTriggerMode>('contained');
	public readonly openOnHover = signal(true);
	public readonly handle = createBrnMenuHandle();
}

describe.each<BrnMenuTriggerMode>(['contained', 'detached'])('BrnMenu nested menus with %s triggers', (mode) => {
	let fixture: ComponentFixture<TwoTriggerNestedHost>;

	async function create(openOnHover: boolean): Promise<void> {
		fixture = TestBed.createComponent(TwoTriggerNestedHost);
		fixture.componentInstance.mode.set(mode);
		fixture.componentInstance.openOnHover.set(openOnHover);
		await settle(fixture);
	}

	async function openWithKeysToSubmenuTrigger(): Promise<void> {
		await userEvent.click(get('trigger-1'));
		await until(fixture, () => {
			expect(focused()).toBe('level-1');
		});
		await userEvent.keyboard('[ArrowDown]');
		await userEvent.keyboard('[ArrowDown]');
		await until(fixture, () => {
			expect(focused()).toBe('submenu-trigger-1');
		});
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('supports keyboard navigation regardless of which trigger opened the menu [menu-506]', async () => {
		await create(true);
		await openWithKeysToSubmenuTrigger();

		await userEvent.keyboard('[ArrowRight]');
		await until(fixture, () => {
			expect(focused()).toBe('item-2');
		});

		await userEvent.keyboard('[ArrowLeft]');
		await until(fixture, () => {
			expect(find('level-2')).toBeNull();
		});
		expect(focused()).toBe('submenu-trigger-1');

		await userEvent.keyboard('[Escape]');
		await until(fixture, () => {
			expect(find('level-1')).toBeNull();
		});

		await userEvent.click(get('trigger-2'));
		await until(fixture, () => {
			expect(find('level-1')).not.toBeNull();
		});
	});

	it('opens a submenu on click when hover is disabled [menu-507]', async () => {
		await create(false);
		await userEvent.click(get('trigger-1'));
		await until(fixture, () => {
			expect(find('level-1')).not.toBeNull();
		});
		expect(find('level-2')).toBeNull();

		await userEvent.click(get('submenu-trigger-1'));
		await until(fixture, () => {
			expect(find('item-2')).not.toBeNull();
		});
		expect(get('item-2').textContent?.trim()).toBe('Item 2');

		await userEvent.click(get('item-2'));
		await until(fixture, () => {
			expect(find('level-1')).toBeNull();
		});

		await userEvent.click(get('trigger-2'));
		await until(fixture, () => {
			expect(find('level-1')).not.toBeNull();
		});
		expect(find('level-2')).toBeNull();
	});

	it('closes every level when clicking outside the deepest submenu [menu-508]', async () => {
		await create(true);
		await openWithKeysToSubmenuTrigger();

		await userEvent.keyboard('[ArrowRight]');
		await until(fixture, () => {
			expect(focused()).toBe('item-2');
		});
		await userEvent.keyboard('[ArrowDown]');
		await until(fixture, () => {
			expect(focused()).toBe('submenu-trigger-2');
		});
		await userEvent.keyboard('[ArrowRight]');
		await until(fixture, () => {
			expect(find('level-3')).not.toBeNull();
		});

		await userEvent.click(get('outside'), { force: true });
		await until(fixture, () => {
			expect(find('level-1')).toBeNull();
		});
		expect(find('level-2')).toBeNull();
		expect(find('level-3')).toBeNull();
	});
});
