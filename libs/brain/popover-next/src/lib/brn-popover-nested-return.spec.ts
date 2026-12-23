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
				@if (innerRoot()) {
					<div brnPopover [modal]="false" [sideOffset]="12">
						@if (innerTrigger()) {
							<button
								brnPopoverTrigger
								openOnHover
								[delay]="0"
								[closeDelay]="innerCloseDelay()"
								data-testid="inner-trigger"
							>
								Inner
							</button>
						}
						<div brnPopoverPopup *brnPopoverPortal data-testid="inner">Inner content</div>
					</div>
				}
			</div>
		</div>
		<button data-testid="outside">Outside</button>
	`,
})
class NestedReturnHost {
	public readonly closeDelay = signal(40);
	public readonly innerCloseDelay = signal(40);
	public readonly innerRoot = signal(true);
	public readonly innerTrigger = signal(true);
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

function crossGap(from: Element, to: Element): void {
	const start = from.getBoundingClientRect();
	const end = to.getBoundingClientRect();
	const below = end.top >= start.bottom;
	const edge = below ? start.bottom : start.top;
	const far = below ? end.top : end.bottom;
	expect(Math.abs(far - edge)).toBeGreaterThan(8);
	const clientX = start.left + start.width / 2;
	const at = (type: string, clientY: number, relatedTarget: Element | null, bubbles: boolean) =>
		new PointerEvent(type, { pointerType: 'mouse', clientX, clientY, relatedTarget, bubbles });
	from.dispatchEvent(at('pointerleave', edge, get('outer'), false));
	get('outer').dispatchEvent(at('pointerleave', edge, get('outside'), false));
	document.dispatchEvent(at('pointermove', (edge + far) / 2, null, true));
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

	it('keeps both open when the pointer crosses the gap to the inner one without a close delay, and closes both when it leaves', async () => {
		const fixture = TestBed.createComponent(NestedReturnHost);
		fixture.componentInstance.closeDelay.set(0);
		fixture.componentInstance.innerCloseDelay.set(0);
		await settle(fixture);
		pointer('pointerenter', get('outer-trigger'));
		await settle(fixture, 20);
		pointer('pointerleave', get('outer-trigger'), get('outer'));
		pointer('pointerenter', get('outer'));
		pointer('pointerenter', get('inner-trigger'));
		await settle(fixture, 20);
		expect(find('inner')).not.toBeNull();
		crossGap(get('inner-trigger'), get('inner'));
		await wait(5);
		expect([find('outer') !== null, find('inner') !== null]).toEqual([true, true]);
		pointer('pointerenter', get('inner'));
		moveOver(get('inner'));
		await settle(fixture, 60);
		expect([find('outer') !== null, find('inner') !== null]).toEqual([true, true]);
		pointer('pointerleave', get('inner'), get('outside'));
		moveOver(get('outside'));
		await settle(fixture, 60);
		expect([find('outer') !== null, find('inner') !== null]).toEqual([false, false]);
		fixture.destroy();
	});

	async function openBoth(fixture: ComponentFixture<NestedReturnHost>, inner: 'hover' | 'key'): Promise<void> {
		pointer('pointerenter', get('outer-trigger'));
		await settle(fixture, 20);
		pointer('pointerleave', get('outer-trigger'), get('outer'));
		pointer('pointerenter', get('outer'));
		const trigger = get('inner-trigger');
		if (inner === 'hover') pointer('pointerenter', trigger);
		else trigger.click();
		await settle(fixture, 20);
		pointer('pointerleave', get('outer'), get('inner'));
		pointer('pointerenter', get('inner'));
		moveOver(get('inner'));
		await settle(fixture);
		expect([find('outer') !== null, find('inner') !== null]).toEqual([true, true]);
	}

	it('keeps the outer one after Escape closed the inner one, until the pointer moves on the page', async () => {
		const fixture = TestBed.createComponent(NestedReturnHost);
		fixture.componentInstance.innerCloseDelay.set(5000);
		await settle(fixture);
		await openBoth(fixture, 'hover');
		pointer('pointerleave', get('inner'), get('outside'));
		moveOver(get('outside'));
		await settle(fixture, 100);
		expect([find('outer') !== null, find('inner') !== null]).toEqual([true, true]);
		document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
		await settle(fixture, 100);
		expect([find('outer') !== null, find('inner') !== null]).toEqual([true, false]);
		moveOver(get('outside'));
		await settle(fixture, 100);
		expect(find('outer')).toBeNull();
		fixture.destroy();
	});

	it('goes on waiting for an inner one that a press pins after the pointer has left both', async () => {
		const fixture = TestBed.createComponent(NestedReturnHost);
		fixture.componentInstance.innerCloseDelay.set(300);
		await settle(fixture);
		await openBoth(fixture, 'hover');
		pointer('pointerleave', get('inner'), get('outside'));
		moveOver(get('outside'));
		await wait(20);
		get('inner-trigger').click();
		await settle(fixture, 400);
		moveOver(get('outside'));
		await settle(fixture, 100);
		expect([find('outer') !== null, find('inner') !== null]).toEqual([true, true]);
		document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
		await settle(fixture, 100);
		moveOver(get('outside'));
		await settle(fixture, 100);
		expect([find('outer') !== null, find('inner') !== null]).toEqual([false, false]);
		fixture.destroy();
	});

	it.each(['innerRoot', 'innerTrigger'] as const)(
		'does not stay open for ever when the %s goes away while the pointer is on the page',
		async (removed) => {
			const fixture = TestBed.createComponent(NestedReturnHost);
			fixture.componentInstance.innerCloseDelay.set(200);
			await settle(fixture);
			await openBoth(fixture, 'hover');
			pointer('pointerleave', get('inner'), get('outside'));
			moveOver(get('outside'));
			await settle(fixture, 80);
			expect([find('outer') !== null, find('inner') !== null]).toEqual([true, true]);
			fixture.componentInstance[removed].set(false);
			await settle(fixture, 250);
			moveOver(get('outside'));
			await settle(fixture, 100);
			expect([find('outer') !== null, find('inner') !== null]).toEqual([false, false]);
			fixture.destroy();
		},
	);

	it('known difference from Base UI (useHoverPopupInteraction.mjs:61-65 waits for any open one), decided with root-102: closes both on the page when the inner one was opened by a key', async () => {
		const fixture = TestBed.createComponent(NestedReturnHost);
		await settle(fixture);
		await openBoth(fixture, 'key');
		pointer('pointerleave', get('inner'), get('outside'));
		moveOver(get('outside'));
		await settle(fixture, 100);
		expect([find('outer') !== null, find('inner') !== null]).toEqual([false, false]);
		fixture.destroy();
	});
});
