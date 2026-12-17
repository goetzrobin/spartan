import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnAlertDialogImports } from '../index';

@Component({
	imports: [BrnAlertDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAlertDialog>
			<button brnAlertDialogTrigger data-testid="trigger">Open</button>
			<div
				brnAlertDialogPopup
				*brnAlertDialogPortal
				data-testid="popup"
				style="position: fixed; top: 100px; width: 200px"
			>
				<button brnAlertDialogClose data-testid="close">Close</button>
			</div>
		</div>
	`,
})
class NarrowHost {}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => {
			requestAnimationFrame(() => {
				resolve();
			});
		});
	}
}

async function tap(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	const element = get(id);
	element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
	element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	await settle(fixture);
}

const COVERING_GUTTER = 20;
const pageScroll = () => document.documentElement.style.overflow;

describe('BrnAlertDialog page scroll', () => {
	it('locks at once for a touch open of a narrow alert dialog, and unlocks on close', async () => {
		const fixture = TestBed.createComponent(NarrowHost);
		await settle(fixture);
		expect(pageScroll()).toBe('');
		await tap(fixture, 'trigger');
		expect(get('popup').getBoundingClientRect().width).toBeLessThan(
			document.documentElement.clientWidth - COVERING_GUTTER,
		);
		expect(pageScroll()).toBe('hidden');
		await tap(fixture, 'close');
		expect(pageScroll()).toBe('');
		fixture.destroy();
	});
});
