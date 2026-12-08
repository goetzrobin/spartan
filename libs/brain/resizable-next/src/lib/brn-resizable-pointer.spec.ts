import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnResizableImports } from '../index';
import { all, drag, expectClose, handle, one, pointer, settle, sizes } from './brn-resizable-testing.test';

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group
			[orientation]="orientation()"
			[disabled]="disabled()"
			[disableCursor]="disableCursor()"
			[style.gap.px]="gap()"
			style="width: 1000px; height: 1000px"
			(layoutChange)="changes.push($event)"
			(layoutChanged)="completed.push($event)"
			(dragStart)="events.push('start')"
			(dragEnd)="events.push('end')"
		>
			<brn-resizable-panel id="left" defaultSize="30%" minSize="50px" maxSize="80%" />
			<brn-resizable-handle id="separator" style="flex-basis: 10px" />
			<brn-resizable-panel id="right" minSize="50px" />
		</brn-resizable-group>
	`,
})
class TwoPanels {
	public readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
	public readonly disabled = signal(false);
	public readonly disableCursor = signal(false);
	public readonly gap = signal(0);
	public readonly changes: (readonly number[])[] = [];
	public readonly completed: (readonly number[])[] = [];
	public readonly events: string[] = [];
}

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group
			style="width: 1000px; height: 100px"
			(layoutChange)="changes.push($event)"
			(layoutChanged)="completed.push($event)"
		>
			<brn-resizable-panel id="left" minSize="50px" />
			<brn-resizable-handle />
			<brn-resizable-panel id="center" minSize="50px" defaultSize="33.333%" />
			<brn-resizable-handle />
			<brn-resizable-panel id="right" minSize="50px" [defaultSize]="secondaryDefault()" />
		</brn-resizable-group>
	`,
})
class ThreePanels {
	public readonly secondaryDefault = signal<string | null>(null);
	public readonly changes: (readonly number[])[] = [];
	public readonly completed: (readonly number[])[] = [];
}

async function setup(configure: (host: TwoPanels) => void = () => undefined) {
	const fixture = TestBed.createComponent(TwoPanels);
	configure(fixture.componentInstance);
	await settle(fixture);
	return { fixture, host: fixture.componentInstance, separator: handle() };
}

async function three() {
	const fixture = TestBed.createComponent(ThreePanels);
	await settle(fixture);
	return { fixture, host: fixture.componentInstance };
}

function available(): number {
	return all('[data-slot="resizable-panel"]').reduce((total, panel) => total + panel.getBoundingClientRect().width, 0);
}

