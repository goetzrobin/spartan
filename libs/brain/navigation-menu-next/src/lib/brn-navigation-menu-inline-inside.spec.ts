import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnNavigationMenuImports } from '../index';
import { find, get, settle } from './brn-navigation-menu-testing.test';

@Component({
	imports: [BrnNavigationMenuImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false">
			<button
				brnPopoverTrigger
				openOnHover
				[delay]="0"
				[closeDelay]="50"
				style="margin: 40px 200px"
				data-testid="outer"
			>
				Outer
			</button>
			<div *brnPopoverPortal brnPopoverPopup data-testid="popover">
				<nav brnNavigationMenu [closeDelay]="3000" style="display: block; width: max-content">
					<ul brnNavigationMenuList style="display: flex; list-style: none; margin: 0">
						<li brnNavigationMenuItem value="item-1">
							<button brnNavigationMenuTrigger data-testid="trigger-1">Item 1</button>
							<ng-template brnNavigationMenuContent>
								<div data-testid="panel" style="padding: 8px; width: 240px">
									<button data-testid="plain">Plain</button>
								</div>
							</ng-template>
						</li>
					</ul>
					<brn-navigation-menu-viewport />
				</nav>
			</div>
		</div>
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
	`,
})
class InlineInsideHost {}

describe('an inline BrnNavigationMenu inside a popover that hover opened', () => {
	it('does not keep the popover open, as it has no popup of its own', async () => {
		const fixture = TestBed.createComponent(InlineInsideHost);
		await settle(fixture);
		await userEvent.hover(get('outer'));
		await settle(fixture, 100);
		await userEvent.hover(get('trigger-1'));
		await settle(fixture, 200);
		expect([find('popover') !== null, find('panel') !== null]).toEqual([true, true]);
		await userEvent.hover(get('plain'));
		await userEvent.hover(get('after'));
		await settle(fixture, 600);
		expect(find('popover')).toBeNull();
		fixture.destroy();
	});
});
