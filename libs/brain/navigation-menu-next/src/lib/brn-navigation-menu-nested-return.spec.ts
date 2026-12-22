import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnNavigationMenuImports } from '../index';
import { find, get, settle } from './brn-navigation-menu-testing.test';

const CLOSE_DELAY = 600;

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu [closeDelay]="600" style="display: block; width: max-content; margin: 40px 200px">
			<ul brnNavigationMenuList style="display: flex; list-style: none; margin: 0">
				<li brnNavigationMenuItem value="item-1">
					<button brnNavigationMenuTrigger data-testid="trigger-1">Item 1</button>
					<ng-template brnNavigationMenuContent>
						<div data-testid="popup-1" style="padding: 8px; width: 240px">
							<div brnNavigationMenu orientation="vertical" [closeDelay]="600">
								<ul brnNavigationMenuList style="list-style: none; margin: 0; padding: 0">
									<li brnNavigationMenuItem value="nested-item-1">
										<button brnNavigationMenuTrigger data-testid="nested-trigger-1">Nested Item 1</button>
										<ng-template brnNavigationMenuContent>
											<div data-testid="nested-popup-1" style="padding: 8px; width: 160px">
												<a brnNavigationMenuLink href="#nested-link-1" data-testid="nested-link-1">Nested Link 1</a>
											</div>
										</ng-template>
									</li>
								</ul>
								<div *brnNavigationMenuPortal brnNavigationMenuPopup><brn-navigation-menu-viewport /></div>
							</div>
						</div>
					</ng-template>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup><brn-navigation-menu-viewport /></div>
		</nav>
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
	`,
})
class NestedReturnHost {}

describe('BrnNavigationMenu with the pointer coming back to a nested popup', () => {
	it('stays open when the pointer slips from the nested popup to the page and comes back in time, and closes when it stays away', async () => {
		const fixture = TestBed.createComponent(NestedReturnHost);
		await settle(fixture);
		const hover = async (id: string, ms = 100) => {
			await userEvent.hover(get(id));
			await settle(fixture, ms);
		};
		await hover('trigger-1');
		await hover('nested-trigger-1');
		await hover('nested-link-1');
		expect(find('popup-1')).not.toBeNull();
		expect(find('nested-popup-1')).not.toBeNull();

		await userEvent.hover(get('after'));
		await hover('nested-link-1', CLOSE_DELAY * 1.5);
		expect(find('popup-1')).not.toBeNull();
		expect(find('nested-popup-1')).not.toBeNull();

		await hover('after', CLOSE_DELAY * 2);
		expect(find('popup-1')).toBeNull();
		expect(find('nested-popup-1')).toBeNull();
		fixture.destroy();
	});
});
