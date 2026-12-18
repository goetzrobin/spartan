import { ChangeDetectionStrategy, Component, Directive, inject, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPlacement } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenu, BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

@Component({
	selector: 'brn-test-close-from-content',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button (click)="_menu.api.close()" data-testid="close-from-content">Close</button>
	`,
})
class CloseFromContent {
	protected readonly _menu = inject(BrnMenu);
}

@Component({
	imports: [BrnMenuImports, CloseFromContent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<brn-test-close-from-content />
				<button brnMenuItem>Item</button>
			</div>
		</div>
	`,
})
class CloseFromContentHost {}

@Directive({ selector: '[brnTestPlacementProbe]', exportAs: 'brnTestPlacementProbe' })
class PlacementProbe {
	private readonly _menu = inject(BrnMenu);
	public readonly placement = (): BrnPlacement | null => this._menu.api.placement();
}

@Component({
	imports: [BrnMenuImports, PlacementProbe],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="height: 100vh; display: flex; align-items: flex-end; padding-left: 40px">
			<div brnMenu side="bottom" align="start">
				<button brnMenuTrigger data-testid="trigger">Open</button>
				<div brnMenuPopup *brnMenuPortal brnTestPlacementProbe data-testid="menu" style="height: 200px">
					<button brnMenuItem>Item</button>
				</div>
			</div>
		</div>
	`,
})
class FlipHost {
	public readonly probe = viewChild(PlacementProbe);
}

describe('BrnMenu opened and closed from code', () => {
	let fixture: ComponentFixture<unknown>;

	async function create<T>(host: new () => T): Promise<ComponentFixture<T>> {
		const created = TestBed.createComponent(host);
		fixture = created;
		await settle(created);
		return created;
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('closes when content calls close() on the injected menu [ngmenu-238]', async () => {
		await create(CloseFromContentHost);
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(find('menu')).not.toBeNull());

		await userEvent.click(get('close-from-content'));
		await until(fixture, () => expect(find('menu')).toBeNull());
	});

	it('exposes the flipped placement to content that injects the menu [ngmenu-241]', async () => {
		const flip = await create(FlipHost);
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(get('menu').getAttribute('data-side')).toBe('top');
			expect(get('menu').getAttribute('data-align')).toBe('start');
			expect(flip.componentInstance.probe()?.placement()).toEqual({
				side: 'top',
				physicalSide: 'top',
				align: 'start',
			});
		});
	});
});
