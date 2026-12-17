import { ChangeDetectionStrategy, Component, signal, type Type, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnResizableImports } from '../index';
import type { BrnLayoutStorage } from './brn-resizable-group';
import { BrnResizableGroup } from './brn-resizable-group';
import { drag, handle, settle, sizes } from './brn-resizable-testing.test';

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group
			#group="brnResizableGroup"
			autoSaveId="test-group-id"
			[storage]="storage"
			style="width: 1000px; height: 200px"
		>
			<brn-resizable-panel id="foo" />
			<brn-resizable-handle />
			<brn-resizable-panel id="bar" />
			@if (third()) {
				<brn-resizable-handle />
				<brn-resizable-panel id="baz" />
			}
		</brn-resizable-group>
	`,
})
class Saved {
	public readonly group = viewChild.required<BrnResizableGroup>('group');
	public readonly third = signal(false);
	public readonly stored = new Map<string, string>();
	public readonly reads: string[] = [];
	public readonly writes: [string, string][] = [];
	public readonly storage: BrnLayoutStorage = {
		getItem: (key) => {
			this.reads.push(key);
			return this.stored.get(key) ?? null;
		},
		setItem: (key, value) => {
			this.writes.push([key, value]);
			this.stored.set(key, value);
		},
	};
}

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group
			#group="brnResizableGroup"
			[defaultLayout]="defaultLayout()"
			style="width: 1000px; height: 200px"
		>
			@for (panel of panels(); track panel.id) {
				@if (!$first) {
					<brn-resizable-handle />
				}
				<brn-resizable-panel [id]="panel.id" [defaultSize]="panel.defaultSize" />
			}
		</brn-resizable-group>
	`,
})
class Defaults {
	public readonly group = viewChild.required<BrnResizableGroup>('group');
	public readonly defaultLayout = signal<Record<string, number> | null>(null);
	public readonly panels = signal<readonly { readonly id: string; readonly defaultSize: string | null }[]>([]);
}

async function create<T>(type: Type<T>, configure: (host: T) => void = () => undefined) {
	const fixture = TestBed.createComponent(type);
	configure(fixture.componentInstance);
	await settle(fixture);
	return { fixture, host: fixture.componentInstance };
}

function panels(...ids: string[]) {
	return ids.map((id) => ({ id, defaultSize: null }));
}

const KEY = 'spartan-resizable:test-group-id:foo:bar';

describe('saved layouts', () => {
	it('should read/write from the provided Storage API [rrp-71, rrp-87, rrp-api-11]', async () => {
		const { fixture, host } = await create(Saved);
		expect(host.reads).toContain(KEY);
		expect(host.writes).toEqual([[KEY, JSON.stringify({ foo: 50, bar: 50 })]]);

		const separator = handle();
		const start = separator.getBoundingClientRect().left;
		drag(separator, start, start - 150);
		await settle(fixture);
		expect(host.writes).toHaveLength(2);
		expect(host.writes[1]?.[0]).toBe(KEY);
		expect(JSON.parse(host.writes[1]?.[1] ?? '{}')).toEqual(host.group().getLayout());
	});

	it('restores the saved layout of the group and panel ids [rrp-api-11]', async () => {
		const { host } = await create(Saved, (saved) => saved.stored.set(KEY, JSON.stringify({ foo: 35, bar: 65 })));
		expect(host.group().getLayout()).toEqual({ foo: 35, bar: 65 });
		expect(sizes()).toEqual([35, 65]);
	});

	it.each(['not json {', '[50, 50]', '"text"', JSON.stringify({ foo: 'wide', bar: 50 })])(
		'ignores a corrupt saved layout (%s) without throwing',
		async (text) => {
			const { host } = await create(Saved, (saved) => saved.stored.set(KEY, text));
			expect(host.group().getLayout()).toEqual({ foo: 50, bar: 50 });
			expect(sizes()).toEqual([50, 50]);
		},
	);

	it('should save separate layouts per panel group when panelIds param is present [rrp-76]', async () => {
		const { fixture, host } = await create(Saved);
		host.third.set(true);
		await settle(fixture);
		const keys = host.writes.map(([key]) => key);
		expect(keys).toContain('spartan-resizable:test-group-id:foo:bar:baz');
		expect(host.stored.get(KEY)).toBe(JSON.stringify({ foo: 50, bar: 50 }));
	});
});

describe('should ignore temporarily invalid layouts', () => {
	it('on mount (ids mismatch) [rrp-73, rrp-82]', async () => {
		const { host } = await create(Defaults, (defaults) => {
			defaults.defaultLayout.set({ left: 20, right: 50 });
			defaults.panels.set(panels('before', 'after'));
		});
		expect(host.group().getLayout()).toEqual({ before: 50, after: 50 });
	});

	it('on mount (num panels mismatch) [rrp-74, rrp-83]', async () => {
		const { host } = await create(Defaults, (defaults) => {
			defaults.defaultLayout.set({ left: 20, middle: 30, right: 50 });
			defaults.panels.set(panels('left', 'right'));
		});
		expect(host.group().getLayout()).toEqual({ left: 50, right: 50 });
	});

	it('should ignore invalid layouts (panel ids mismatch) [rrp-77, rrp-86]', async () => {
		const { host } = await create(Defaults, (defaults) => {
			defaults.defaultLayout.set({ foo: 40, bar: 60 });
			defaults.panels.set([
				{ id: 'bar', defaultSize: '30%' },
				{ id: 'baz', defaultSize: null },
			]);
		});
		expect(host.group().getLayout()).toEqual({ bar: 30, baz: 70 });
	});
});
