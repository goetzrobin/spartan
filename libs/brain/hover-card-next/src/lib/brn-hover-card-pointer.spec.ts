import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnHoverCardImports } from '../index';
import { find, get, isOpen, pointer, settle } from './brn-hover-card-test-helpers';

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCard style="display: block; margin: 200px 300px" [sideOffset]="20" [keepMounted]="keep()">
			<a brnHoverCardTrigger href="#a" [delay]="delay()" [closeDelay]="closeDelay()" data-testid="trigger">Link</a>
			<div
				brnHoverCardContent
				*brnHoverCardPortal
				style="width: 300px; height: 80px; background: silver"
				data-testid="content"
			>
				Content
			</div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class Host {
	public readonly delay = signal(0);
	public readonly closeDelay = signal(0);
	public readonly keep = signal(false);
}

function moveTo(x: number, y: number): void {
	document.dispatchEvent(
		new PointerEvent('pointermove', { pointerType: 'mouse', bubbles: true, clientX: x, clientY: y }),
	);
}

describe('BrnHoverCard and the pointer', () => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function open(): Promise<void> {
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		expect(isOpen('content')).toBe(true);
	}

	it('holds the card open while the pointer crosses the gap between trigger and card, with no close delay [ngpc-8]', async () => {
		await open();
		const trigger = get('trigger').getBoundingClientRect();
		const card = get('content').getBoundingClientRect();
		expect(card.top - trigger.bottom).toBeGreaterThan(15);
		const x = trigger.left + trigger.width / 2;
		get('trigger').dispatchEvent(
			new PointerEvent('pointerleave', { pointerType: 'mouse', clientX: x, clientY: trigger.bottom }),
		);
		for (let y = trigger.bottom + 2; y < card.top; y += 4) moveTo(x, y);
		await settle(fixture, 40);
		expect(isOpen('content')).toBe(true);
		pointer('pointerenter', get('content'));
		pointer('pointerleave', get('content'), get('after'));
		await settle(fixture, 40);
		expect(find('content')).toBeNull();
	});

	it('closes when the pointer goes to an empty corner of the box around trigger and card', async () => {
		await open();
		const trigger = get('trigger').getBoundingClientRect();
		const card = get('content').getBoundingClientRect();
		expect(card.left).toBeLessThan(trigger.left - 40);
		pointer('pointerleave', get('trigger'));
		moveTo(card.left + 2, trigger.top + 2);
		await settle(fixture, 40);
		expect(find('content')).toBeNull();
	});

	it('closes when the pointer leaves the window from the trigger', async () => {
		await open();
		pointer('pointerleave', get('trigger'));
		pointer('pointerleave', document.documentElement);
		await settle(fixture, 40);
		expect(find('content')).toBeNull();
	});

	it('drops a pending open when the pointer leaves the trigger while a kept-mounted card is hidden [ngpc-10]', async () => {
		fixture.componentInstance.keep.set(true);
		await settle(fixture);
		await open();
		pointer('pointerleave', get('trigger'), get('after'));
		moveTo(3000, 3000);
		await settle(fixture, 40);
		expect(get('content').parentElement?.hidden).toBe(true);
		fixture.componentInstance.delay.set(100);
		await settle(fixture);
		pointer('pointerenter', get('trigger'));
		pointer('pointerleave', get('trigger'));
		moveTo(5, 5);
		await settle(fixture, 160);
		expect(get('content').parentElement?.hidden).toBe(true);
	});

	it('does not open for a touch pointer on the trigger [ngpc-4]', async () => {
		pointer('pointerenter', get('trigger'), null, 'touch');
		await settle(fixture, 40);
		expect(find('content')).toBeNull();
	});

	it('stays open when a touch pointer leaves the trigger [ngpc-5]', async () => {
		await open();
		pointer('pointerleave', get('trigger'), get('after'), 'touch');
		moveTo(3000, 3000);
		await settle(fixture, 40);
		expect(isOpen('content')).toBe(true);
	});

	it('ignores a touch pointer entering and leaving the card [ngpc-24]', async () => {
		fixture.componentInstance.closeDelay.set(60);
		await settle(fixture);
		await open();
		pointer('pointerleave', get('content'), get('after'), 'touch');
		await settle(fixture, 100);
		expect(isOpen('content')).toBe(true);
		pointer('pointerleave', get('trigger'), get('after'));
		moveTo(3000, 3000);
		pointer('pointerenter', get('content'), null, 'touch');
		await settle(fixture, 100);
		expect(find('content')).toBeNull();
	});
});
