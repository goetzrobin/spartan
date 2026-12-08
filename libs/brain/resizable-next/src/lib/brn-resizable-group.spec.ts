import { ChangeDetectionStrategy, Component, signal, type Type, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnResizableImports } from '../index';
import { BrnResizableGroup } from './brn-resizable-group';
import { BrnResizablePanel } from './brn-resizable-panel';
import { all, drag, expectClose, handle, one, press, settle, sizes } from './brn-resizable-testing.test';

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group
			orientation="vertical"
			keyboardResizeBy="1"
			style="width: 400px; height: 1000px"
			[(layout)]="layout"
		>
			@if (showStart()) {
				<brn-resizable-panel />
				<brn-resizable-handle />
			}
			<brn-resizable-panel defaultSize="40%" />
			<brn-resizable-handle />
			@if (showMiddle()) {
				<brn-resizable-panel />
				<brn-resizable-handle />
			}
			<brn-resizable-panel defaultSize="60%" />
			@if (showEnd()) {
				<brn-resizable-handle />
				<brn-resizable-panel defaultSize="25%" />
			}
		</brn-resizable-group>
	`,
})
class DynamicHost {
	public readonly layout = signal<readonly number[]>([10, 90]);
	public readonly showStart = signal(false);
	public readonly showMiddle = signal(false);
	public readonly showEnd = signal(false);
}

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group style="width: 1000px; height: 200px">
			<brn-resizable-panel defaultSize="25%" />
			<brn-resizable-panel defaultSize="75%" />
		</brn-resizable-group>
	`,
})
class DefaultSizes {}

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [style.display]="hidden() ? 'none' : 'block'">
			<brn-resizable-group
				#group="brnResizableGroup"
				[id]="groupId()"
				[defaultLayout]="defaultLayout()"
				style="width: 1000px; height: 200px"
				(layoutChange)="changes.push($event)"
				(layoutChanged)="completed.push($event)"
			>
				<brn-resizable-panel [id]="ids()[0]" [defaultSize]="defaultSize()" maxSize="45%" />
				<brn-resizable-handle id="separator" />
				<brn-resizable-panel [id]="ids()[1]" />
				@for (id of extra(); track id) {
					<brn-resizable-handle />
					<brn-resizable-panel [id]="id" />
				}
			</brn-resizable-group>
		</div>
	`,
})
class Observed {
	public readonly group = viewChild.required<BrnResizableGroup>('group');
	public readonly hidden = signal(false);
	public readonly groupId = signal<string | null>(null);
	public readonly ids = signal<readonly [string, string]>(['left', 'right']);
	public readonly extra = signal<readonly string[]>([]);
	public readonly defaultSize = signal<string | number | null>(null);
	public readonly defaultLayout = signal<Record<string, number> | null>(null);
	public readonly changes: (readonly number[])[] = [];
	public readonly completed: (readonly number[])[] = [];
}

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group #group="brnResizableGroup" style="width: 1000px; height: 200px"></brn-resizable-group>
	`,
})
class EmptyGroup {
	public readonly group = viewChild.required<BrnResizableGroup>('group');
}

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group style="width: 1000px; height: 200px">
			<brn-resizable-panel [id]="first()" />
			<brn-resizable-handle [id]="separator()" />
			<brn-resizable-panel id="center" />
			<brn-resizable-handle id="other" />
			<brn-resizable-panel [id]="last()" />
		</brn-resizable-group>
	`,
})
class Duplicates {
	public readonly first = signal('left');
	public readonly last = signal('right');
	public readonly separator = signal('foo');
}

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group
			#group="brnResizableGroup"
			style="width: 1000px; height: 200px"
			(layoutChange)="changed($event)"
			(layoutChanged)="completed.push($event)"
		>
			<brn-resizable-panel id="left" />
			<brn-resizable-handle />
			<brn-resizable-panel id="right" />
		</brn-resizable-group>
	`,
})
class Reentrant {
	public readonly group = viewChild.required<BrnResizableGroup>('group');
	public readonly changes: (readonly number[])[] = [];
	public readonly completed: (readonly number[])[] = [];
	public readonly results: unknown[] = [];
	public snapTo: Record<string, number> | null = null;

	public changed(values: readonly number[]): void {
		this.changes.push(values);
		const target = this.snapTo;
		if (target === null) return;
		this.snapTo = null;
		this.results.push(this.group().setLayout(target));
	}
}

