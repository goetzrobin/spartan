import {
	ChangeDetectionStrategy,
	Component,
	signal,
	type TemplateRef,
	viewChild,
	ViewContainerRef,
} from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { BrnCompositeImports } from '../index';
import { BrnCompositeRoot } from './brn-composite-root';
import { type CompositeHost, focus, get, list, mount, press, settle, tabIndexes } from './brn-composite-testing.test';

@Component({
	imports: [BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCompositeRoot data-testid="root">
			@for (group of groups(); track group) {
				<div role="group">
					<div brnCompositeItem #item="brnCompositeItem" [attr.data-testid]="group" [attr.data-index]="item.index()">
						{{ group }}
					</div>
				</div>
			}
			<span data-testid="unrelated">{{ note() }}</span>
		</div>
	`,
})
class Groups {
	public readonly root = viewChild.required(BrnCompositeRoot);
	public readonly groups = signal(['a', 'b', 'c']);
	public readonly note = signal('');
}

@Component({
	imports: [BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCompositeRoot>
			<button brnCompositeItem type="button" data-testid="light">Light</button>
			<ng-template #shadowed>
				<button brnCompositeItem type="button" data-testid="shadow">Shadow</button>
			</ng-template>
			<ng-container #outlet />
		</div>
	`,
})
class AcrossShadow {
	public readonly root = viewChild.required(BrnCompositeRoot);
	public readonly outlet = viewChild.required('outlet', { read: ViewContainerRef });
	public readonly shadowed = viewChild.required<TemplateRef<unknown>>('shadowed');
}

@Component({
	imports: [BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCompositeRoot>
			<div brnCompositeItem data-testid="explicit" label="explicit label">ignored</div>
			<div brnCompositeItem data-testid="null-label" [label]="null">not a label</div>
			<div brnCompositeItem data-testid="text-ref" [labelElement]="text">
				<span #text>from text ref</span>
				-ignored
			</div>
			<div brnCompositeItem data-testid="element-text">from element</div>
		</div>
	`,
})
class Labelled {
	public readonly root = viewChild.required(BrnCompositeRoot);
}

@Component({
	imports: [BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCompositeItem #orphan="brnCompositeItem" data-testid="orphan" [attr.data-index]="orphan.index()">
			Orphan
		</div>
	`,
})
class Orphan {}

function elements(fixture: ComponentFixture<CompositeHost>): (HTMLElement | null)[] {
	return fixture.componentInstance
		.root()
		.items()
		.map((item) => item?.element ?? null);
}

function ids(fixture: ComponentFixture<CompositeHost>): (string | null)[] {
	return elements(fixture).map((element) => element?.getAttribute('data-testid') ?? null);
}

async function mutated(fixture: ComponentFixture<unknown>): Promise<void> {
	await new Promise<void>((resolve) => queueMicrotask(resolve));
	await settle(fixture);
}

describe('the items a composite knows', () => {
	it('cleans up refs on unmount [cmp-56]', async () => {
		const fixture = await mount();
		const root = fixture.componentInstance.root();
		expect(root.items()).toHaveLength(3);
		fixture.destroy();
		expect(root.items()).toEqual([]);
	});

	it('only publishes maps that are aligned with the element registry [cmp-58]', async () => {
		const fixture = await mount();
		fixture.componentInstance.items.set(list('3', '1', '4', '2'));
		await settle(fixture);
		const items = fixture.componentInstance.root().items();
		expect(items.map((item) => item?.index())).toEqual([0, 1, 2, 3]);
		expect(ids(fixture)).toEqual(['3', '1', '4', '2']);
	});

	it('registers explicitly indexed items in their index-addressed slots, in the page [cmp-59]', async () => {
		const fixture = await mount((host) =>
			host.items.set([
				{ id: 'c', index: 2 },
				{ id: 'a', index: 0 },
			]),
		);
		expect(ids(fixture)).toEqual(['a', null, 'c']);
	});

	it('registers a replacement render target [cmp-63]', async () => {
		const fixture = await mount();
		const before = get('2');
		fixture.componentInstance.items.set([{ id: '1' }, { id: '2', tag: 'button' }, { id: '3' }]);
		await settle(fixture);
		expect(get('2')).not.toBe(before);
		expect(elements(fixture)).toEqual([get('1'), get('2'), get('3')]);

		focus(fixture, get('1'));
		press(fixture, get('1'), 'ArrowDown');
		expect(get('2')).toHaveFocus();
	});

	it('updates refs when an item mounts from a nested state update [cmp-65]', async () => {
		const fixture = await mount();
		fixture.componentInstance.items.set(list('1', '2', '3', '4'));
		await settle(fixture);
		expect(ids(fixture)).toEqual(['1', '2', '3', '4']);
	});

	it('updates refs when an item unmounts from a nested state update [cmp-66]', async () => {
		const fixture = await mount();
		fixture.componentInstance.items.set(list('1', '3'));
		await settle(fixture);
		expect(ids(fixture)).toEqual(['1', '3']);
	});

	it('assigns correct guessed indexes during the first render [cmp-68]', () => {
		const fixture = TestBed.createComponent(Groups);
		fixture.detectChanges();
		expect(['a', 'b', 'c'].map((id) => get(id).getAttribute('data-index'))).toEqual(['0', '1', '2']);
		expect(tabIndexes('a', 'b', 'c')).toEqual(['0', '-1', '-1']);
	});

	it('re-registers an item when its explicit index changes or is removed, in the page [cmp-69]', async () => {
		const fixture = await mount((host) => host.items.set([{ id: 'a' }, { id: 'b', index: 3 }]));
		expect(ids(fixture)).toEqual(['a', null, null, 'b']);
		fixture.componentInstance.items.set([{ id: 'a' }, { id: 'b', index: 2 }]);
		await settle(fixture);
		expect(ids(fixture)).toEqual(['a', null, 'b']);
		fixture.componentInstance.items.set(list('a', 'b'));
		await settle(fixture);
		expect(ids(fixture)).toEqual(['a', 'b']);
	});

	it('excludes items detached outside React from the registry [cmp-72]', async () => {
		const fixture = await mount((host) => host.items.set(list('a', 'b', 'c')));
		get('b').remove();
		fixture.componentInstance.items.update((items) => [...items.filter((item) => item.id !== 'b'), { id: 'd' }]);
		await mutated(fixture);
		expect(ids(fixture)).toEqual(['a', 'c', 'd']);
	});

	it('skips detached items while verifying order after a move [cmp-73]', async () => {
		const fixture = TestBed.createComponent(Groups);
		await settle(fixture);
		const root = get('root');
		const b = get('b');
		b.parentElement?.remove();
		root.insertBefore(get('c').parentElement as HTMLElement, get('a').parentElement);
		await mutated(fixture);
		expect(get('c')).toHaveAttribute('data-index', '0');
		expect(get('a')).toHaveAttribute('data-index', '1');
	});

	it('updates indexes when a leaf item moves outside React [cmp-75]', async () => {
		const fixture = await mount((host) => host.items.set(list('a', 'b', 'c')));
		get('root').appendChild(get('a'));
		await mutated(fixture);
		expect(ids(fixture)).toEqual(['b', 'c', 'a']);
		expect(tabIndexes('b', 'c', 'a')).toEqual(['0', '-1', '-1']);
	});

	it('observes each shared mutation root once [cmp-76]', async () => {
		const observe = vi.spyOn(MutationObserver.prototype, 'observe');
		const fixture = TestBed.createComponent(Groups);
		await settle(fixture);
		const observed = observe.mock.calls.filter(([target]) => target === get('root'));
		observe.mockRestore();
		expect(observed).toHaveLength(1);
		expect(observed[0]?.[1]).toEqual({ childList: true, subtree: true });
	});

	it('keeps the observer when a re-registration leaves the order unchanged [cmp-77]', async () => {
		const fixture = TestBed.createComponent(Groups);
		await settle(fixture);
		const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
		fixture.componentInstance.groups.set(['a', 'b', 'c', 'd']);
		await settle(fixture);
		fixture.componentInstance.groups.set(['a', 'b', 'c']);
		await settle(fixture);
		const disconnected = disconnect.mock.calls.length;
		disconnect.mockRestore();
		expect(disconnected).toBe(0);
	});

	it('updates the order of items when their containers are reordered [cmp-18]', async () => {
		const fixture = TestBed.createComponent(Groups);
		await settle(fixture);
		fixture.componentInstance.groups.set(['b', 'a', 'c']);
		await settle(fixture);
		expect(get('b')).toHaveAttribute('tabindex', '0');

		focus(fixture, get('b'));
		press(fixture, get('b'), 'ArrowDown');
		expect(get('a')).toHaveFocus();
	});

	it('updates indexes when keyed groups reorder [cmp-79]', async () => {
		const fixture = TestBed.createComponent(Groups);
		await settle(fixture);
		fixture.componentInstance.groups.set(['c', 'a', 'b']);
		await settle(fixture);
		expect(['c', 'a', 'b'].map((id) => get(id).getAttribute('data-index'))).toEqual(['0', '1', '2']);
	});

	it('observes reorders after the list grows from one item [cmp-80]', async () => {
		const fixture = TestBed.createComponent(Groups);
		fixture.componentInstance.groups.set(['a']);
		await settle(fixture);
		fixture.componentInstance.groups.set(['a', 'b']);
		await settle(fixture);
		get('root').insertBefore(get('b').parentElement as HTMLElement, get('a').parentElement);
		await mutated(fixture);
		expect(get('b')).toHaveAttribute('data-index', '0');
		expect(get('a')).toHaveAttribute('data-index', '1');
	});

	it('updates indexes when grouped items reorder alongside unrelated mutations [cmp-81]', async () => {
		const fixture = TestBed.createComponent(Groups);
		await settle(fixture);
		fixture.componentInstance.note.set('changed');
		fixture.componentInstance.groups.set(['b', 'c', 'a']);
		await settle(fixture);
		expect(['b', 'c', 'a'].map((id) => get(id).getAttribute('data-index'))).toEqual(['0', '1', '2']);
	});

	it('ignores mutations for unrelated leaf nodes [cmp-82]', async () => {
		const fixture = TestBed.createComponent(Groups);
		await settle(fixture);
		const state = fixture.componentInstance.root().state();
		get('unrelated').appendChild(document.createElement('i'));
		await mutated(fixture);
		expect(fixture.componentInstance.root().state()).toBe(state);
	});

	it('registers items that sit across a shadow boundary [cmp-83]', async () => {
		const host = document.createElement('div');
		document.body.appendChild(host);
		const shadowContainer = document.createElement('div');
		host.attachShadow({ mode: 'open' }).appendChild(shadowContainer);
		try {
			const fixture = TestBed.createComponent(AcrossShadow);
			await settle(fixture);
			const root = fixture.componentInstance.root();
			const view = fixture.componentInstance.outlet().createEmbeddedView(fixture.componentInstance.shadowed());
			for (const node of view.rootNodes as Node[]) shadowContainer.appendChild(node);
			await settle(fixture);

			const shadowItem = shadowContainer.querySelector('[data-testid="shadow"]');
			expect(shadowItem).not.toBeNull();
			const registered = root.items().map((item) => item?.element);
			expect(registered).toHaveLength(2);
			expect(registered).toContain(get('light'));
			expect(registered).toContain(shadowItem);
			fixture.destroy();
			expect(root.items()).toHaveLength(0);
		} finally {
			host.remove();
		}
	});

	it('keeps items that are not wrapped in a list inert [cmp-95]', async () => {
		const fixture = TestBed.createComponent(Orphan);
		await settle(fixture);
		expect(get('orphan')).toHaveAttribute('data-index', '-1');
		expect(get('orphan')).not.toHaveAttribute('tabindex');
		expect(() => {
			fixture.destroy();
		}).not.toThrow();
	});
});

describe('the labels of the items', () => {
	it('resolves each label source [cmp-84]', async () => {
		const fixture = TestBed.createComponent(Labelled);
		await settle(fixture);
		const labels = fixture.componentInstance.root().labels();
		expect(labels.map((label) => label?.trim() ?? null)).toEqual([
			'explicit label',
			null,
			'from text ref',
			'from element',
		]);
	});

	it('drops label slots for items that unmount [cmp-85]', async () => {
		const fixture = await mount((host) => host.items.set(['a', 'b', 'c'].map((id) => ({ id, label: id }))));
		expect(fixture.componentInstance.root().labels()).toEqual(['a', 'b', 'c']);
		fixture.componentInstance.items.set([{ id: 'a', label: 'a' }]);
		await settle(fixture);
		expect(fixture.componentInstance.root().labels()).toEqual(['a']);
	});

	it('updates the label of a mounted item [cmp-86]', async () => {
		const fixture = await mount((host) => host.items.set([{ id: 'item', label: 'before' }]));
		expect(fixture.componentInstance.root().labels()).toEqual(['before']);
		fixture.componentInstance.items.set([{ id: 'item', label: 'after' }]);
		await settle(fixture);
		expect(fixture.componentInstance.root().labels()).toEqual(['after']);
	});

	it('publishes item metadata alongside the index [cmp-87]', async () => {
		const fixture = await mount((host) =>
			host.items.set([
				{ id: 'a', metadata: { role: 'first' } },
				{ id: 'b', metadata: { role: 'second' } },
			]),
		);
		const published = fixture.componentInstance
			.root()
			.items()
			.map((item) => ({ index: item?.index(), metadata: item?.metadata() }));
		expect(published).toEqual([
			{ index: 0, metadata: { role: 'first' } },
			{ index: 1, metadata: { role: 'second' } },
		]);
	});
});
