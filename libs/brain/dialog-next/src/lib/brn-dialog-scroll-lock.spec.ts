import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { BrnDialogImports } from '../index';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog [modal]="modal()">
			<button brnDialogTrigger data-testid="trigger">Open</button>
			<div brnDialogPopup *brnDialogPortal data-testid="popup" style="position: fixed; top: 100px; width: 200px">
				<button brnDialogClose data-testid="close">Close</button>
			</div>
		</div>
	`,
})
class DialogHost {
	public readonly modal = signal<boolean | 'trap-focus'>(true);
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="true">
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup" style="position: fixed; top: 100px; width: 200px">
				<button brnPopoverClose data-testid="close">Close</button>
			</div>
		</div>
	`,
})
class PopoverHost {}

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

describe('BrnDialog page scroll', () => {
	it('locks at once for a touch open of a narrow dialog, and unlocks on close', async () => {
		const fixture = TestBed.createComponent(DialogHost);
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

	it.each([false, 'trap-focus' as const])('does not lock when modal is %s', async (modal) => {
		const fixture = TestBed.createComponent(DialogHost);
		fixture.componentInstance.modal.set(modal);
		await settle(fixture);
		await tap(fixture, 'trigger');
		expect(get('popup')).toBeTruthy();
		expect(pageScroll()).toBe('');
		fixture.destroy();
	});

	it('leaves a narrow modal popover unlocked for a touch open, unlike a dialog', async () => {
		const fixture = TestBed.createComponent(PopoverHost);
		await settle(fixture);
		await tap(fixture, 'trigger');
		expect(get('popup')).toBeTruthy();
		expect(pageScroll()).toBe('');
		fixture.destroy();
	});
});
