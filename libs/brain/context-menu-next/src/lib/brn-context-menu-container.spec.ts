import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { page, userEvent } from 'vitest/browser';
import { BrnContextMenuImports } from '../index';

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
		await new Promise<void>((resolve) =>
			requestAnimationFrame(() => {
				resolve();
			}),
		);
	}
}

function contextMenuAt(target: Element, x: number, y: number): MouseEvent {
	const event = new PointerEvent('contextmenu', {
		clientX: x,
		clientY: y,
		button: 2,
		buttons: 2,
		pointerType: 'mouse',
		pointerId: 1,
		bubbles: true,
		cancelable: true,
	});
	target.dispatchEvent(event);
	return event;
}

@Component({
	imports: [BrnContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="container-a"></div>
		<div data-testid="container-b"></div>
		<div brnContextMenu (openChange)="changes.push($event)">
			<div
				brnContextMenuTrigger
				data-testid="area"
				style="position: absolute; left: 100px; top: 100px; width: 300px; height: 200px"
			>
				Right click me
				<div data-testid="inside"></div>
			</div>
			@if (first()) {
				<div brnMenuContent *brnMenuPortal="let ctx; container: container()" data-testid="menu">
					<div brnMenuItem data-testid="first-item">First item</div>
				</div>
			} @else {
				<div brnMenuContent *brnMenuPortal="let ctx; container: container()" data-testid="menu">
					<div brnMenuItem data-testid="second-item">Second item</div>
				</div>
			}
		</div>
	`,
})
class Host {
	public readonly first = signal(true);
	public readonly container = signal<string | null>(null);
	public readonly changes: boolean[] = [];
}

describe('BrnContextMenu container and content', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;

	beforeEach(async () => {
		await page.viewport(1000, 700);
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openAt(x: number, y: number): Promise<void> {
		contextMenuAt(get('area'), x, y);
		await settle(fixture);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
	}

	it('blocks native context menus in a menu mounted inside the area, and leaves the menu where it is [ctx-25]', async () => {
		host.container.set('[data-testid="inside"]');
		await settle(fixture);
		await openAt(150, 150);
		expect(get('inside').contains(get('menu'))).toBe(true);
		const before = get('menu').getBoundingClientRect();

		const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 5, clientY: 5 });
		get('first-item').dispatchEvent(event);
		await settle(fixture);

		expect(event.defaultPrevented).toBe(true);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
		const after = get('menu').getBoundingClientRect();
		expect({ left: after.left, top: after.top }).toEqual({ left: before.left, top: before.top });
		expect(host.changes).toEqual([true]);
	});

	it('renders the menu into the updated container when the container changes between opens [ngctx-63]', async () => {
		host.container.set('[data-testid="container-a"]');
		await settle(fixture);
		await openAt(150, 150);
		expect(get('container-a').contains(get('menu'))).toBe(true);

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('menu')).toBeNull();

		host.container.set('[data-testid="container-b"]');
		await settle(fixture);
		await openAt(150, 150);
		expect(get('container-b').contains(get('menu'))).toBe(true);
		expect(get('container-a').childElementCount).toBe(0);
	});

	it('swaps the open menu when its content template changes [ngctx-64]', async () => {
		await openAt(150, 150);
		expect(get('menu').textContent?.trim()).toBe('First item');

		host.first.set(false);
		await settle(fixture);

		const menus = document.querySelectorAll('[data-testid="menu"]');
		expect(menus).toHaveLength(1);
		expect(menus[0]?.textContent?.trim()).toBe('Second item');
		expect(get('menu').hasAttribute('data-open')).toBe(true);
		expect(host.changes).toEqual([true]);
	});
});
