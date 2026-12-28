import { TestBed } from '@angular/core/testing';
import { anchor, frames, holder, onPage, opened, placedAt, type Rows, settled } from './brn-popover-rows-testing.test';
import { brnPopoverAnchorTrigger } from './model/brn-popover-derived';
import { toBrnTriggerId } from './model/brn-popover-model';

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

it('a trigger that lost its id gets it back without the popup, which follows the one that opened it', async () => {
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
	expect(holder(list, 'y-b')).toBe(list.buttons[0]?.element);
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
		const names = ['x-a', 't', 'x-c'];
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
		const names = ['t', 'x-a', 'x-c'];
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

	it('it gets the id of the open row that is gone, and the popup does not move to it', async () => {
		const list = await opened(['a', 'b', 'c'], 'a');
		list.buttons[1]?.show('a');
		await settled();
		list.buttons[1]?.remove();
		await settled();
		expect(anchor(list)).toBe('x-a');
		const events = sent(list);
		list.ownerRenamed('y');
		await settled();
		expect(ids(list)).toEqual([
			['y-c', list.buttons[2]?.element],
			['y-a', list.buttons[0]?.element],
		]);
		expect(events()).toEqual([
			{ type: 'trigger-mounted', trigger: 'y-c' },
			{ type: 'trigger-mounted', trigger: 'y-a' },
		]);
		expect(anchor(list)).toBe('x-a');
		expect(list.handle.payload()).toBe('row a');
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
		onPage(list);
		list.handle.open(null);
		await vi.waitFor(() => expect(placedAt(list)).toBe(2));
		const first = () => [...list.handle.triggers().values()][0]?.element;
		expect(first()).toBe(list.buttons[2]?.element);
		if (by === 'itself') list.buttons[0]?.show('d');
		else list.ownerRenamed('y');
		await settled();
		expect(list.handle.triggers().size).toBe(2);
		expect(first()).toBe(list.buttons[2]?.element);
		await frames();
		expect(placedAt(list)).toBe(2);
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

it('a trigger that lost its id long before the pass is found again after the row it lost it to has left', async () => {
	const list = await opened(['a', 'b', 'c'], 'a');
	list.buttons[1]?.show('a');
	await settled();
	list.buttons[1]?.remove();
	await settled();
	expect(holder(list, 'x-a')).toBeUndefined();
	list.ownerRenamed('y');
	await settled();
	expect(holder(list, 'y-a')).toBe(list.buttons[0]?.element);
	expect(list.handle.triggerId()).toBeNull();
	list.handle.open('y-a');
	expect(list.handle.triggerId()).toBe('y-a');
});

describe('the owner gives a trigger an id that another one gives up in the same pass', () => {
	/** Button 0 is named by the owner, `x-a`. Button 1 has an id of its own, `t`. */
	async function named(open: 'first' | 'second' | 'none'): Promise<Rows> {
		const list = await opened(['a', 'b'], 'a');
		list.handle.close();
		await vi.waitFor(() => expect(list.handle.target()?.api.state().kind).toBe('closed'));
		list.buttons[1]?.take('t');
		await settled();
		if (open !== 'none') list.handle.open(open === 'first' ? 'x-a' : 't');
		return list;
	}

	const ownerTakesT = (list: Rows) => {
		list.buttons[0]?.name('t');
		list.handle.ownerRenamed((id) => (id === 'x-a' ? toBrnTriggerId('t') : id));
	};

	it.each(['none', 'first', 'second'] as const)('the other one takes a new id, open from %s', async (open) => {
		const list = await named(open);
		ownerTakesT(list);
		list.buttons[1]?.take('u');
		await settled();
		expect(holder(list, 't')).toBe(list.buttons[0]?.element);
		expect(holder(list, 'u')).toBe(list.buttons[1]?.element);
		expect(list.handle.triggerId()).toBe({ none: null, first: 't', second: 'u' }[open]);
	});

	it.each(['none', 'first'] as const)('the other one is removed, open from %s', async (open) => {
		const list = await named(open);
		ownerTakesT(list);
		list.buttons[1]?.remove();
		await settled();
		expect(holder(list, 't')).toBe(list.buttons[0]?.element);
		expect(list.handle.triggerId()).toBe(open === 'first' ? 't' : null);
	});

	it('the other one is removed, open from it: the popup sits at the trigger that takes its id', async () => {
		const list = await named('second');
		ownerTakesT(list);
		list.buttons[1]?.remove();
		await settled();
		expect(holder(list, 't')).toBe(list.buttons[0]?.element);
		expect(anchor(list)).toBe('t');
		expect(list.handle.triggerId()).toBeNull();
	});

	it('the trigger of the popup is removed: the popup does not move to the one that had the id all along', async () => {
		const list = await named('first');
		ownerTakesT(list);
		list.buttons[0]?.remove();
		await settled();
		expect(holder(list, anchor(list) ?? '')).toBeUndefined();
		expect(list.handle.triggerId()).toBeNull();
	});

	it('the trigger of the popup takes an id of its own while a third one leaves: the same', async () => {
		const list = await opened(['a', 'b', 'c'], 'a');
		list.buttons[1]?.take('t');
		await settled();
		ownerTakesT(list);
		list.buttons[0]?.take('u');
		list.buttons[2]?.remove();
		await settled();
		expect(holder(list, anchor(list) ?? '')).toBeUndefined();
		expect(anchor(list)).toBe('t');
		expect(holder(list, 'u')).toBe(list.buttons[0]?.element);
	});

	it('the trigger of the popup had left before: the same, and the other one is still found', async () => {
		const list = await named('first');
		list.buttons[0]?.remove();
		await settled();
		ownerTakesT(list);
		await settled();
		expect(anchor(list)).toBe('x-a');
		expect(list.handle.payload()).toBe('row a');
		expect(holder(list, 't')).toBe(list.buttons[1]?.element);
	});

	it('the popup does not move in a second call either', async () => {
		const list = await named('first');
		ownerTakesT(list);
		list.buttons[0]?.remove();
		await settled();
		list.handle.ownerRenamed((id) => id);
		await settled();
		expect(holder(list, anchor(list) ?? '')).toBeUndefined();
	});

	it('two calls in one pass', async () => {
		const list = await named('first');
		list.buttons[0]?.name('s');
		list.handle.ownerRenamed((id) => (id === 'x-a' ? toBrnTriggerId('s') : id));
		list.buttons[0]?.name('t');
		list.handle.ownerRenamed((id) => (id === 's' ? toBrnTriggerId('t') : id));
		list.buttons[1]?.take('u');
		await settled();
		expect([...list.handle.triggers().keys()]).toEqual(['t', 'u']);
		expect(list.handle.triggerId()).toBe('t');
	});

	it('the first trigger stays the first, also of an open popup without a trigger', async () => {
		const list = await named('none');
		onPage(list);
		list.handle.open(null);
		await vi.waitFor(() => expect(placedAt(list)).toBe(0));
		ownerTakesT(list);
		list.buttons[1]?.take('u');
		await settled();
		expect([...list.handle.triggers().keys()]).toEqual(['t', 'u']);
		await frames();
		expect(placedAt(list)).toBe(0);
	});

	it('the popover hears of it once the other changes of the pass are told', async () => {
		const list = await named('second');
		const target = list.handle.target();
		if (target === null) throw new Error('the handle has no popover');
		const send = vi.spyOn(target, 'send');
		ownerTakesT(list);
		list.buttons[1]?.take('u');
		await settled();
		const heard = send.mock.calls.map(([event]) => event).filter(({ type }) => type.startsWith('trigger-'));
		expect(heard).toEqual([
			{ type: 'trigger-mounted', trigger: 'u' },
			{ type: 'trigger-renamed', from: 't', to: 'u' },
			{ type: 'trigger-mounted', trigger: 't' },
		]);
	});
});
