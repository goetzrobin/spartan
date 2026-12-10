import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnHoverCardImports } from '../index';
import { find, get, isOpen, settle, wait } from './brn-hover-card-test-helpers';

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding: 100px 300px">
			<div brnHoverCard [sideOffset]="30">
				<a
					brnHoverCardTrigger
					href="#a"
					[delay]="0"
					[closeDelay]="0"
					data-testid="trigger"
					style="display: block; width: 20px; height: 20px; overflow: hidden; font-size: 4px"
				>
					A
				</a>
				<div brnHoverCardContent *brnHoverCardPortal data-testid="content" style="width: 200px; height: 80px">Card</div>
			</div>
		</div>
	`,
})
class Host {}

function moveTo(x: number, y: number): void {
	document.dispatchEvent(
		new PointerEvent('pointermove', { pointerType: 'mouse', clientX: x, clientY: y, bubbles: true }),
	);
}

describe("BrnHoverCard, Base UI's safe polygon on the way to the card", () => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
		get('trigger').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		await settle(fixture, 20);
		expect(isOpen('content')).toBe(true);
	});

	afterEach(() => {
		fixture.destroy();
	});

	function leaveTowardCard(): DOMRect {
		const trigger = get('trigger').getBoundingClientRect();
		expect(get('content').getBoundingClientRect().top).toBeGreaterThan(trigger.bottom);
		get('trigger').dispatchEvent(
			new PointerEvent('pointerleave', {
				pointerType: 'mouse',
				relatedTarget: document.body,
				clientX: trigger.left + trigger.width / 2,
				clientY: trigger.bottom,
			}),
		);
		return trigger;
	}

	it('stays open while the pointer rests where it left the trigger, in the trough toward the card [ngpc-9]', async () => {
		leaveTowardCard();
		await settle(fixture, 300);
		expect(isOpen('content')).toBe(true);
	});

	it('closes 40 ms after the pointer stops in the triangle beside the trough [ngpc-9]', async () => {
		const trigger = leaveTowardCard();
		moveTo(trigger.right + 20, trigger.bottom + 15);
		await wait(10);
		fixture.detectChanges();
		expect(isOpen('content')).toBe(true);
		await settle(fixture, 120);
		expect(find('content')).toBeNull();
	});
});
