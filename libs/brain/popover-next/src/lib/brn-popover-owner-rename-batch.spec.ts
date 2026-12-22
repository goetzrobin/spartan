import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { createBrnPopoverHandle } from './brn-popover-handle';
import { BrnPopoverTriggerCell } from './brn-popover-trigger-cell';
import { brnPopoverAnchorTrigger } from './model/brn-popover-derived';
import { toBrnTriggerId } from './model/brn-popover-model';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [handle]="handle" [triggerId]="wanted()" [triggerRenamed]="mode()">
			<div brnPopoverPopup *brnPopoverPortal>Popup</div>
		</div>
	`,
})
class HandleHost {
	public readonly handle = createBrnPopoverHandle();
	public readonly wanted = signal<string | undefined>(undefined);
	public readonly mode = signal<'follow' | 'close'>('follow');
}

/** Buttons that a list reuses for its rows, under an owner that puts its own name before the row. */
class Rows {
	private readonly _names: { owner: string; idOf: ((row: string) => string) | null } = { owner: 'x', idOf: null };
	public readonly host = TestBed.createComponent(HandleHost).componentInstance;
	public readonly handle = this.host.handle;
	public readonly buttons: readonly { readonly element: HTMLElement; show(row: string): void; remove(): void }[];

	constructor(rows: readonly string[]) {
		this.buttons = rows.map((first) => this._button(first));
	}

	/** The owner names its buttons by `idOf`, a button of its own keeps what `own` gave it. */
	public call(newId: (id: string) => string, idOf: (row: string) => string): void {
		this._names.idOf = idOf;
		this.handle.ownerRenamed((id) => toBrnTriggerId(newId(id)));
	}

	/** Gives the owner another name without telling the handle. */
	public name(owner: string): void {
		this._names.owner = owner;
	}

	public ownerRenamed(owner: string): void {
		const before = this._names.owner;
		this._names.owner = owner;
		this.handle.ownerRenamed((id) => toBrnTriggerId(id.replace(new RegExp(`^${before}-`), `${owner}-`)));
	}

	private _button(first: string) {
		const shown = { row: first };
		const element = document.createElement('button');
		const id = () => toBrnTriggerId(this._names.idOf?.(shown.row) ?? `${this._names.owner}-${shown.row}`);
		const cell = new BrnPopoverTriggerCell({
			element,
			disabled: () => false,
			payload: () => `row ${shown.row}`,
			closeDelay: () => 0,
			press: () => 'toggles',
			ownerRenamed: () => cell.rename(id(), 'owner'),
		});
		cell.register(this.handle, id());
		return {
			element,
			show: (row: string) => {
				shown.row = row;
				cell.rename(id(), 'trigger');
			},
			remove: () => cell.unregister(),
		};
	}
}

async function opened(rows: readonly string[], row: string): Promise<Rows> {
	const list = new Rows(rows);
	await TestBed.tick();
	list.handle.open(`x-${row}`);
	expect(list.handle.triggerId()).toBe(`x-${row}`);
	return list;
}

function holder(list: Rows, id: string): HTMLElement | undefined {
	return list.handle.triggers().get(toBrnTriggerId(id))?.element;
}

function anchor(list: Rows): string | null {
	const target = list.handle.target();
	return target === null ? null : brnPopoverAnchorTrigger(target.api.state());
}

const settled = () => new Promise<void>((resolve) => setTimeout(resolve));

describe.each([
	['without a rename by the owner', 'x'],
	['with one in the middle of the pass', 'y'],
])('a list that reuses its buttons, %s', (_name, owner) => {
	const middle = (list: Rows) => {
		if (owner !== 'x') list.ownerRenamed(owner);
	};

	it('lets go of the open row when the list loses a button and the other one shows another row', async () => {
		const list = await opened(['a', 'b'], 'a');
		list.buttons[1]?.remove();
		middle(list);
		list.buttons[0]?.show('b');
		await settled();
		expect(list.handle.isOpen()).toBe(true);
		expect(list.handle.triggerId()).toBeNull();
	});

	it('lets go of the open row when it scrolls out of the buttons', async () => {
		const list = await opened(['a', 'b', 'c'], 'a');
		list.buttons[0]?.show('b');
		middle(list);
		list.buttons[1]?.show('c');
		list.buttons[2]?.show('d');
		await settled();
		expect(list.handle.isOpen()).toBe(true);
		expect(list.handle.triggerId()).toBeNull();
	});

	it('stays with a button that alone changes its row', async () => {
		const list = await opened(['a', 'b'], 'a');
		list.buttons[0]?.show('c');
		middle(list);
		await settled();
		expect(list.handle.triggerId()).toBe(`${owner}-c`);
	});

	it('stays with a button when another one goes', async () => {
		const list = await opened(['a', 'b'], 'a');
		list.buttons[1]?.remove();
		middle(list);
		await settled();
		expect(list.handle.triggerId()).toBe(`${owner}-a`);
	});

	it('moves to the button that got the open row when two buttons swapped their rows before', async () => {
		const list = await opened(['a', 'b'], 'a');
		list.buttons[0]?.show('b');
		list.buttons[1]?.show('a');
		middle(list);
		await settled();
		expect(list.handle.triggerId()).toBe(`${owner}-a`);
		expect(holder(list, `${owner}-a`)).toBe(list.buttons[1]?.element);
	});

	it('moves to the button that gets the open row when two buttons swap their rows after', async () => {
		const list = await opened(['a', 'b'], 'a');
		middle(list);
		list.buttons[0]?.show('b');
		list.buttons[1]?.show('a');
		await settled();
		expect(list.handle.triggerId()).toBe(`${owner}-a`);
		expect(holder(list, `${owner}-a`)).toBe(list.buttons[1]?.element);
	});
});

describe.each([
	['without a rename by the owner', 'x'],
	['with a rename while no button holds the open row', 'y'],
])('the open row changes its button, %s', (_name, owner) => {
	const middle = (list: Rows) => {
		if (owner !== 'x') list.ownerRenamed(owner);
	};

	it.each([
		{ name: 'two buttons swap their rows', rows: ['a', 'b'], open: 'a', first: 'b', then: ['a'] },
		{ name: 'the list scrolls back', rows: ['b', 'c', 'd'], open: 'b', first: 'a', then: ['b', 'c'] },
	])('$name: the popup moves with the row', async ({ rows, open, first, then }) => {
		const list = await opened(rows, open);
		list.buttons[0]?.show(first);
		middle(list);
		then.forEach((row, index) => list.buttons[index + 1]?.show(row));
		await settled();
		expect(list.handle.triggerId()).toBe(`${owner}-${open}`);
		expect(holder(list, `${owner}-${open}`)).toBe(list.buttons[1]?.element);
	});

	it('the row left in an earlier pass and comes back: the popup sits at it again', async () => {
		const list = await opened(['a', 'b'], 'a');
		list.buttons[0]?.show('b');
		list.buttons[1]?.show('c');
		await settled();
		expect(list.handle.triggerId()).toBeNull();
		middle(list);
		list.buttons[0]?.show('a');
		list.buttons[1]?.show('b');
		await settled();
		const target = list.handle.target();
		if (target === null) throw new Error('the handle has no popover');
		expect(brnPopoverAnchorTrigger(target.api.state())).toBe(`${owner}-a`);
		expect(holder(list, `${owner}-a`)).toBe(list.buttons[0]?.element);
	});
});

it('keeps the changes of the pass over two renames by the owner', async () => {
	const list = await opened(['a', 'b'], 'a');
	list.buttons[1]?.remove();
	list.ownerRenamed('y');
	list.ownerRenamed('z');
	list.buttons[0]?.show('b');
	await settled();
	expect(list.handle.triggerId()).toBeNull();
});

it('tells a closing popover, which still sits at its trigger', async () => {
	const list = await opened(['a', 'b'], 'a');
	list.handle.close();
	const state = () => list.handle.target()?.api.state();
	expect(state()?.kind).toBe('closing');
	list.ownerRenamed('y');
	expect(state()).toMatchObject({ kind: 'closing', owner: { trigger: 'y-a' } });
});

describe('what ownerRenamed(newId) does with the answer of newId', () => {
	it('an id no trigger holds: the popover remembers it for the trigger that takes it', async () => {
		const list = await opened(['a', 'b'], 'a');
		list.buttons[0]?.remove();
		expect(anchor(list)).toBe('x-a');
		list.ownerRenamed('y');
		expect(anchor(list)).toBe('y-a');
		expect(holder(list, 'y-a')).toBeUndefined();
		list.buttons[1]?.show('a');
		await settled();
		expect(anchor(list)).toBe('y-a');
		expect(holder(list, 'y-a')).toBe(list.buttons[1]?.element);
	});

	it('the old id: the popover hears nothing', async () => {
		const list = await opened(['a', 'b'], 'a');
		const before = list.handle.target()?.api.state();
		list.handle.ownerRenamed((id) => id);
		await settled();
		expect(list.handle.target()?.api.state()).toBe(before);
		expect([...list.handle.triggers().keys()]).toEqual(['x-a', 'x-b']);
	});

	it.each([0, 1])(
		'one id for two old ones: the popup stays with its own trigger, opened from button %i',
		async (own) => {
			const list = await opened(['a', 'b'], own === 0 ? 'a' : 'b');
			list.call(
				(id) => (id === 'x-a' || id === 'x-b' ? 'one' : id),
				() => 'one',
			);
			await settled();
			expect(list.handle.triggerId()).toBe('one');
			expect(holder(list, 'one')).toBe(list.buttons[own]?.element);
		},
	);

	it('an error: it reaches the owner, and no id has changed', async () => {
		const list = await opened(['a', 'b'], 'a');
		const state = list.handle.target()?.api.state();
		list.name('y');
		expect(() =>
			list.handle.ownerRenamed(() => {
				throw new Error('no name for this id');
			}),
		).toThrow('no name for this id');
		await settled();
		expect([...list.handle.triggers().keys()]).toEqual(['x-a', 'x-b']);
		expect(list.handle.target()?.api.state()).toBe(state);
	});

	it('an error in a pass that already changed other triggers: the pass ends as without the call', async () => {
		const list = await opened(['a', 'b'], 'a');
		list.buttons[1]?.remove();
		list.name('y');
		expect(() =>
			list.handle.ownerRenamed((id) => {
				if (id === 'x-b') throw new Error('no name for this id');
				return id;
			}),
		).toThrow('no name for this id');
		await settled();
		expect(list.handle.triggerId()).toBe('x-a');
		expect([...list.handle.triggers().keys()]).toEqual(['x-a']);
	});

	it('an id that the open trigger does not take: the id of the trigger wins', async () => {
		const list = await opened(['a', 'b'], 'a');
		list.handle.ownerRenamed((id) => (id === 'x-a' ? toBrnTriggerId('other') : id));
		await settled();
		expect(list.handle.triggerId()).toBe('x-a');
	});

	it('the same in a pass with other changes: they still count', async () => {
		const list = await opened(['a', 'b'], 'a');
		list.buttons[1]?.remove();
		list.handle.ownerRenamed((id) => (id === 'x-a' ? toBrnTriggerId('other') : id));
		list.buttons[0]?.show('c');
		await settled();
		expect(list.handle.triggerId()).toBeNull();
	});
});

it('keeps the payload of a removed trigger over a rename by the owner', async () => {
	const list = await opened(['a', 'b'], 'a');
	expect(list.handle.payload()).toBe('row a');
	list.buttons[0]?.remove();
	await settled();
	expect(list.handle.payload()).toBe('row a');
	list.ownerRenamed('y');
	expect(list.handle.payload()).toBe('row a');
});

it('a trigger that lost its id does not get it back while the popover remembers it for the row that left', async () => {
	const list = await opened(['a', 'b'], 'b');
	list.buttons[0]?.show('b');
	list.buttons[1]?.show('b');
	list.buttons[1]?.show('c');
	list.buttons[1]?.show('b');
	await settled();
	expect(holder(list, 'x-b')).toBe(list.buttons[1]?.element);
	expect(list.handle.triggerId()).toBe('x-b');
	list.buttons[1]?.show('d');
	list.ownerRenamed('y');
	await settled();
	expect(list.handle.triggerId()).toBe('y-d');
	expect(holder(list, 'y-b')).toBeUndefined();
});

describe('two buttons that shared an id, after a rename by the owner', () => {
	const ids = (list: Rows) => [...list.handle.triggers()].map(([id, { element }]) => [id, element]);

	function sent(list: Rows) {
		const target = list.handle.target();
		if (target === null) throw new Error('the handle has no popover');
		const send = vi.spyOn(target, 'send');
		return () => send.mock.calls.map(([event]) => event);
	}

	/** Button 1 took the id of button 0. */
	async function shared(): Promise<Rows> {
		const list = await opened(['a', 'b', 'c'], 'c');
		list.buttons[1]?.show('a');
		await settled();
		expect(holder(list, 'x-a')).toBe(list.buttons[1]?.element);
		return list;
	}

	it('the one that lost it is found again when the owner gives it an id of its own', async () => {
		const list = await shared();
		const names = ['t', 'x-a', 'x-c'];
		const next = names[Symbol.iterator]();
		list.call(
			(id) => (id === 'x-a' ? 't' : id),
			() => next.next().value ?? '',
		);
		await settled();
		expect(ids(list)).toEqual([
			['x-a', list.buttons[1]?.element],
			['x-c', list.buttons[2]?.element],
			['t', list.buttons[0]?.element],
		]);
	});

	it('the one that lost it does not take the id of another button', async () => {
		const list = await shared();
		list.buttons[1]?.remove();
		await settled();
		list.call(
			(id) => (id === 'x-a' ? 'x-c' : id),
			() => 'x-c',
		);
		await settled();
		expect(ids(list)).toEqual([['x-c', list.buttons[2]?.element]]);
		expect(list.handle.triggerId()).toBe('x-c');
	});

	it('the one that lost it is found again when the other one is gone', async () => {
		const list = await shared();
		list.buttons[1]?.remove();
		await settled();
		list.ownerRenamed('y');
		expect(ids(list)).toEqual([
			['y-c', list.buttons[2]?.element],
			['y-a', list.buttons[0]?.element],
		]);
	});

	it('the popover hears of an id that is held again, also when that trigger keeps its id', async () => {
		const list = await shared();
		const events = sent(list);
		const names = ['x-a', 't', 'x-c'];
		const next = names[Symbol.iterator]();
		list.call(
			(id) => (id === 'x-a' ? 't' : id),
			() => next.next().value ?? '',
		);
		expect(events()).toEqual([
			{ type: 'trigger-mounted', trigger: 't' },
			{ type: 'trigger-mounted', trigger: 'x-a' },
		]);
	});

	it('it does not take the place of the open row that is gone, and the popover does not hear of it', async () => {
		const list = await opened(['a', 'b', 'c'], 'a');
		list.buttons[1]?.show('a');
		await settled();
		list.buttons[1]?.remove();
		await settled();
		expect(anchor(list)).toBe('x-a');
		const events = sent(list);
		list.ownerRenamed('y');
		expect(ids(list)).toEqual([['y-c', list.buttons[2]?.element]]);
		expect(events()).toEqual([
			{ type: 'trigger-renamed', from: 'x-a', to: 'y-a' },
			{ type: 'trigger-mounted', trigger: 'y-c' },
		]);
	});

	it('a popover that waits for the id goes to the trigger that holds it again, and stays there', async () => {
		const list = await opened(['a', 'b', 'c'], 'a');
		list.buttons[1]?.show('a');
		await settled();
		list.buttons[1]?.remove();
		await settled();
		list.host.wanted.set('x-a');
		await TestBed.tick();
		expect(list.handle.triggerId()).toBeNull();
		const names = ['x-a', 'x-c'];
		const next = names[Symbol.iterator]();
		list.call(
			(id) => (id === 'x-a' ? 't' : id),
			() => next.next().value ?? '',
		);
		await settled();
		expect(list.handle.triggerId()).toBe('x-a');
		expect(holder(list, 'x-a')).toBe(list.buttons[0]?.element);
	});

	it.each(['the owner', 'itself'])('a popup without a trigger stays, when %s gives it an id of its own', async (by) => {
		const list = await shared();
		list.handle.close();
		await settled();
		list.buttons[1]?.remove();
		list.handle.open(null);
		await settled();
		const first = () => [...list.handle.triggers().values()][0]?.element;
		expect(first()).toBe(list.buttons[2]?.element);
		if (by === 'itself') list.buttons[0]?.show('d');
		else list.ownerRenamed('y');
		await settled();
		expect(list.handle.triggers().size).toBe(2);
		expect(first()).toBe(list.buttons[2]?.element);
	});
});

it('closes with triggerRenamed close, also when the popover already waits for the new id', async () => {
	const list = await opened(['a', 'b'], 'a');
	list.host.mode.set('close');
	list.host.wanted.set('y-a');
	await TestBed.tick();
	list.ownerRenamed('y');
	await settled();
	expect(list.handle.isOpen()).toBe(false);
});
