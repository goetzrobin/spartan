import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { brnPx } from '@spartan-ng/brain/core';
import { BRN_RESIZE_TARGET_MINIMUM_SIZE, brnIsCoarsePointer, BrnResizableImports } from '../index';
import { one, settle, sizes } from './brn-resizable-testing.test';

interface At {
	readonly x: number;
	readonly y: number;
}

function fire(type: string, at: At, target: Element = one('[data-slot="resizable-panel-group"]')): PointerEvent {
	const event = new PointerEvent(type, {
		bubbles: true,
		cancelable: true,
		clientX: at.x,
		clientY: at.y,
		button: 0,
		pointerId: 1,
		pointerType: 'mouse',
	});
	target.dispatchEvent(event);
	return event;
}

function hit(from: At, to: At): void {
	const target = document.elementFromPoint(from.x, from.y) ?? one('[data-slot="resizable-panel-group"]');
	fire('pointermove', from, target);
	fire('pointerdown', from, target);
	fire('pointermove', to, target);
	fire('pointerup', to, target);
}

function rightEdge(selector: string): At {
	const rect = one(selector).getBoundingClientRect();
	return { x: rect.right, y: rect.top + rect.height / 2 };
}

function leftEdge(selector: string): At {
	const rect = one(selector).getBoundingClientRect();
	return { x: rect.left, y: rect.top + rect.height / 2 };
}

function centre(selector: string): At {
	const rect = one(selector).getBoundingClientRect();
	return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group
			style="width: 1000px; height: 100px"
			[disabled]="disabled()"
			(layoutChange)="changes.push($event)"
		>
			<brn-resizable-panel id="left" defaultSize="30%" minSize="50px" />
			<brn-resizable-panel id="right" minSize="50px" />
		</brn-resizable-group>
	`,
})
class Boundary {
	public readonly disabled = signal(false);
	public readonly changes: (readonly number[])[] = [];
}

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group style="width: 1000px; height: 100px" (layoutChange)="changes.push($event)">
			<brn-resizable-panel id="foo" />
			<div style="flex: 0 0 40px">foo+bar</div>
			<brn-resizable-panel id="bar" />
			<brn-resizable-handle id="bar+baz" style="flex-basis: 10px" />
			<div style="flex: 0 0 40px">bar+baz</div>
			<brn-resizable-panel id="baz" />
			<brn-resizable-handle id="baz+qux+left" style="flex-basis: 10px" />
			<div style="flex: 0 0 40px">baz+qux</div>
			<brn-resizable-handle id="baz+qux+right" style="flex-basis: 10px" />
			<brn-resizable-panel id="qux" />
		</brn-resizable-group>
	`,
})
class FixedSizeElements {
	public readonly changes: (readonly number[])[] = [];
}

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group style="width: 1000px; height: 100px">
			<brn-resizable-panel id="left" />
			<brn-resizable-handle id="separator-left" />
			<brn-resizable-panel id="center" />
			<brn-resizable-handle id="separator-right" />
			<brn-resizable-panel id="right" />
		</brn-resizable-group>
	`,
})
class ThreeSeparated {}

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group style="width: 1000px; height: 100px">
			<brn-resizable-panel id="left" />
			<brn-resizable-handle id="separator-left" style="flex-basis: 10px" />
			<div style="flex: 0 0 40px">fixed size</div>
			<brn-resizable-handle id="separator-right" style="flex-basis: 10px" />
			<brn-resizable-panel id="right" />
		</brn-resizable-group>
	`,
})
class TwoSeparators {}

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group
			style="width: 1000px; height: 100px"
			[resizeTargetMinimumSize]="minimum()"
			(layoutChange)="changes.push($event)"
		>
			<brn-resizable-panel id="left" />
			<brn-resizable-handle id="separator" />
			<brn-resizable-panel id="right" />
		</brn-resizable-group>
	`,
})
class MinimumTarget {
	public readonly minimum = signal(BRN_RESIZE_TARGET_MINIMUM_SIZE);
	public readonly changes: (readonly number[])[] = [];
}

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div id="container" style="position: relative; padding-bottom: 20px">
			<brn-resizable-group style="width: 1000px; height: 100px" (layoutChange)="changes.push($event)">
				<brn-resizable-panel id="left" />
				<brn-resizable-handle id="separator" style="flex-basis: 10px" />
				<brn-resizable-panel id="right" />
			</brn-resizable-group>
			<div id="blocker" style="position: absolute; left: 480px; top: 0; width: 60px; height: 40px"></div>
		</div>
	`,
})
class Stacked {
	public readonly changes: (readonly number[])[] = [];
}

async function create<T>(type: new () => T, configure: (host: T) => void = () => undefined) {
	const fixture = TestBed.createComponent(type);
	configure(fixture.componentInstance);
	await settle(fixture);
	return { fixture, host: fixture.componentInstance };
}

