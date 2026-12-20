import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '@spartan-ng/brain/menu-next';
import { BrnContextMenuImports } from '../index';

@Component({
	imports: [BrnContextMenuImports, BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnContextMenu>
			<div brnContextMenuTrigger data-testid="area">
				<div brnMenu>
					<button brnMenuTrigger data-testid="menu-trigger">Open menu</button>
					<div brnMenuPopup *brnMenuPortal data-testid="menu-popup">
						<div brnMenuItem>Menu item</div>
					</div>
				</div>
			</div>
			<div brnMenuPopup *brnMenuPortal data-testid="context-menu-popup">
				<div brnMenuItem>Context item</div>
			</div>
		</div>
	`,
})
class NestedMenuHost {}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

describe('BrnContextMenu with a menu inside it', () => {
	it('opens on ArrowDown on its trigger [ctx-36]', async () => {
		const fixture = TestBed.createComponent(NestedMenuHost);
		await settle(fixture);
		const trigger = find('menu-trigger');
		if (trigger === null) throw new Error('no menu trigger');

		trigger.focus();
		trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
		await settle(fixture);

		expect(find('menu-popup')).not.toBeNull();
		expect(find('context-menu-popup')).toBeNull();
		fixture.destroy();
	});
});
