import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnDrawerImports, createBrnDrawerHandle } from '../index';
import { find, need, settle } from './brn-drawer-testing.test';

const VIEWPORT = 'position: fixed; inset: 0';
const POPUP = 'position: fixed; bottom: 0; left: 0; width: 300px; height: 200px';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnDrawerTrigger id="trigger-1" [handle]="handle" [payload]="1">Trigger 1</button>
		<button brnDrawerTrigger id="trigger-2" [handle]="handle" [payload]="2">Trigger 2</button>
		@if (mounted()) {
			<div brnDrawer [handle]="handle">
				<span data-testid="root-payload">{{ handle.payload() ?? 'No payload' }}</span>
				<div brnDrawerViewport *brnDrawerPortal="let drawer; handle: handle" style="${VIEWPORT}">
					<div brnDrawerPopup data-testid="popup" style="${POPUP}">
						<span data-testid="payload">{{ drawer.payload }}</span>
						<button brnDrawerClose data-testid="close">Close</button>
						<button type="button" data-testid="unmount" (click)="mounted.set(false)">Unmount root</button>
					</div>
				</div>
			</div>
		}
	`,
})
class HandleHost {
	public readonly handle = createBrnDrawerHandle<number>();
	public readonly mounted = signal(true);
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer>
			<button brnDrawerTrigger data-testid="trigger">Open</button>
			<div brnDrawerViewport *brnDrawerPortal style="${VIEWPORT}">
				<div brnDrawerPopup data-testid="popup" style="${POPUP}">Drawer</div>
			</div>
		</div>
	`,
})
class PlainHost {}

function byId(id: string): HTMLElement {
	const element = document.getElementById(id);
	if (element === null) throw new Error(`No element with id "${id}" is rendered.`);
	return element;
}

async function press(fixture: ComponentFixture<unknown>, element: HTMLElement): Promise<void> {
	await userEvent.click(element);
	await settle(fixture);
}

function watch(element: HTMLElement): () => number {
	let changes = 0;
	const observer = new MutationObserver((records) => (changes += records.length));
	observer.observe(element, { attributes: true });
	return () => {
		changes += observer.takeRecords().length;
		observer.disconnect();
		return changes;
	};
}

describe('BrnDrawer with handles, from Base UI DrawerRoot.test.tsx', () => {
	it('supports detached triggers with handles [drw-3]', async () => {
		const fixture = TestBed.createComponent(HandleHost);
		await settle(fixture);
		expect(find('payload')).toBeNull();

		byId('trigger-1').click();
		await settle(fixture);
		expect(need('payload').textContent).toBe('1');

		need('close').click();
		await settle(fixture);
		expect(find('payload')).toBeNull();

		byId('trigger-2').click();
		await settle(fixture);
		expect(need('payload').textContent).toBe('2');
	});

	it('does not re-render inactive detached triggers when the popup opens and closes [drw-4]', async () => {
		const fixture = TestBed.createComponent(HandleHost);
		await settle(fixture);
		const trigger = byId('trigger-1');
		const changes = watch(byId('trigger-2'));

		for (let round = 0; round < 2; round++) {
			await press(fixture, trigger);
			expect(find('popup')).not.toBeNull();
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			await press(fixture, need('close'));
			expect(find('popup')).toBeNull();
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
		}
		expect(changes()).toBe(0);
	});

	it('supports imperative actions with handles [drw-5]', async () => {
		const fixture = TestBed.createComponent(HandleHost);
		await settle(fixture);
		const { handle } = fixture.componentInstance;
		const trigger1 = byId('trigger-1');
		const trigger2 = byId('trigger-2');
		expect(document.querySelector('[role="dialog"]')).toBeNull();

		handle.open('trigger-2');
		await settle(fixture);
		const dialog = document.querySelector('[role="dialog"]');
		expect(dialog).not.toBeNull();
		expect(need('payload').textContent).toBe('2');
		expect(trigger2).toHaveAttribute('aria-expanded', 'true');
		expect(trigger2.getAttribute('aria-controls')).toBe(dialog?.getAttribute('id'));
		expect(trigger1).toHaveAttribute('aria-expanded', 'false');

		handle.close();
		await settle(fixture);
		expect(document.querySelector('[role="dialog"]')).toBeNull();
		expect(trigger2).toHaveAttribute('aria-expanded', 'false');

		handle.openWithPayload(8);
		await settle(fixture);
		expect(document.querySelector('[role="dialog"]')).not.toBeNull();
		expect(need('payload').textContent).toBe('8');
		expect(trigger1).toHaveAttribute('aria-expanded', 'false');
		expect(trigger2).toHaveAttribute('aria-expanded', 'false');
	});

	it('attaches fresh root state when a handle-backed root remounts [drw-6]', async () => {
		const fixture = TestBed.createComponent(HandleHost);
		await settle(fixture);
		const host = fixture.componentInstance;
		const trigger = byId('trigger-1');
		expect(need('root-payload').textContent).toBe('No payload');

		await press(fixture, trigger);
		expect(need('root-payload').textContent).toBe('1');
		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		expect(trigger.getAttribute('aria-controls')).toBe(need('popup').id);

		await press(fixture, need('unmount'));
		expect(host.handle.isOpen()).toBe(false);
		expect(find('popup')).toBeNull();

		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		host.handle.openWithPayload(8);
		host.handle.open('trigger-1');
		host.handle.close();
		const detached = warn.mock.calls.filter(
			([message]) => typeof message === 'string' && message.includes('while no popover uses this handle'),
		);
		warn.mockRestore();
		expect(host.handle.isOpen()).toBe(false);
		expect(detached).toHaveLength(3);

		host.mounted.set(true);
		await settle(fixture);
		expect(need('root-payload').textContent).toBe('No payload');
		expect(find('popup')).toBeNull();
		expect(trigger).toHaveAttribute('aria-expanded', 'false');
		expect(trigger.hasAttribute('aria-controls')).toBe(false);

		await press(fixture, trigger);
		expect(need('root-payload').textContent).toBe('1');
		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		expect(trigger.getAttribute('aria-controls')).toBe(need('popup').id);
	});

	it('synchronizes trigger aria-controls with the popup id [drw-7]', async () => {
		const fixture = TestBed.createComponent(PlainHost);
		await settle(fixture);
		const trigger = need('trigger');
		await press(fixture, trigger);
		expect(trigger.getAttribute('aria-controls')).toBe(need('popup').getAttribute('id'));
	});
});
