import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopover, type BrnPopoverChangeDetails, BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false" [open]="open()" (openChangeDetails)="changed($event)">
			<button
				brnPopoverTrigger
				openOnHover
				[delay]="0"
				[closeDelay]="20"
				style="margin: 200px"
				data-testid="outer-trigger"
			>
				Outer
			</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="outer">
				<div brnPopover #inner="brnPopover" [modal]="false">
					<button brnPopoverTrigger openOnHover [delay]="0" [closeDelay]="5000" data-testid="inner-trigger">
						Inner
					</button>
					<div brnPopoverPopup *brnPopoverPortal data-testid="inner">Inner content</div>
				</div>
			</div>
		</div>
		<button data-testid="outside">Outside</button>
	`,
})
class ClosesInnerFirstHost {
	public readonly outer = viewChild.required(BrnPopover);
	public readonly inner = viewChild<BrnPopover>('inner');
	public readonly controlled = signal(false);
	public readonly shown = signal(false);
	public readonly asked: string[] = [];

	public open(): boolean | undefined {
		return this.controlled() ? this.shown() : undefined;
	}

	public changed(details: BrnPopoverChangeDetails): void {
		if (details.open) {
			this.shown.set(true);
			return;
		}
		this.asked.push(details.reason);
		if (details.reason === 'trigger-hover') {
			this.shown.set(false);
			return;
		}
		if (!this.controlled()) details.cancel();
		this.inner()?.api.close();
	}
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

describe.each(brnChangeDetectionModes)('BrnPopover that closes the inner one first (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it.each([false, true])(
		'hears that the inner one has closed although its own request is being answered, controlled: %s',
		async (controlled) => {
			const fixture = TestBed.createComponent(ClosesInnerFirstHost);
			const host = fixture.componentInstance;
			host.controlled.set(controlled);
			await settle(fixture);
			pointer('pointerenter', get('outer-trigger'));
			await settle(fixture, 20);
			pointer('pointerleave', get('outer-trigger'), get('outer'));
			pointer('pointerenter', get('outer'));
			pointer('pointerenter', get('inner-trigger'));
			await settle(fixture, 20);
			pointer('pointerleave', get('outer'), get('inner'));
			pointer('pointerenter', get('inner'));
			moveOver(get('inner'));
			await settle(fixture);
			pointer('pointerleave', get('inner'), get('outside'));
			moveOver(get('outside'));
			await settle(fixture, 60);
			expect([find('outer') !== null, find('inner') !== null]).toEqual([true, true]);

			host.outer().api.close();
			await settle(fixture, 60);
			expect([find('outer') !== null, find('inner') !== null]).toEqual([true, false]);
			moveOver(get('outside'));
			await settle(fixture, 100);
			expect(host.asked.at(-1)).toBe('trigger-hover');
			expect(find('outer')).toBeNull();
			fixture.destroy();
		},
	);
});
