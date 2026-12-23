import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false">
			<button
				brnPopoverTrigger
				openOnHover
				[delay]="0"
				[closeDelay]="40"
				style="margin: 200px"
				data-testid="outer-trigger"
			>
				Outer
			</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="outer">
				<div brnPopover [modal]="false" [(open)]="innerOpen">
					<button brnPopoverTrigger openOnHover [delay]="0" [closeDelay]="40" data-testid="inner-trigger">Inner</button>
					<div brnPopoverPopup *brnPopoverPortal data-testid="inner">Inner content</div>
				</div>
			</div>
		</div>
		<button data-testid="outside">Outside</button>
	`,
})
class ReopenedInnerHost {
	public readonly innerOpen = signal(false);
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

describe.each(brnChangeDetectionModes)('BrnPopover around one that no pointer holds (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it('closes when the pointer leaves, though the app has opened the inner one again after a hover', async () => {
		const fixture = TestBed.createComponent(ReopenedInnerHost);
		const host = fixture.componentInstance;
		const shown = () => [find('outer') !== null, find('inner') !== null];
		await settle(fixture);
		pointer('pointerenter', get('outer-trigger'));
		await settle(fixture, 20);
		pointer('pointerleave', get('outer-trigger'), get('outer'));
		pointer('pointerenter', get('outer'));
		pointer('pointerenter', get('inner-trigger'));
		await settle(fixture, 20);
		expect(shown()).toEqual([true, true]);
		host.innerOpen.set(false);
		await settle(fixture, 20);
		pointer('pointerleave', get('inner-trigger'), get('outer'));
		await settle(fixture, 60);
		expect(shown()).toEqual([true, false]);
		host.innerOpen.set(true);
		await settle(fixture, 20);
		expect(shown()).toEqual([true, true]);

		pointer('pointerleave', get('outer'), get('outside'));
		moveOver(get('outside'));
		await settle(fixture, 150);
		expect(shown()).toEqual([false, false]);
		fixture.destroy();
	});
});
