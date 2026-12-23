import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnNavigationMenuImports } from '../index';
import { find, get, settle } from './brn-navigation-menu-testing.test';

const CLOSE_DELAY = 600;

@Component({
	imports: [BrnNavigationMenuImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav
			brnNavigationMenu
			[closeDelay]="600"
			(openChangeDetails)="reasons.push($event.open + ':' + $event.reason)"
			style="display: block; width: max-content; margin: 40px 200px"
		>
			<ul brnNavigationMenuList style="display: flex; list-style: none; margin: 0">
				<li brnNavigationMenuItem value="item-1">
					<button brnNavigationMenuTrigger data-testid="trigger-1">Item 1</button>
					<ng-template brnNavigationMenuContent>
						<div data-testid="popup-1" style="padding: 8px; width: 240px">
							<button data-testid="plain">Plain</button>
							<div brnPopover [modal]="false">
								<button brnPopoverTrigger openOnHover [delay]="0" [closeDelay]="600" data-testid="popover-trigger">
									Popover
								</button>
								<div *brnPopoverPortal brnPopoverPopup data-testid="popover">
									<button data-testid="inside">Inside</button>
								</div>
							</div>
						</div>
					</ng-template>
				</li>
			</ul>
			@if (inline()) {
				<brn-navigation-menu-viewport />
			} @else {
				<div *brnNavigationMenuPortal brnNavigationMenuPopup><brn-navigation-menu-viewport /></div>
			}
		</nav>
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
	`,
})
class InlinePopoverHost {
	public readonly inline = signal(true);
	public readonly reasons: string[] = [];
}

describe.each([true, false])('a BrnNavigationMenu (inline: %s) with a popover opened by hover inside it', (inline) => {
	it('stays open when the popover opens and while the pointer is on it', async () => {
		const fixture = TestBed.createComponent(InlinePopoverHost);
		const host = fixture.componentInstance;
		host.inline.set(inline);
		await settle(fixture);
		await userEvent.hover(get('trigger-1'));
		await settle(fixture, 100);
		await userEvent.hover(get('popover-trigger'));
		await settle(fixture, 100);
		const open = { reasons: ['true:trigger-hover'], popover: true };
		expect({ reasons: host.reasons, popover: find('popover') !== null }).toEqual(open);
		await userEvent.hover(get('inside'));
		await settle(fixture, CLOSE_DELAY * 1.5);
		expect({ reasons: host.reasons, popover: find('popover') !== null }).toEqual(open);
		fixture.destroy();
	});
});
