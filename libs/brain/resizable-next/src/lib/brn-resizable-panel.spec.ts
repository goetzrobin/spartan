import { ChangeDetectionStrategy, Component, signal, viewChild, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnResizableImports } from '../index';
import { BrnResizableGroup } from './brn-resizable-group';
import { BrnResizablePanel, type BrnPanelResize } from './brn-resizable-panel';
import { all, drag, expectClose, handle, one, pointer, settle, sizes } from './brn-resizable-testing.test';

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group
			[style.width.px]="width()"
			style="height: 200px"
			(layoutChange)="changes.push($event)"
			(layoutChanged)="completed.push($event)"
		>
			<brn-resizable-panel id="foo" />
			<div id="foo-bar" style="width: 40px">foo+bar</div>
			<brn-resizable-panel id="bar" />
			<brn-resizable-handle id="bar-baz" style="width: 10px" />
			<div id="bar-baz-text" style="width: 40px">bar+baz</div>
			<brn-resizable-panel id="baz" />
			<brn-resizable-handle id="baz-qux-left" style="width: 10px" />
			<div id="baz-qux" style="width: 40px">baz+qux</div>
			<brn-resizable-handle id="baz-qux-right" style="width: 10px" />
			<brn-resizable-panel id="qux" />
		</brn-resizable-group>
	`,
})
class FixedElements {
	public readonly width = signal(1000);
	public readonly changes: (readonly number[])[] = [];
	public readonly completed: (readonly number[])[] = [];
}

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group
			#group="brnResizableGroup"
			[style.width.px]="width()"
			style="height: 200px"
			(layoutChange)="changes.push($event)"
			(layoutChanged)="completed.push($event)"
		>
			<brn-resizable-panel
				#left="brnResizablePanel"
				id="left"
				defaultSize="30%"
				[minSize]="minSize()"
				[collapsible]="collapsible()"
				[collapsedSize]="collapsedSize()"
				(resized)="resizes.push($event)"
			/>
			<brn-resizable-handle style="width: 10px" />
			<brn-resizable-panel id="right" minSize="50px" (resized)="resizes.push($event)" />
		</brn-resizable-group>
	`,
})
class Constrained {
	public readonly group = viewChild.required<BrnResizableGroup>('group');
	public readonly left = viewChild.required<BrnResizablePanel>('left');
	public readonly width = signal(1010);
	public readonly minSize = signal<string | number>('250px');
	public readonly collapsedSize = signal<string | number>('0%');
	public readonly collapsible = signal(true);
	public readonly changes: (readonly number[])[] = [];
	public readonly completed: (readonly number[])[] = [];
	public readonly resizes: BrnPanelResize[] = [];
}

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group style="width: 1000px; height: 100px">
			<brn-resizable-panel id="attribute" defaultSize="30" />
			<brn-resizable-panel id="bound" [defaultSize]="200" />
			<brn-resizable-panel #rest="brnResizablePanel" id="rest" minSize="5" />
		</brn-resizable-group>
	`,
})
class SizeForms {
	public readonly rest = viewChild.required<BrnResizablePanel>('rest');
}

async function create<T>(type: Type<T>, configure: (host: T) => void = () => undefined) {
	const fixture = TestBed.createComponent(type);
	configure(fixture.componentInstance);
	await settle(fixture);
	return { fixture, host: fixture.componentInstance };
}

function centerOf(element: Element): number {
	const box = element.getBoundingClientRect();
	return box.left + box.width / 2;
}

describe('fixed size elements', () => {
	it('should not be interactive directly [rrp-13]', async () => {
		const { fixture, host } = await create(FixedElements);
		expect(host.changes).toHaveLength(1);
		for (const id of ['foo-bar', 'bar-baz-text', 'baz-qux']) {
			const element = one(`#${id}`);
			drag(element, centerOf(element), 0);
			await settle(fixture);
		}
		expect(host.changes).toHaveLength(1);
	});

	it('should work with two explicit separators [rrp-16]', async () => {
		const { fixture, host } = await create(FixedElements);
		const left = one('#baz-qux-left');
		drag(left, centerOf(left), 0);
		await settle(fixture);
		expect(host.completed).toHaveLength(2);

		const right = one('#baz-qux-right');
		drag(right, centerOf(right), 1000);
		await settle(fixture);
		expect(host.completed).toHaveLength(3);
	});

	it('panel widths, excluding other DOM elements [rrp-122]', async () => {
		await create(FixedElements);
		const panelWidths = all('[data-panel]').map((panel) => panel.getBoundingClientRect().width);
		const fixed = 3 * 40 + 3 * 10;
		expectClose(
			panelWidths,
			[1, 1, 1, 1].map(() => (1000 - fixed) / 4),
			0,
		);
		expect(sizes()).toEqual([25, 25, 25, 25]);
	});
});

