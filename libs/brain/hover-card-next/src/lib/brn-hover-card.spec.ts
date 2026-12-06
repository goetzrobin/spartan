import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnHoverCardImports, createBrnHoverCardHandle } from '../index';
import { parkRealPointer } from './brn-hover-card-test-helpers';

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div
			brnHoverCard
			style="display: block; margin: 200px"
			side="top"
			[sideOffset]="8"
			(openChangeDetails)="changes.push($event.reason)"
		>
			@if (shown()) {
				<a brnHoverCardTrigger href="#profile" [delay]="delay()" [closeDelay]="20" data-testid="trigger">
					&#64;spartan
				</a>
			}
			<div brnHoverCardContent *brnHoverCardPortal data-testid="content">
				<a href="#inside" data-testid="inside">Profile</a>
			</div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class Host {
	public readonly shown = signal(true);
	public readonly delay = signal(20);
	public readonly changes: string[] = [];
}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<a brnHoverCardTrigger href="#a" [handle]="handle" [payload]="'Ada'" [delay]="0" data-testid="ada">Ada</a>
		<a brnHoverCardTrigger href="#b" [handle]="handle" [payload]="'Bo'" [delay]="0" data-testid="bo">Bo</a>
		<div brnHoverCard [handle]="handle">
			<div brnHoverCardContent *brnHoverCardPortal="let card; handle: handle" data-testid="content">
				{{ card.payload }}
			</div>
		</div>
	`,
})
class DetachedHost {
	public readonly handle = createBrnHoverCardHandle<string>();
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

describe('BrnHoverCard', () => {
	beforeEach(parkRealPointer);

	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('opens after the delay when the pointer rests on the trigger, and not before [pc-4, pc-14, pc-76, ngpc-1, ngpc-32, ngpc-39]', async () => {
		fixture.componentInstance.delay.set(300);
		await settle(fixture);
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 100);
		expect(find('content')).toBeNull();

		await settle(fixture, 300);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		expect(get('trigger').hasAttribute('data-popup-open')).toBe(true);
		expect(fixture.componentInstance.changes).toEqual(['trigger-hover']);
	});

	it('does not open when the pointer leaves before the delay is over [pc-75, ngpc-3]', async () => {
		pointer('pointerenter', get('trigger'));
		pointer('pointerleave', get('trigger'), get('after'));
		await settle(fixture, 40);
		expect(find('content')).toBeNull();
	});

	it('closes after the close delay once the pointer leaves the trigger [pc-5, ngpc-2]', async () => {
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 40);
		pointer('pointerleave', get('trigger'), get('after'));
		document.dispatchEvent(new PointerEvent('pointermove', { clientX: 0, clientY: 2000, bubbles: true }));
		await settle(fixture, 60);
		expect(find('content')).toBeNull();
	});

	it('stays open while the pointer is on the card [pc-10, ngpc-6, ngpc-7]', async () => {
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 40);
		pointer('pointerleave', get('trigger'), get('content'));
		pointer('pointerenter', get('content'));
		await settle(fixture, 60);
		expect(get('content').hasAttribute('data-open')).toBe(true);

		pointer('pointerleave', get('content'), get('after'));
		await settle(fixture, 60);
		expect(find('content')).toBeNull();
	});

	it('opens on keyboard focus and closes when focus leaves [pc-6, pc-7, ngpc-11, ngpc-13]', async () => {
		get('before').focus();
		await userEvent.keyboard('{Tab}');
		expect(document.activeElement).toBe(get('trigger'));
		await settle(fixture, 40);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		expect(document.activeElement).toBe(get('trigger'));

		await userEvent.keyboard('{Tab}');
		await settle(fixture, 60);
		expect(find('content')).toBeNull();
		expect(document.activeElement).toBe(get('after'));
	});

	it('does not open on a click, and leaves the link alone', async () => {
		const trigger = get('trigger');
		trigger.addEventListener('click', (event) => event.preventDefault(), { once: true });
		trigger.click();
		await settle(fixture, 40);
		expect(find('content')).toBeNull();
		for (const attribute of ['role', 'aria-haspopup', 'aria-expanded', 'tabindex']) {
			expect(trigger.hasAttribute(attribute), attribute).toBe(false);
		}
	});

	it('closes on Escape and keeps focus where it was [pc-67, pc-85, ngpc-18, ngpc-26]', async () => {
		get('before').focus();
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 40);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(document.activeElement).toBe(get('trigger'));
		expect(fixture.componentInstance.changes).toEqual(['trigger-focus', 'escape-key']);
	});

	it('closes on a press outside [ngpc-19]', async () => {
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 40);
		await userEvent.click(get('after'));
		await settle(fixture);
		expect(find('content')).toBeNull();
	});

	it('gives the card no dialog role and does not move focus into it [ngpc-28]', async () => {
		get('before').focus();
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 40);
		expect(get('content').hasAttribute('role')).toBe(false);
		expect(get('content').hasAttribute('aria-modal')).toBe(false);
		expect(document.activeElement).toBe(get('before'));
	});

	it('places the card on the side it was given [pc-114]', async () => {
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 40);
		const card = get('content').getBoundingClientRect();
		const trigger = get('trigger').getBoundingClientRect();
		expect(get('content').getAttribute('data-side')).toBe('top');
		expect(Math.round(trigger.top - card.bottom)).toBe(8);
	});

	it('closes when its trigger is removed', async () => {
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 40);
		fixture.componentInstance.shown.set(false);
		await settle(fixture);
		expect(find('content')).toBeNull();
	});
});

describe('BrnHoverCard with triggers outside it', () => {
	beforeEach(parkRealPointer);

	it('shows the payload of the trigger the pointer is on [pc-46, pc-87, pc-89]', async () => {
		const fixture = TestBed.createComponent(DetachedHost);
		await settle(fixture);
		pointer('pointerenter', get('ada'));
		await settle(fixture, 20);
		expect(get('content').textContent.trim()).toBe('Ada');

		pointer('pointerleave', get('ada'), get('bo'));
		pointer('pointerenter', get('bo'));
		await settle(fixture, 20);
		expect(get('content').textContent.trim()).toBe('Bo');
		expect(get('bo').hasAttribute('data-popup-open')).toBe(true);
		expect(get('ada').hasAttribute('data-popup-open')).toBe(false);
		fixture.destroy();
	});
});
