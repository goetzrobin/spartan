import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { BrnMenuImports } from '../index';
import { createBrnMenuHandle } from './brn-menu-handle';
import { get, settle, wait } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnMenuTrigger [handle]="handle" [payload]="1" openOnHover [delay]="0" data-testid="first">
			Trigger 1
		</button>
		<button
			brnMenuTrigger
			[handle]="handle"
			[payload]="2"
			openOnHover
			[delay]="0"
			data-testid="second"
			style="margin-left: 80px"
		>
			Trigger 2
		</button>
		<div brnMenu #menu="brnMenu" [handle]="handle" [modal]="false">
			<div brnMenuPopup *brnMenuPortal class="slow-exit" data-testid="content">
				<div brnMenuItem>{{ menu.payload() }}</div>
			</div>
		</div>
		<button data-testid="away">Away</button>
	`,
})
class DetachedHoverHost {
	public readonly handle = createBrnMenuHandle<number>();
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" [open]="open()" [triggerId]="active()" (openChangeDetails)="onDetails($event)">
			<button brnMenuTrigger id="trigger-1" openOnHover [delay]="0" data-testid="first">Trigger 1</button>
			<button brnMenuTrigger id="trigger-2" openOnHover [delay]="0" data-testid="second" style="margin-left: 80px">
				Trigger 2
			</button>
			<div brnMenuPopup *brnMenuPortal class="slow-exit" data-testid="content">
				<div brnMenuItem>Item</div>
			</div>
		</div>
		<button data-testid="away">Away</button>
	`,
})
class LateCloseHost {
	public readonly open = signal(false);
	public readonly active = signal<string | null>(null);
	public readonly openedTriggerIds: (string | null)[] = [];
	public closeRequests = 0;

	public onDetails(details: BrnPopoverChangeDetails): void {
		if (!details.open) {
			this.closeRequests++;
			return;
		}
		this.openedTriggerIds.push(details.triggerId);
		this.active.set(details.triggerId);
		this.open.set(true);
	}
}

const css = `
	.slow-exit[data-ending-style] { animation: brn-menu-slow-exit 10s linear forwards !important; }
	@keyframes brn-menu-slow-exit { from { opacity: 1; } to { opacity: 0.01; } }
`;

function pointer(type: string, target: Element, relatedTarget: Element | null = null): void {
	target.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', relatedTarget }));
}

function leaveToTheCorner(): void {
	const away = get('away').getBoundingClientRect();
	document.dispatchEvent(
		new PointerEvent('pointermove', { pointerType: 'mouse', clientX: away.right + 300, clientY: away.bottom + 300 }),
	);
}

function instant(): string | null {
	return get('content').getAttribute('data-instant');
}

function instantsWhileEnding(): { readonly seen: (string | null)[]; stop(): void } {
	const seen: (string | null)[] = [];
	const record = (): void => {
		const content = document.querySelector('[data-testid="content"]');
		if (content?.hasAttribute('data-ending-style')) seen.push(content.getAttribute('data-instant'));
	};
	const observer = new MutationObserver(record);
	observer.observe(document.body, { attributes: true, subtree: true, childList: true });
	return {
		seen,
		stop: () => {
			record();
			observer.disconnect();
		},
	};
}

describe('BrnMenu trigger-change instant with several hover triggers', () => {
	const style = document.createElement('style');

	beforeAll(() => {
		style.textContent = css;
		document.head.append(style);
	});

	afterAll(() => {
		style.remove();
	});

	async function switched<T>(host: new () => T): Promise<ComponentFixture<T>> {
		const fixture = TestBed.createComponent(host);
		await settle(fixture);
		pointer('pointerenter', get('first'));
		await wait(20);
		await settle(fixture);
		expect(get('first').getAttribute('aria-expanded')).toBe('true');
		pointer('pointerleave', get('first'), get('second'));
		pointer('pointerenter', get('second'), get('first'));
		await wait(20);
		await settle(fixture);
		expect(get('second').getAttribute('aria-expanded')).toBe('true');
		expect(instant()).toBe('trigger-change');
		return fixture;
	}

	async function hoverAway(fixture: ComponentFixture<unknown>): Promise<void> {
		pointer('pointerleave', get('second'), get('away'));
		leaveToTheCorner();
		await wait(20);
		await settle(fixture);
	}

	it('does not apply the trigger-change instant to a hover close after switching triggers [menu-503]', async () => {
		const fixture = await switched(DetachedHoverHost);
		const recorder = instantsWhileEnding();
		await hoverAway(fixture);
		expect(get('content').hasAttribute('data-ending-style')).toBe(true);
		recorder.stop();
		expect(recorder.seen.length).toBeGreaterThan(0);
		expect(recorder.seen).not.toContain('trigger-change');
		fixture.destroy();
	});

	it('does not restore the trigger-change instant when a controlled close commits late [menu-504]', async () => {
		const fixture = await switched(LateCloseHost);
		const host = fixture.componentInstance;
		await hoverAway(fixture);
		expect(host.closeRequests).toBe(1);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		expect(instant()).toBe('trigger-change');

		const recorder = instantsWhileEnding();
		host.open.set(false);
		await settle(fixture);
		await wait(100);
		await settle(fixture);
		expect(get('content').hasAttribute('data-ending-style')).toBe(true);
		recorder.stop();
		expect(host.openedTriggerIds).toEqual(['trigger-1', 'trigger-2']);
		expect(recorder.seen.length).toBeGreaterThan(0);
		expect(recorder.seen).not.toContain('trigger-change');
		fixture.destroy();
	});

	it('does not restore the trigger-change instant after a hover close has started [menu-505]', async () => {
		const fixture = await switched(DetachedHoverHost);
		const content = get('content');
		await hoverAway(fixture);
		expect(content.hasAttribute('data-ending-style')).toBe(true);
		for (let frame = 0; frame < 10; frame++) {
			await wait(30);
			await settle(fixture);
			expect(get('content')).toBe(content);
			expect(content.hasAttribute('data-ending-style')).toBe(true);
			expect(content.hasAttribute('data-instant')).toBe(false);
		}
		fixture.destroy();
	});
});
