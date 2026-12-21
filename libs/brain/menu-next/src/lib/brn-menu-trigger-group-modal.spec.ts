import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnMenubarImports } from '@spartan-ng/brain/menubar-next';
import { userEvent } from 'vitest/browser';
import { find, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenubarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="page-button">Page</button>
		<div brnMenubar>
			<div brnMenubarMenu>
				<button brnMenubarTrigger data-testid="file">File</button>
				<div brnMenuPopup *brnMenuPortal data-testid="menu"><div brnMenuItem>Item</div></div>
			</div>
			<div brnMenubarMenu>
				<button brnMenubarTrigger data-testid="edit">Edit</button>
				<div brnMenuPopup *brnMenuPortal data-testid="edit-menu"><div brnMenuItem>Item</div></div>
			</div>
		</div>
	`,
})
class TriggerGroupHost {}

describe('a menu in a trigger group', () => {
	it('is modal by default, as Base UI makes a menubar menu modal when its menubar is [ngmenu-176]', async () => {
		const fixture = TestBed.createComponent(TriggerGroupHost);
		await settle(fixture);

		await userEvent.click(get('file'));
		await until(fixture, () => {
			expect(find('menu')).not.toBeNull();
		});

		expect(document.querySelectorAll('[data-brn-popover-backdrop]').length).toBe(1);
		expect(document.documentElement.style.overflow).toBe('hidden');
		expect(get('page-button').closest('[inert]')).toBeNull();
		fixture.destroy();
	});
});