describe('pointer interactions', () => {
	afterEach(() => document.documentElement.removeAttribute('dir'));

	it('drag separator to resize group [rrp-26, rrp-api-6, rrp-api-7]', async () => {
		const { fixture, separator, host } = await setup();
		expect(sizes()).toEqual([30, 70]);
		const step = available() / 10;

		drag(separator, 300, 300 + step);
		await settle(fixture);
		expectClose(sizes(), [40, 60]);
		expect(host.events).toEqual(['start', 'end']);
		expect(host.completed.at(-1)).toEqual(sizes());
	});

	it('grows the first panel when dragging the handle right in LTR [old-rsz-1]', async () => {
		const { fixture, separator } = await setup();
		drag(separator, 300, 320);
		await settle(fixture);
		expect(sizes()[0]).toBeGreaterThan(30);
	});

	it('shrinks the first panel when dragging right in RTL (delta mirrored) [old-rsz-2]', async () => {
		const { fixture, separator } = await setup();
		document.documentElement.dir = 'rtl';
		drag(separator, 300, 320);
		await settle(fixture);
		expect(sizes()[0]).toBeLessThan(30);
	});

	it('should not handle or call preventDefault for right-click events [rrp-27]', async () => {
		const { fixture, separator, host } = await setup();
		const down = pointer('pointerdown', separator, { x: 300, button: 2 });
		pointer('pointermove', separator, { x: 600 });
		pointer('pointerup', separator, { x: 600, button: 2 });
		await settle(fixture);
		expect(down.defaultPrevented).toBe(false);
		expect(sizes()).toEqual([30, 70]);
		expect(host.events).toEqual([]);
	});

	it('should only call preventDefault for pointerup events that were handled by this library [rrp-28]', async () => {
		const { fixture, separator } = await setup();
		expect(pointer('pointerup', separator, { x: 300 }).defaultPrevented).toBe(false);
		pointer('pointerdown', separator, { x: 300 });
		expect(pointer('pointerup', separator, { x: 300 }).defaultPrevented).toBe(true);
		await settle(fixture);
	});

	it('should not resize when disabled [rrp-30]', async () => {
		const { fixture, separator, host } = await setup((host) => host.disabled.set(true));
		drag(separator, 300, 600);
		await settle(fixture);
		expect(sizes()).toEqual([30, 70]);
		expect(host.events).toEqual([]);
		expect(one('brn-resizable-group').hasAttribute('data-disabled')).toBe(true);
	});

	it('minSize and maxSize bound a drag', async () => {
		const { fixture, separator } = await setup();
		drag(separator, 300, 2000);
		await settle(fixture);
		expect(sizes()).toEqual([80, 20]);
		drag(separator, 800, -2000);
		await settle(fixture);
		const min = (50 / available()) * 100;
		expectClose(sizes(), [min, 100 - min], 1);
	});

	it('a vertical group resizes with a vertical drag', async () => {
		const { fixture, separator } = await setup((host) => host.orientation.set('vertical'));
		const step = all('[data-slot="resizable-panel"]').reduce((total, panel) => total + panel.offsetHeight, 0) / 10;
		drag(separator, 300, 300 + step, 'x');
		await settle(fixture);
		expect(sizes()).toEqual([30, 70]);
		drag(separator, 300, 300 + step, 'y');
		await settle(fixture);
		expectClose(sizes(), [40, 60]);
	});

	it('dragging a handle should resize multiple panels [rrp-31]', async () => {
		const { fixture } = await three();
		expectClose(sizes(), [33.333, 33.333, 33.333]);
		drag(handle(0), 333, 1333);
		await settle(fixture);
		const min = (50 / available()) * 100;
		expectClose(sizes(), [100 - 2 * min, min, min], 1);
		drag(handle(1), 950, -50);
		await settle(fixture);
		expectClose(sizes(), [min, min, 100 - 2 * min], 1);
		drag(handle(1), 100, 1100);
		await settle(fixture);
		expectClose(sizes(), [min, 100 - 2 * min, min], 1);
	});

	it('initial position should be the anchor while a drag is in progress [rrp-32]', async () => {
		const { fixture, host } = await three();
		const target = handle(0);
		const min = (50 / available()) * 100;
		const half = (500 / available()) * 100;
		pointer('pointerdown', target, { x: 333 });
		pointer('pointermove', target, { x: 833 });
		await settle(fixture);
		expectClose(sizes(), [33.333 + half, min, 100 - 33.333 - half - min], 1);
		pointer('pointermove', target, { x: -167 });
		await settle(fixture);
		expectClose(sizes(), [min, 66.667 - min, 33.333], 1);
		pointer('pointermove', target, { x: 333 });
		pointer('pointerup', target, { x: 333 });
		await settle(fixture);
		expectClose(sizes(), [33.333, 33.333, 33.333]);
		expect(host.completed).toHaveLength(1);
	});

	it('drag should measure delta using the available group size (minus flex gap) [rrp-33, rrp-120, rrp-121, rrp-123]', async () => {
		const { fixture, separator } = await setup((host) => host.gap.set(80));
		const size = available();
		expect(size).toBe(1000 - 10 - 160);
		drag(separator, 300, 300 + size / 10);
		await settle(fixture);
		expectClose(sizes(), [40, 60]);
	});

	it('should disable pointer-events while resize is active [rrp-34, rrp-api-18]', async () => {
		const { fixture, separator } = await setup();
		const panel = one('#left');
		expect(getComputedStyle(panel).pointerEvents).toBe('auto');
		pointer('pointerdown', separator, { x: 300 });
		await settle(fixture);
		expect(getComputedStyle(panel).pointerEvents).toBe('none');
		pointer('pointerup', separator, { x: 300 });
		await settle(fixture);
		expect(getComputedStyle(panel).pointerEvents).toBe('auto');
	});

	it('does not notify on-changed handler until pointer resize finishes [rrp-35]', async () => {
		const { fixture, host } = await three();
		const target = handle(0);
		const changes = host.changes.length;
		pointer('pointerdown', target, { x: 333 });
		pointer('pointermove', target, { x: 833 });
		pointer('pointermove', target, { x: -167 });
		await settle(fixture);
		expect(host.changes.length).toBe(changes + 2);
		expect(host.completed).toHaveLength(1);
		pointer('pointerup', target, { x: -167 });
		await settle(fixture);
		expect(host.completed).toHaveLength(2);
		const min = (50 / available()) * 100;
		expectClose(host.completed[1] ?? [], [min, 66.667 - min, 33.333], 1);
	});

	it('double-clicking a separator resets primary panel to default size [rrp-36]', async () => {
		const { fixture, separator } = await setup();
		drag(separator, 300, 400);
		await settle(fixture);
		expect(sizes()[0]).toBeGreaterThan(30);
		separator.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }));
		await settle(fixture);
		expect(sizes()).toEqual([30, 70]);
	});

	it('double-clicking a separator resets secondary panel to default size [rrp-37]', async () => {
		const { fixture, host } = await three();
		host.secondaryDefault.set('20%');
		await settle(fixture);
		drag(handle(1), 666, 766);
		await settle(fixture);
		handle(1).dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }));
		await settle(fixture);
		expect(sizes()[1]).toBeCloseTo(33.333, 2);
	});

	it('should update separator state when the cursor moves over it and away [rrp-40, rrp-api-21]', async () => {
		const { fixture, separator } = await setup();
		expect(separator.getAttribute('data-separator')).toBe('inactive');
		pointer('pointermove', separator);
		await settle(fixture);
		expect(separator.getAttribute('data-separator')).toBe('hover');
		pointer('pointerdown', separator, { x: 300 });
		await settle(fixture);
		expect(separator.getAttribute('data-separator')).toBe('active');
		pointer('pointerup', separator, { x: 300 });
		pointer('pointerleave', one('[data-slot="resizable-panel-group"]'));
		await settle(fixture);
		expect(separator.getAttribute('data-separator')).toBe('inactive');
	});

	it('focuses the separator when a drag starts on it', async () => {
		const { separator } = await setup();
		pointer('pointerdown', separator, { x: 300 });
		expect(document.activeElement).toBe(separator);
		pointer('pointerup', separator, { x: 300 });
	});
});

