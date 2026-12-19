import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeReason } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenubarImports } from '../index';
import { find, get, settle } from './brn-menubar-testing.test';

const MENU = 'display: block; min-width: 140px; background: white; border: 1px solid black';

@Component({
	imports: [BrnMenubarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenubar style="display: flex; gap: 8px; width: max-content; margin: 60px 200px">
			<div brnMenubarMenu (openChangeDetails)="fileChanges.push([$event.open, $event.reason])">
				<button brnMenubarTrigger data-testid="file">File</button>
				<div brnMenuPopup *brnMenuPortal data-testid="file-menu" style="${MENU}">
					<div brnMenuItem>Open</div>
				</div>
			</div>
			<div brnMenubarMenu>
				<button brnMenubarTrigger data-testid="edit">Edit</button>
				<div brnMenuPopup *brnMenuPortal data-testid="edit-menu" style="${MENU}">
					<div brnMenuItem>Undo</div>
				</div>
			</div>
		</div>
	`,
})
class Host {
	public readonly fileChanges: [boolean, BrnPopoverChangeReason][] = [];
}

describe('BrnMenubar sibling menus', () => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('closes the open menu as a sibling when another trigger is hovered', async () => {
		await userEvent.click(get('file'));
		await settle(fixture);
		await userEvent.hover(get('edit'));
		await settle(fixture);
		expect(find('file-menu')).toBe(null);
		expect(find('edit-menu')).not.toBe(null);
		expect(fixture.componentInstance.fileChanges).toEqual([
			[true, 'trigger-press'],
			[false, 'sibling-open'],
		]);
	});
});
