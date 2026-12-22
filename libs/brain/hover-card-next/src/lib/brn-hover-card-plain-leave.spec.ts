import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnHoverCardImports } from '../index';

const CLOSE_DELAY = 137;

interface Change {
	readonly open: boolean;
	readonly reason: string;
}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 150px">
			<span brnHoverCard (openChangeDetails)="changes.push({ open: $event.open, reason: $event.reason })">
				<a brnHoverCardTrigger href="#a" [delay]="0" [closeDelay]="137" data-testid="trigger">Link</a>
				<span brnHoverCardPopup *brnHoverCardPortal data-testid="content">Content</span>
			</span>
		</div>
		<button data-testid="after">After</button>
	`,
})
class PlainHost {
	public readonly changes: Change[] = [];
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function pointer(type: string, target: Element, relatedTarget: Element | null = null): void {
	target.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', relatedTarget }));
}

function moveOnThePage(): void {
	document.dispatchEvent(
		new PointerEvent('pointermove', { pointerType: 'mouse', bubbles: true, clientX: 3000, clientY: 3000 }),
	);
}

describe('BrnHoverCard with no overlay inside it', () => {
	it('closes once, one close delay after the pointer left it, whatever the pointer does on the page', async () => {
		const fixture = TestBed.createComponent(PlainHost);
		const changes = fixture.componentInstance.changes;
		await settle(fixture);
		pointer('pointerenter', get('trigger'));
		await vi.waitFor(() => expect(changes).toEqual([{ open: true, reason: 'trigger-hover' }]));
		await settle(fixture);
		pointer('pointerleave', get('trigger'), get('content'));
		pointer('pointerenter', get('content'));

		const started = vi.spyOn(globalThis, 'setTimeout');
		const closeTimers = () => started.mock.calls.filter(([, ms]) => ms === CLOSE_DELAY).length;
		const leftAt = performance.now();
		pointer('pointerleave', get('content'), get('after'));
		moveOnThePage();
		moveOnThePage();
		expect(closeTimers()).toBe(1);
		expect(changes).toHaveLength(1);
		await vi.waitFor(() => expect(changes).toHaveLength(2));
		expect(performance.now() - leftAt).toBeGreaterThanOrEqual(CLOSE_DELAY - 1);
		expect(changes[1]).toEqual({ open: false, reason: 'trigger-hover' });
		moveOnThePage();
		await settle(fixture);
		expect(closeTimers()).toBe(1);
		started.mockRestore();
		expect(changes).toHaveLength(2);
		expect(find('content')).toBeNull();
		fixture.destroy();
	});
});