describe('cursor', () => {
	it('horizontal [rrp-1]', async () => {
		const { fixture, separator } = await setup();
		expect(getComputedStyle(separator).cursor).toBe('auto');
		pointer('pointermove', separator);
		await settle(fixture);
		expect(getComputedStyle(separator).cursor).toBe('ew-resize');
		pointer('pointerdown', separator, { x: 300 });
		pointer('pointermove', separator, { x: -2000 });
		pointer('pointermove', separator, { x: -2100 });
		await settle(fixture);
		expect(getComputedStyle(separator).cursor).toBe('e-resize');
		pointer('pointermove', separator, { x: 2000 });
		pointer('pointermove', separator, { x: 2100 });
		await settle(fixture);
		expect(getComputedStyle(separator).cursor).toBe('w-resize');
		pointer('pointerup', separator, { x: 2000 });
	});

	it('vertical [rrp-2]', async () => {
		const { fixture, separator } = await setup((host) => host.orientation.set('vertical'));
		pointer('pointermove', separator);
		await settle(fixture);
		expect(getComputedStyle(separator).cursor).toBe('ns-resize');
		pointer('pointerdown', separator, { y: 300 });
		pointer('pointermove', separator, { y: -2000 });
		pointer('pointermove', separator, { y: -2100 });
		await settle(fixture);
		expect(getComputedStyle(separator).cursor).toBe('s-resize');
		pointer('pointerup', separator, { y: -2000 });
	});

	it('disabled [rrp-5, rrp-api-4]', async () => {
		const { fixture, separator } = await setup((host) => host.disableCursor.set(true));
		pointer('pointermove', separator);
		pointer('pointerdown', separator, { x: 300 });
		await settle(fixture);
		expect(getComputedStyle(separator).cursor).toBe('auto');
		pointer('pointerup', separator, { x: 300 });
	});
});

