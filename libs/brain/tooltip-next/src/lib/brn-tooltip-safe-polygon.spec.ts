import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnTooltipImports } from '../index';

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding: 200px 300px">
			<span brnTooltip [sideOffset]="30">
				<button
					brnTooltipTrigger
					delay="0"
					closeDelay="0"
					data-testid="trigger"
					style="display: block; width: 20px; height: 20px; padding: 0; overflow: hidden; font-size: 4px"
				>
					T
				</button>
				<div brnTooltipContent *brnTooltipPortal data-testid="content" style="width: 200px; height: 40px">
					Tooltip content
				</div>
			</span>
		</div>
	`,
})
class Host {}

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

function moveTo(x: number, y: number): void {
	document.dispatchEvent(
		new PointerEvent('pointermove', { pointerType: 'mouse', clientX: x, clientY: y, bubbles: true }),
	);
}

const isOpen = () => find('content')?.hasAttribute('data-open') === true;

describe("BrnTooltip, Base UI's safe polygon on the way to the tooltip", () => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
		get('trigger').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		await settle(fixture, 20);
		expect(isOpen()).toBe(true);
	});

	afterEach(() => {
		fixture.destroy();
	});

	function leaveTowardTooltip(): DOMRect {
		const trigger = get('trigger').getBoundingClientRect();
		const tooltip = get('content').getBoundingClientRect();
		expect(tooltip.bottom).toBeLessThan(trigger.top);
		get('trigger').dispatchEvent(
			new PointerEvent('pointerleave', {
				pointerType: 'mouse',
				relatedTarget: document.body,
				clientX: trigger.left + trigger.width / 2,
				clientY: trigger.top,
			}),
		);
		return trigger;
	}

	it('stays open while the pointer rests where it left the trigger, in the trough toward the tooltip [ngtt-30]', async () => {
		leaveTowardTooltip();
		await settle(fixture, 300);
		expect(isOpen()).toBe(true);
	});

	it('stays open while the pointer rests in the trough between trigger and tooltip [ngtt-30]', async () => {
		const trigger = leaveTowardTooltip();
		moveTo(trigger.left + trigger.width / 2, trigger.top - 15);
		await settle(fixture, 300);
		expect(isOpen()).toBe(true);
	});

	it('closes 40 ms after the pointer stops in the triangle beside the trough [ngtt-30]', async () => {
		const trigger = leaveTowardTooltip();
		moveTo(trigger.right + 20, trigger.top - 15);
		await wait(10);
		fixture.detectChanges();
		expect(isOpen()).toBe(true);
		await settle(fixture, 120);
		expect(find('content')).toBeNull();
	});

	it('closes when the pointer leaves the triangle, and stays closed', async () => {
		const trigger = leaveTowardTooltip();
		moveTo(trigger.right + 90, trigger.top - 5);
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
	});
});
