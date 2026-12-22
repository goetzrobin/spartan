import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false" style="margin: 150px">
			<button brnPopoverTrigger openOnHover [delay]="0" [closeDelay]="closeDelay()" data-testid="outer-trigger">
				Outer
			</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="outer">
				<div brnPopover [modal]="false">
					<button brnPopoverTrigger openOnHover [delay]="0" [closeDelay]="closeDelay()" data-testid="inner-trigger">
						Inner
					</button>
					<div brnPopoverPopup *brnPopoverPortal data-testid="inner">Inner content</div>
				</div>
			</div>
		</div>
		<button data-testid="outside">Outside</button>
	`,
})
class NestedReturnHost {
	public readonly closeDelay = signal(40);
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function settle(fixture: ComponentFixture<unknown>, ms = 0): Promise<void> {
	if (ms > 0) await wait(ms);
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function pointer(type: string, target: Element, relatedTarget: Element | null = null): void {
	target.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', relatedTarget }));
}

function moveOver(target: Element): void {
	target.dispatchEvent(
		new PointerEvent('pointermove', { pointerType: 'mouse', bubbles: true, clientX: 3000, clientY: 3000 }),
	);
}

describe.each(brnChangeDetectionModes)('BrnPopover opened by hover inside another one (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it('keeps both open when the pointer slips from the inner one to the page and comes back in time, and closes both when it stays away', async () => {
		const fixture = TestBed.createComponent(NestedReturnHost);
		await settle(fixture);
		pointer('pointerenter', get('outer-trigger'));
		await settle(fixture, 20);
		pointer('pointerleave', get('outer-trigger'), get('outer'));
		pointer('pointerenter', get('outer'));
		pointer('pointerenter', get('inner-trigger'));
		await settle(fixture, 20);
		pointer('pointerleave', get('inner-trigger'), get('inner'));
		pointer('pointerleave', get('outer'), get('inner'));
		pointer('pointerenter', get('inner'));
		await settle(fixture, 100);
		expect(find('outer')).not.toBeNull();
		expect(find('inner')).not.toBeNull();

		pointer('pointerleave', get('inner'), get('outside'));
		moveOver(get('outside'));
		await wait(5);
		pointer('pointerenter', get('inner'));
		moveOver(get('inner'));
		await settle(fixture, 100);
		expect(find('outer')).not.toBeNull();
		expect(find('inner')).not.toBeNull();

		pointer('pointerleave', get('inner'), get('outside'));
		moveOver(get('outside'));
		await settle(fixture, 100);
		expect(find('outer')).toBeNull();
		expect(find('inner')).toBeNull();
		fixture.destroy();
	});

	it('known difference from Base UI (useHoverPopupInteraction.mjs:61-65 starts no close while the inner one is open): with a close delay of 0, a pointer that crosses a gap to the inner one closes both', async () => {
		const fixture = TestBed.createComponent(NestedReturnHost);
		fixture.componentInstance.closeDelay.set(0);
		await settle(fixture);
		pointer('pointerenter', get('outer-trigger'));
		await settle(fixture, 20);
		pointer('pointerleave', get('outer-trigger'), get('outer'));
		pointer('pointerenter', get('outer'));
		pointer('pointerenter', get('inner-trigger'));
		await settle(fixture, 20);
		expect(find('inner')).not.toBeNull();

		pointer('pointerleave', get('outer'), get('outside'));
		moveOver(get('outside'));
		await settle(fixture, 20);
		expect(find('outer')).toBeNull();
		expect(find('inner')).toBeNull();
		fixture.destroy();
	});
});