describe('drag teardown', () => {
	it('detaches document listeners and restores the cursor when destroyed mid-drag [old-rsz-3]', async () => {
		const added = vi.spyOn(document, 'addEventListener');
		const { fixture, separator, host } = await setup();
		pointer('pointerdown', separator, { x: 300 });
		pointer('pointermove', separator, { x: 400 });
		expect(added).not.toHaveBeenCalledWith('pointermove', expect.any(Function), expect.anything());
		expect(document.body.style.cursor).toBe('');
		const before = { events: [...host.events], changes: host.changes.length, completed: host.completed.length };
		fixture.destroy();
		expect(() => document.dispatchEvent(new PointerEvent('pointermove', { clientX: 900 }))).not.toThrow();
		expect(() => separator.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))).not.toThrow();
		expect(document.body.style.cursor).toBe('');
		expect(host.events).toEqual(before.events);
		expect(host.changes).toHaveLength(before.changes);
		expect(host.completed).toHaveLength(before.completed);
		added.mockRestore();
	});

	it('ends the drag and restores the cursor when a touch is cancelled (touchcancel) [old-rsz-4]', async () => {
		const { fixture, separator, host } = await setup();
		pointer('pointerdown', separator, { x: 300, pointerType: 'touch' });
		await settle(fixture);
		expect(separator.getAttribute('data-separator')).toBe('active');
		pointer('pointercancel', separator, { x: 300, pointerType: 'touch' });
		await settle(fixture);
		expect(host.events).toEqual(['start', 'end']);
		expect(separator.getAttribute('data-separator')).not.toBe('active');
		pointer('pointermove', separator, { x: 900, pointerType: 'touch' });
		await settle(fixture);
		expect(sizes()).toEqual([30, 70]);
	});

	it.each(['pointercancel', 'lostpointercapture'])(
		'keeps and completes the moved layout when %s ends a moved drag, as upstream ends every drag',
		async (type) => {
			const { fixture, separator, host } = await setup();
			const completedBefore = host.completed.length;
			pointer('pointerdown', separator, { x: 300, pointerType: 'touch' });
			pointer('pointermove', separator, { x: 400, pointerType: 'touch' });
			await settle(fixture);
			const moved = sizes();
			expect(moved[0]).toBeGreaterThan(30);
			expect(host.completed).toHaveLength(completedBefore);
			pointer(type, separator, { x: 400, pointerType: 'touch' });
			await settle(fixture);
			expect(host.events).toEqual(['start', 'end']);
			expect(sizes()).toEqual(moved);
			expect(host.completed.slice(completedBefore)).toEqual([host.changes.at(-1)]);
			expect(separator.getAttribute('data-separator')).not.toBe('active');
		},
	);

	it('ignores a cancel from another pointer while dragging', async () => {
		const { fixture, separator, host } = await setup();
		const completedBefore = host.completed.length;
		pointer('pointerdown', separator, { x: 300 });
		pointer('pointermove', separator, { x: 400 });
		pointer('pointercancel', separator, { x: 400, pointerId: 2 });
		await settle(fixture);
		expect(host.events).toEqual(['start']);
		expect(separator.getAttribute('data-separator')).toBe('active');
		expect(host.completed).toHaveLength(completedBefore);
		pointer('pointerup', separator, { x: 400 });
	});
});