describe('size forms', () => {
	it('reads a size attribute as a percentage and a bound number as pixels [rrp-api-13]', async () => {
		await create(SizeForms);
		expectClose(sizes(), [30, 20, 50]);
	});

	it('resizes to a number of pixels or a string without a unit in percent [rrp-api-17]', async () => {
		const { fixture, host } = await create(SizeForms);
		host.rest().resize(100);
		await settle(fixture);
		expect(host.rest().getSize()).toEqual({ asPercentage: 10, inPixels: 100 });

		host.rest().resize('40');
		await settle(fixture);
		expect(host.rest().getSize()).toEqual({ asPercentage: 40, inPixels: 400 });
	});
});

describe('resize events', () => {
	it('resizing the window should revalidate group layout constraints [rrp-41]', async () => {
		const { fixture, host } = await create(Constrained);
		expect(host.group().getLayout()).toEqual({ left: 30, right: 70 });
		expect(host.changes).toHaveLength(1);
		expect(host.completed).toHaveLength(1);

		host.width.set(510);
		await settle(fixture);
		expect(host.changes).toHaveLength(2);
		expect(host.completed).toHaveLength(2);
		expect(host.group().getLayout()).toEqual({ left: 50, right: 50 });

		host.width.set(1010);
		await settle(fixture);
		expect(host.group().getLayout()).toEqual({ left: 50, right: 50 });
		expect(host.changes).toHaveLength(2);
	});

	it('resizing the window should revalidate group layout constraints alt [rrp-42]', async () => {
		const { fixture, host } = await create(Constrained, (constrained) => {
			constrained.minSize.set('50px');
			constrained.collapsible.set(false);
		});
		host.width.set(510);
		await settle(fixture);
		const separator = handle();
		const start = centerOf(separator);
		pointer('pointerdown', separator, { x: start });
		pointer('pointermove', separator, { x: 0 });
		await settle(fixture);
		expect(host.group().getLayout()['left']).toBeCloseTo(10, 0);
		expect(host.completed).toHaveLength(1);
		pointer('pointerup', separator, { x: 0 });
		await settle(fixture);
		expect(host.completed).toHaveLength(2);
	});

	it('resizing the window should notify Panel resize handlers [rrp-43, rrp-api-16]', async () => {
		const { fixture, host } = await create(Constrained);
		expect(host.resizes.map((resize) => resize.id)).toEqual(['left', 'right']);
		expect(host.resizes[0]).toEqual({ id: 'left', size: { asPercentage: 30, inPixels: 300 }, previous: null });

		host.resizes.length = 0;
		host.width.set(510);
		await settle(fixture);
		const left = host.resizes.find((resize) => resize.id === 'left');
		expect(left?.size).toEqual({ asPercentage: 50, inPixels: 250 });
		expect(left?.previous?.asPercentage).toBe(30);
	});
});

describe('panel api', () => {
	it('collapses below half of its minimum size and expands past it [rrp-api-15, rrp-api-14]', async () => {
		const { fixture, host } = await create(Constrained, (constrained) => {
			constrained.minSize.set('20%');
			constrained.collapsedSize.set('5%');
		});
		const separator = handle();
		const start = centerOf(separator);
		drag(separator, start, start - 120);
		await settle(fixture);
		expect(host.group().getLayout()['left']).toBe(20);
		drag(separator, start - 100, start - 220);
		await settle(fixture);
		expect(host.group().getLayout()['left']).toBe(5);
		expect(host.left().isCollapsed()).toBe(true);
	});

	it('imperative collapse, expand, getSize, isCollapsed and resize [rrp-api-17, rrp-18]', async () => {
		const { fixture, host } = await create(Constrained, (constrained) => constrained.minSize.set('10%'));
		const panel = host.left();
		expect(panel.getSize()).toEqual({ asPercentage: 30, inPixels: 300 });
		expect(panel.isCollapsed()).toBe(false);

		panel.collapse();
		await settle(fixture);
		expect(panel.isCollapsed()).toBe(true);
		expect(sizes()).toEqual([0, 100]);

		panel.expand();
		await settle(fixture);
		expect(panel.getSize().asPercentage).toBe(30);

		panel.resize('200px');
		await settle(fixture);
		expect(panel.getSize()).toEqual({ asPercentage: 20, inPixels: 200 });
	});

	it('a group reference reads the layout [rrp-17]', async () => {
		const { host } = await create(Constrained);
		expect(host.group().getLayout()['left']).toBe(30);
		expect(host.left().getSize().asPercentage).toBe(30);
	});
});

describe('resizable parts without helm', () => {
	it('set no data-slot: the styled parts name their own slots', async () => {
		@Component({
			imports: [BrnResizableImports],
			changeDetection: ChangeDetectionStrategy.OnPush,
			template: `
				<brn-resizable-group>
					<brn-resizable-panel />
					<brn-resizable-handle />
					<brn-resizable-panel />
				</brn-resizable-group>
			`,
		})
		class Bare {}
		const fixture = TestBed.createComponent(Bare);
		await settle(fixture);
		expect(all('[data-panel-group], [data-panel], [data-separator]').length).toBe(4);
		expect(all('[data-slot]')).toEqual([]);
	});
});
