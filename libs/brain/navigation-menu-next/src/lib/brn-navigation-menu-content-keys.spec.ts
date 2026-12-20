import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnNavigationMenuImports } from '../index';
import { find, get, settle } from './brn-navigation-menu-testing.test';

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu style="display: block; width: max-content; margin: 40px">
			<ul brnNavigationMenuList style="display: flex; gap: 8px; list-style: none; margin: 0">
				<li brnNavigationMenuItem value="item-1">
					<button brnNavigationMenuTrigger data-testid="item-1">Item 1</button>
					<ng-template brnNavigationMenuContent>
						<a brnNavigationMenuLink href="#link-1" data-testid="link-1">Link 1</a>
					</ng-template>
				</li>
				<li brnNavigationMenuItem value="item-2">
					<button brnNavigationMenuTrigger data-testid="item-2">Item 2</button>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup style="display: block">
				<brn-navigation-menu-viewport />
			</div>
		</nav>
	`,
})
class OneLinkHost {}

describe('BrnNavigationMenu content keys', () => {
	let fixture: ComponentFixture<OneLinkHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(OneLinkHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('does not move focus to the next trigger with arrow keys pressed inside the content [nav-144]', async () => {
		await userEvent.click(get('item-1'));
		for (let attempt = 0; attempt < 40 && find('link-1') === null; attempt++) await settle(fixture, 25);
		const link = get('link-1');
		link.focus();
		expect(document.activeElement).toBe(link);

		await userEvent.keyboard('{ArrowRight}');
		await settle(fixture);

		expect(document.activeElement).toBe(link);
		expect(document.activeElement).not.toBe(get('item-2'));
	});
});
