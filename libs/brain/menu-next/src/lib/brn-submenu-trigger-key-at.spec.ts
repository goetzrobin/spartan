import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopoverTriggerCell } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { press } from './brn-menu-filter-testing.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';
import { pointedAt, renderFilterParent } from './brn-submenu-filter-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" [defaultOpen]="true">
			<button brnMenuTrigger data-testid="trigger">File</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="share">Share</div>
					<div brnMenuPopup *brnMenuPortal data-testid="share-menu">
						<div brnMenuItem data-testid="mail">Mail</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class PlainHost {}

describe('the trigger cell of a submenu trigger', () => {
	it('is told that a key went down on the active descendant when it comes from the input [menu-247]', async () => {
		const keyDown = vi.spyOn(BrnPopoverTriggerCell.prototype, 'keyDown');
		const fixture = await renderFilterParent();
		await press(fixture, '{ArrowDown}');
		expect(pointedAt('input')).toBe('folder-trigger');
		keyDown.mockClear();
		await press(fixture, '{ArrowRight}');
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		expect(keyDown.mock.calls).toEqual([['active-descendant']]);
		keyDown.mockRestore();
	});

	it('is told that a key went down on the trigger when the trigger has the focus', async () => {
		const keyDown = vi.spyOn(BrnPopoverTriggerCell.prototype, 'keyDown');
		const fixture = TestBed.createComponent(PlainHost);
		await settle(fixture);
		get('share').focus();
		await settle(fixture);
		keyDown.mockClear();
		await userEvent.keyboard('{ArrowRight}');
		await until(fixture, () => expect(find('share-menu')).not.toBeNull());
		expect(keyDown.mock.calls).toEqual([['trigger']]);
		keyDown.mockRestore();
		fixture.destroy();
	});
});