@Component({
	imports: [BrnResizablePanel],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-panel />
	`,
})
class Orphan {}

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group style="width: 1000px; height: 200px">
			<brn-resizable-panel />
			<brn-resizable-handle />
			<brn-resizable-panel id="right" />
		</brn-resizable-group>
	`,
})
class GeneratedIds {}

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group
			#group="brnResizableGroup"
			[defaultLayout]="{ left: 20, middle: 30, right: 50 }"
			style="width: 1000px; height: 100px"
		>
			<brn-resizable-panel id="left" />
			@if (showMiddle()) {
				<brn-resizable-panel id="middle" />
			}
			<brn-resizable-panel id="right" />
		</brn-resizable-group>
	`,
})
class StaleDefaultLayout {
	public readonly group = viewChild.required<BrnResizableGroup>('group');
	public readonly showMiddle = signal(true);
}

async function create<T>(type: Type<T>, configure: (host: T) => void = () => undefined) {
	const fixture = TestBed.createComponent(type);
	configure(fixture.componentInstance);
	await settle(fixture);
	return { fixture, host: fixture.componentInstance };
}

function sum(values: readonly number[]): number {
	return values.reduce((total, value) => total + value, 0);
}

describe('BrnResizableGroup 1.x behaviour', () => {
	it('initializes a panel added after the group has rendered [old-rsz-5]', async () => {
		const { fixture, host } = await create(DynamicHost);
		host.showEnd.set(true);
		await settle(fixture);
		expectClose(host.layout(), [30, 45, 25]);

		press(handle(1), 'ArrowDown');
		await settle(fixture);
		expectClose(host.layout(), [30, 46, 24]);
	});

	it('keeps default sizes ahead of the initial layout values [old-rsz-6]', async () => {
		const { host } = await create(DynamicHost);
		expect(host.layout()).toEqual([40, 60]);
	});

	it('uses an equal share for a panel inserted at the beginning without a default size [old-rsz-7]', async () => {
		const { fixture, host } = await create(DynamicHost);
		host.showStart.set(true);
		await settle(fixture);
		expectClose(host.layout(), [100 / 3, (40 * 2) / 3, 40]);
		expect(sum(host.layout())).toBeCloseTo(100);

		press(handle(1), 'ArrowDown');
		await settle(fixture);
		expectClose(host.layout(), [100 / 3, (40 * 2) / 3 + 1, 39]);
	});

	it('uses an equal share for a panel inserted in the middle without a default size [old-rsz-8]', async () => {
		const { fixture, host } = await create(DynamicHost);
		host.showMiddle.set(true);
		await settle(fixture);
		expectClose(host.layout(), [(40 * 2) / 3, 100 / 3, 40]);
	});

	it('preserves surviving panel sizes when a dynamic panel is removed [old-rsz-9]', async () => {
		const { fixture, host } = await create(DynamicHost);
		host.showMiddle.set(true);
		await settle(fixture);
		expectClose(host.layout(), [(40 * 2) / 3, 100 / 3, 40]);

		host.showMiddle.set(false);
		await settle(fixture);
		expectClose(host.layout(), [40, 60]);
	});

	it('preserves resized panel proportions when a new panel is added [old-rsz-10]', async () => {
		const { fixture, host } = await create(DynamicHost);
		press(handle(), 'ArrowDown');
		await settle(fixture);
		expect(host.layout()).toEqual([41, 59]);

		host.showEnd.set(true);
		await settle(fixture);
		expectClose(host.layout(), [30.75, 44.25, 25]);
	});

	it('honors a complete external layout supplied with a panel insertion [old-rsz-11]', async () => {
		const { fixture, host } = await create(DynamicHost);
		host.showMiddle.set(true);
		host.layout.set([20, 30, 50]);
		await settle(fixture);
		expect(host.layout()).toEqual([20, 30, 50]);
		expect(sizes()).toEqual([20, 30, 50]);
	});

	it('renders panels at their default sizes on the first paint (no 50/50 flash) [old-rsz-12, rrp-6]', () => {
		const fixture = TestBed.createComponent(DefaultSizes);
		fixture.detectChanges();
		expect(all('[data-slot="resizable-panel"]').map((panel) => panel.style.flexGrow)).toEqual(['25', '75']);
	});

	it('is idempotent when re-applying the already-applied fractional layout (no NG0103 feedback) [old-rsz-13]', async () => {
		const fractional = [50.669642857142854, 49.330357142857146];
		const { fixture, host } = await create(DynamicHost);
		host.layout.set([...fractional]);
		await settle(fixture);
		expect(host.layout()).toEqual([50.67, 49.33]);
		expect(sizes()).toEqual([50.67, 49.33]);

		host.layout.set([...fractional]);
		await settle(fixture);
		expect(host.layout()).toEqual(fractional);
		expect(sizes()).toEqual([50.67, 49.33]);
	});

	it('applies an external layout update without a panel membership change [old-rsz-14]', async () => {
		const { fixture, host } = await create(DynamicHost);
		host.layout.set([35, 65]);
		await settle(fixture);
		expect(host.layout()).toEqual([35, 65]);
		expect(sizes()).toEqual([35, 65]);
	});
});

describe('Group', () => {
	it('should support updates to either Group or Panel ids [rrp-50]', async () => {
		const { fixture, host } = await create(Observed, (observed) => observed.groupId.set('a'));
		expect(one('[data-group]').id).toBe('a');
		host.ids.set(['b-a', 'b-b']);
		await settle(fixture);
		expect(all('[data-panel]').map((panel) => panel.id)).toEqual(['b-a', 'b-b']);
		host.groupId.set('c');
		await settle(fixture);
		expect(one('[data-group]').id).toBe('c');
		expect(all('[data-panel]').map((panel) => panel.getAttribute('data-panel-group-id'))).toEqual(['c', 'c']);
		expect(sizes()).toEqual([45, 55]);
	});

	it('defaultLayout should be ignored if it does not match Panel ids [rrp-51]', async () => {
		const { host } = await create(Observed, (observed) => observed.defaultLayout.set({ left: 30, other: 70 }));
		expect(host.group().getLayout()).toEqual({ left: 45, right: 55 });
	});

	it('defaultLayout is used when it matches Panel ids [rrp-api-2]', async () => {
		const { host } = await create(Observed, (observed) => observed.defaultLayout.set({ left: 30, right: 70 }));
		expect(host.group().getLayout()).toEqual({ left: 30, right: 70 });
	});

	it('defaultLayout should be ignored if it does not match Panel ids (mounted within hidden subtree) [rrp-52]', async () => {
		const { fixture, host } = await create(Observed, (observed) => {
			observed.hidden.set(true);
			observed.defaultLayout.set({ left: 30, other: 70 });
		});
		host.hidden.set(false);
		await settle(fixture);
		expect(host.group().getLayout()).toEqual({ left: 45, right: 55 });
	});
});

describe('Group › groupRef', () => {
	it('should work with an empty Group [rrp-54]', async () => {
		const { host } = await create(EmptyGroup);
		expect(host.group().getLayout()).toEqual({});
		expect(host.group().setLayout({})).toEqual({ kind: 'applied', layout: {} });
		expect(host.group().setLayout({ foo: 50, bar: 50 })).toEqual({ kind: 'applied', layout: {} });
	});

	it('should work within a hidden subtree [rrp-55, rrp-48]', async () => {
		const { fixture, host } = await create(Observed, (observed) => {
			observed.hidden.set(true);
			observed.defaultSize.set('35%');
		});
		expect(host.changes).toEqual([]);
		expect(host.group().getLayout()).toEqual({});
		host.group().setLayout({ left: 45, right: 55 });
		expect(host.group().getLayout()).toEqual({});

		host.hidden.set(false);
		await settle(fixture);
		expect(host.group().getLayout()).toEqual({ left: 35, right: 65 });
		expect(host.changes).toEqual([[35, 65]]);
	});

	it('should allow layout to be read or written on mount [rrp-56, rrp-api-9, rrp-api-10, rrp-api-24]', async () => {
		const { fixture, host } = await create(Observed, (observed) => observed.defaultSize.set('25%'));
		expect(host.group().getLayout()).toEqual({ left: 25, right: 75 });
		expect(host.group().setLayout({ left: 40, right: 60 })).toEqual({
			kind: 'applied',
			layout: { left: 40, right: 60 },
		});
		await settle(fixture);
		expect(sizes()).toEqual([40, 60]);
	});
});

describe('Group › setLayout from a layoutChange handler', () => {
	it('queues the call, reports it as queued, applies it after the current step, and the outer call returns its own layout [rrp-api-10]', async () => {
		const { fixture, host } = await create(Reentrant);
		expect(host.group().getLayout()).toEqual({ left: 50, right: 50 });
		host.snapTo = { left: 20, right: 80 };
		expect(host.group().setLayout({ left: 40, right: 60 })).toEqual({
			kind: 'applied',
			layout: { left: 40, right: 60 },
		});
		await settle(fixture);
		expect(host.results).toEqual([{ kind: 'queued' }]);
		expect(host.changes.slice(-2)).toEqual([
			[40, 60],
			[20, 80],
		]);
		expect(host.completed.slice(-2)).toEqual([
			[40, 60],
			[20, 80],
		]);
		expect(host.group().getLayout()).toEqual({ left: 20, right: 80 });
		expect(sizes()).toEqual([20, 80]);
	});
});

describe('Group › defaultLayout after an update', () => {
	it('ignores a default layout that no longer matches after a panel is removed [rrp-75, rrp-84]', async () => {
		const { fixture, host } = await create(StaleDefaultLayout);
		expect(host.group().getLayout()).toEqual({ left: 20, middle: 30, right: 50 });

		host.showMiddle.set(false);
		await settle(fixture);
		const layout = host.group().getLayout();
		expect(Object.keys(layout)).toEqual(['left', 'right']);
		expect(layout['left']).toBeCloseTo((20 / 70) * 100, 1);
		expect(layout['right']).toBeCloseTo((50 / 70) * 100, 1);
	});
});

describe('Group › onLayoutChange and onLayoutChanged', () => {
	it('should not be called before layout has been initialized [rrp-57]', async () => {
		const { fixture, host } = await create(Observed);
		expect(host.changes).toEqual([[45, 55]]);
		expect(host.completed).toEqual([[45, 55]]);
		await settle(fixture);
		expect(host.changes).toHaveLength(1);
		expect(host.completed).toHaveLength(1);
	});

	it('should be called with default layout [rrp-58]', async () => {
		const { fixture, host } = await create(Observed, (observed) => observed.defaultSize.set('40%'));
		expect(host.changes).toEqual([[40, 60]]);
		expect(host.completed).toEqual([[40, 60]]);
		host.groupId.set('something');
		await settle(fixture);
		expect(host.changes).toHaveLength(1);
		expect(host.completed).toHaveLength(1);
	});

	it('should be called when panels change [rrp-59]', async () => {
		const { fixture, host } = await create(Observed, (observed) => observed.defaultSize.set('40%'));
		host.extra.set(['c', 'd']);
		await settle(fixture);
		expect(host.changes).toHaveLength(2);
		expect(host.completed).toHaveLength(2);
		expect(sum(host.changes[1] ?? [])).toBeCloseTo(100);
		expect(host.changes[1]).toEqual(host.completed[1]);
		expect(host.group().getLayout()).toEqual({ left: 20, right: 30, c: 25, d: 25 });
	});

	it('should be called once per layout change [rrp-60]', async () => {
		const { fixture, host } = await create(Observed, (observed) => observed.defaultSize.set('40%'));
		host.changes.length = 0;
		host.completed.length = 0;
		const separator = handle();
		const start = separator.getBoundingClientRect().left;

		drag(separator, start, start - 100);
		await settle(fixture);
		expect(host.changes).toHaveLength(1);
		expect(host.completed).toHaveLength(1);
		expect(host.changes[0]).toEqual(host.completed[0]);

		host.changes.length = 0;
		host.completed.length = 0;
		drag(separator, start, start + 0.0001);
		await settle(fixture);
		expect(host.changes).toEqual([]);
		expect(host.completed).toEqual([]);
	});
});

describe('Group › host styles', () => {
	it('lays panels out along the orientation without wrapping [rrp-api-1, rrp-api-12, rrp-api-23]', async () => {
		const { fixture, host } = await create(DynamicHost);
		const group = one('[data-group]');
		expect(group.getAttribute('data-orientation')).toBe('vertical');
		expect(group.style.display).toBe('flex');
		expect(group.style.flexDirection).toBe('column');
		expect(group.style.flexWrap).toBe('nowrap');
		expect(group.style.overflow).toBe('hidden');
		expect(handle().style.flexGrow).toBe('0');
		expect(handle().style.flexShrink).toBe('0');
		expect(handle().getAttribute('aria-orientation')).toBe('horizontal');
		host.layout.set([25, 75]);
		await settle(fixture);
		const heights = all('[data-panel]').map((panel) => panel.getBoundingClientRect().height);
		expect(heights[1] ?? 0).toBeGreaterThan(heights[0] ?? 0);
	});
});

describe('Group › invariants', () => {
	it('duplicate panel ids [rrp-61]', async () => {
		await expect(create(Duplicates, (host) => host.separator.set('left'))).resolves.toBeDefined();
		TestBed.resetTestingModule();
		await expect(create(Duplicates, (host) => host.last.set('left'))).rejects.toThrow(
			'Panel ids must be unique; id "left" was used more than once',
		);
	});

	it('duplicate separator ids [rrp-62]', async () => {
		await expect(create(Duplicates, (host) => host.separator.set('other'))).rejects.toThrow(
			'Separator ids must be unique; id "other" was used more than once',
		);
	});
});

describe('Group › HTML attributes', () => {
	it('should expose explicit id and testid [rrp-63, rrp-api-5]', async () => {
		await create(Observed, (observed) => observed.groupId.set('group'));
		const group = one('[data-group]');
		expect(group.id).toBe('group');
		expect(group.getAttribute('data-testid')).toBe('group');
	});
});

describe('Panel', () => {
	it('should throw if rendered outside of a Group [rrp-88]', () => {
		expect(() => TestBed.createComponent(Orphan)).toThrow(/BrnResizableGroup/);
	});

	it('should expose id as testid [rrp-90, rrp-93, rrp-332]', async () => {
		await create(Observed);
		const panel = one('[data-panel]');
		expect(panel.id).toBe('left');
		expect(panel.getAttribute('data-testid')).toBe('left');
	});

	it('should assign an id prop to support the ARIA separator [rrp-94, rrp-333]', async () => {
		await create(GeneratedIds);
		const panel = one('[data-panel]');
		expect(panel.id).not.toBe('');
		expect(panel.getAttribute('data-testid')).toBe(panel.id);
	});
});

describe('Separator', () => {
	it('should expose id and data-testid [rrp-95, rrp-api-22]', async () => {
		await create(Observed);
		expect(handle().id).toBe('separator');
		expect(handle().getAttribute('data-testid')).toBe('separator');
	});

	it('should identify its primary panel if and only if it has an explicit id [rrp-97]', async () => {
		await create(GeneratedIds);
		expect(handle().hasAttribute('aria-controls')).toBe(false);
		TestBed.resetTestingModule();
		await create(Observed);
		expect(handle().getAttribute('aria-controls')).toBe('left');
	});
});

describe('default panel sizes', () => {
	@Component({
		imports: [BrnResizableImports],
		changeDetection: ChangeDetectionStrategy.OnPush,
		template: `
			<brn-resizable-group style="width: 1000px; height: 200px; font-size: 16px">
				<brn-resizable-panel id="left" [defaultSize]="size()" minSize="50px" />
				<brn-resizable-handle style="width: 24px" />
				<brn-resizable-panel id="middle" collapsible [defaultSize]="empty()" minSize="50px" />
				<brn-resizable-handle style="width: 24px" />
				<brn-resizable-panel id="right" minSize="50px" />
			</brn-resizable-group>
		`,
	})
	class Units {
		public readonly size = signal('30%');
		public readonly empty = signal('0%');
	}

	function widths(): number[] {
		return all('[data-panel]').map((panel) => panel.getBoundingClientRect().width);
	}

	async function render(size: string, empty: string) {
		const { fixture } = await create(Units, (host) => {
			host.size.set(size);
			host.empty.set(empty);
		});
		return fixture;
	}

	it('percentages [rrp-9]', async () => {
		await render('30%', '0%');
		expect(sizes()).toEqual([30, 0, 70]);
	});

	it('pixels [rrp-10, rrp-api-13]', async () => {
		await render('200px', '0px');
		expectClose(widths(), [200, 0, 752], 0);
	});

	it('rems [rrp-11]', async () => {
		await render('10rem', '0rem');
		const root = parseFloat(getComputedStyle(document.documentElement).fontSize);
		expectClose(widths(), [10 * root, 0, 952 - 10 * root], 0);
	});

	it('vw [rrp-12]', async () => {
		await render('25vw', '0vw');
		const quarter = window.innerWidth / 4;
		expectClose(widths(), [quarter, 0, 952 - quarter], 0);
	});
});
