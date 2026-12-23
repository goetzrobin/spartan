import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnContextMenuImports } from '../index';

@Component({
	imports: [BrnContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnContextMenu>
			<div brnContextMenuTrigger data-testid="area" style="height: 60px">Area</div>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="more">More</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu">
						<button brnMenuItem data-testid="deep">Deep</button>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class SubmenuHost {}

const element = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);

const left = (id: string) => element(id)?.getBoundingClientRect().left ?? Number.NaN;

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
	}
}

function openAt(x: number): void {
	element('area')?.dispatchEvent(
		new PointerEvent('contextmenu', { clientX: x, clientY: 20, button: 2, bubbles: true, cancelable: true }),
	);
}

describe('a context menu whose area is pressed again while a submenu is open', () => {
	it('leaves the focus in the submenu', async () => {
		const fixture = TestBed.createComponent(SubmenuHost);
		await settle(fixture);
		openAt(20);
		await settle(fixture);
		element('more')?.focus();
		await userEvent.keyboard('{ArrowRight}');
		await settle(fixture);
		expect(element('submenu')?.contains(document.activeElement)).toBe(true);
		const before = left('menu');
		openAt(40);
		await settle(fixture);
		await expect.poll(() => left('menu') - before).toBeCloseTo(20, 0);
		expect(element('submenu')).not.toBeNull();
		expect(element('submenu')?.contains(document.activeElement)).toBe(true);
		fixture.destroy();
	});
});