describe('hit regions', () => {
	it('drag panel boundary to resize group [rrp-29]', async () => {
		const { fixture, host } = await create(Boundary);
		expect(host.changes).toHaveLength(1);
		expect(sizes()).toEqual([30, 70]);

		hit(rightEdge('#left'), { ...rightEdge('#left'), x: rightEdge('#left').x + 100 });
		await settle(fixture);
		expect(host.changes).toHaveLength(2);
		expect(sizes()).toEqual([40, 60]);

		hit(rightEdge('#left'), { ...rightEdge('#left'), x: rightEdge('#left').x + 1000 });
		await settle(fixture);
		expect(host.changes).toHaveLength(3);
		expect(sizes()).toEqual([95, 5]);

		hit(rightEdge('#left'), { ...rightEdge('#left'), x: rightEdge('#left').x - 1000 });
		await settle(fixture);
		expect(host.changes).toHaveLength(4);
		expect(sizes()).toEqual([5, 95]);
	});

	it('does not resize a disabled group from a panel boundary', async () => {
		const { fixture, host } = await create(Boundary, (boundary) => boundary.disabled.set(true));
		hit(rightEdge('#left'), { ...rightEdge('#left'), x: rightEdge('#left').x + 100 });
		await settle(fixture);
		expect(host.changes).toHaveLength(1);
		expect(sizes()).toEqual([30, 70]);
	});

	it('should work without an explicit separator [rrp-14]', async () => {
		const { fixture, host } = await create(FixedSizeElements);
		expect(host.changes).toHaveLength(1);

		hit(rightEdge('#foo'), { x: 0, y: 0 });
		await settle(fixture);
		expect(host.changes).toHaveLength(2);

		hit(leftEdge('#bar'), { x: 1000, y: 0 });
		await settle(fixture);
		expect(host.changes).toHaveLength(3);
	});

	it('should work with an explicit separator [rrp-15]', async () => {
		const { fixture, host } = await create(FixedSizeElements);

		hit(leftEdge('[id="bar+baz"]'), { x: 0, y: 0 });
		await settle(fixture);
		expect(host.changes).toHaveLength(2);

		hit(leftEdge('#baz'), { x: 1000, y: 0 });
		await settle(fixture);
		expect(host.changes).toHaveLength(3);
	});

	it('should update focus to the nearest separator [rrp-38]', async () => {
		const { fixture } = await create(ThreeSeparated);
		const separator = one('#separator-right');
		expect(document.activeElement).not.toBe(separator);
		const near = { x: leftEdge('#right').x + 3, y: leftEdge('#right').y };

		const target = one('#right');
		fire('pointermove', near, target);
		fire('pointerdown', near, target);
		fire('pointerup', near, target);
		await settle(fixture);
		expect(document.activeElement).toBe(separator);
	});

	it('should activate the closest separator in the event that there is two [rrp-39]', async () => {
		const { fixture } = await create(TwoSeparators);
		const left = one('#separator-left');
		const right = one('#separator-right');

		for (const [active, other] of [
			[right, left],
			[left, right],
		] as const) {
			const at = centre(`#${active.id}`);
			fire('pointermove', at, active);
			await settle(fixture);
			expect(other.getAttribute('data-separator')).not.toBe('hover');
			expect(active.getAttribute('data-separator')).toBe('hover');

			fire('pointerdown', at, active);
			await settle(fixture);
			expect(other.getAttribute('data-separator')).not.toBe('active');
			expect(active.getAttribute('data-separator')).toBe('active');

			fire('pointerup', at, active);
			await settle(fixture);
			expect(document.activeElement).toBe(active);
		}
	});

	it('widens a thin separator to the resizeTargetMinimumSize [rrp-api-8]', async () => {
		const { fixture, host } = await create(MinimumTarget);
		const edge = leftEdge('#separator');
		const near = { x: edge.x + 12, y: edge.y };

		hit(near, { ...near, x: near.x + 100 });
		await settle(fixture);
		expect(host.changes).toHaveLength(1);

		host.minimum.set({ coarse: brnPx(40), fine: brnPx(40) });
		await settle(fixture);
		hit(near, { ...near, x: near.x + 100 });
		await settle(fixture);
		expect(host.changes).toHaveLength(2);
	});

	it('takes a press on the edge of a region that lands outside the group, on an element around it', async () => {
		const { fixture, host } = await create(Stacked);
		const separator = one('#separator').getBoundingClientRect();
		const bottom = { x: separator.left + separator.width / 2, y: separator.bottom };
		const container = one('#container');
		fire('pointermove', bottom, container);
		fire('pointerdown', bottom, container);
		fire('pointermove', { ...bottom, x: bottom.x - 100 });
		fire('pointerup', { ...bottom, x: bottom.x - 100 });
		await settle(fixture);
		expect(host.changes).toHaveLength(2);
	});

	it('ignores a press on an element in front of the group that covers the region', async () => {
		const { fixture, host } = await create(Stacked);
		const blocker = one('#blocker');
		const separator = one('#separator').getBoundingClientRect();
		const under = { x: separator.left + separator.width / 2, y: separator.top + 10 };
		fire('pointerdown', under, blocker);
		fire('pointermove', { ...under, x: under.x - 100 }, blocker);
		fire('pointerup', { ...under, x: under.x - 100 }, blocker);
		await settle(fixture);
		expect(host.changes).toHaveLength(1);
	});

	it('exports isCoarsePointer [rrp-api-25]', () => {
		expect(brnIsCoarsePointer(window)).toBe(window.matchMedia('(pointer: coarse)').matches);
		expect(brnIsCoarsePointer(null)).toBe(false);
	});
});
