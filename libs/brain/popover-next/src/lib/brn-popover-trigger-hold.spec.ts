import { TestBed } from '@angular/core/testing';
import { onTestFinished } from 'vitest';
import {
	anchor,
	closed,
	holder,
	onPage,
	opened,
	placedAt,
	popoverOf,
	press,
	type Rows,
	settled,
	stateOf,
} from './brn-popover-rows-testing.test';
import { toBrnTriggerId } from './model/brn-popover-model';

const t = toBrnTriggerId('t');

/** Button 0 is named by the owner, button 1 has the id `t` of its own, button 2 shows a row of a list. */
async function named(open: 'the first' | 'the second' | 'neither'): Promise<Rows> {
	const list = await opened(['a', 'b', 'c'], 'a');
	list.buttons[1]?.take('t');
	await settled();
	await closed(list);
	if (open !== 'neither') press(list, open === 'the first' ? toBrnTriggerId('x-a') : t);
	return list;
}

/** The owner gives button 0 the id of button 1. */
function share(list: Rows): void {
	list.buttons[0]?.name('t');
	list.handle.ownerRenamed((id) => (id === 'x-a' ? t : id));
}

describe('the owner gives a trigger the id of another one, which then leaves', () => {
	describe.each(['the same', 'a later'] as const)('in %s update', (update) => {
		it.each([
			{ open: 'neither', leaves: 'is removed', others: false, at: null },
			{ open: 'neither', leaves: 'is removed', others: true, at: null },
			{ open: 'neither', leaves: 'renames itself', others: false, at: null },
			{ open: 'neither', leaves: 'renames itself', others: true, at: null },
			{ open: 'the first', leaves: 'is removed', others: false, at: 't' },
			{ open: 'the first', leaves: 'is removed', others: true, at: 't' },
			{ open: 'the first', leaves: 'renames itself', others: false, at: 't' },
			{ open: 'the first', leaves: 'renames itself', others: true, at: 't' },
			{ open: 'the second', leaves: 'is removed', others: false, at: 't' },
			{ open: 'the second', leaves: 'is removed', others: true, at: 't' },
			{ open: 'the second', leaves: 'renames itself', others: false, at: 'u' },
			{ open: 'the second', leaves: 'renames itself', others: true, at: 't' },
		] as const)(
			'open from $open, the other one $leaves, more changes: $others: the popup is at $at',
			async ({ open, leaves, others, at }) => {
				const list = await named(open);
				share(list);
				if (update === 'a later') await settled();
				if (leaves === 'is removed') list.buttons[1]?.remove();
				else list.buttons[1]?.take('u');
				if (others) list.buttons[2]?.show('d');
				await settled();
				expect(holder(list, 't')).toBe(list.buttons[0]?.element);
				expect(holder(list, 'u')).toBe(leaves === 'is removed' ? undefined : list.buttons[1]?.element);
				expect(list.handle.triggerId()).toBe(at);
				expect(anchor(list)).toBe(at);
			},
		);
	});

	it.each(['neither', 'the first'] as const)('is found by the id at once, open from %s', async (open) => {
		const list = await named(open);
		share(list);
		expect(holder(list, 't')).toBe(list.buttons[0]?.element);
		list.handle.open('t');
		expect(list.handle.triggerId()).toBe('t');
	});

	it('is found by the id at once when the trigger of the open popup is removed', async () => {
		const list = await named('the second');
		share(list);
		expect(holder(list, 't')).toBe(list.buttons[1]?.element);
		list.buttons[1]?.remove();
		expect(holder(list, 't')).toBe(list.buttons[0]?.element);
	});
});

describe('the popup was open from the trigger that left, and closes: the focus goes to the one with the id', () => {
	it('when another element had it before the opening', async () => {
		const list = await named('neither');
		onPage(list);
		const outside = document.body.appendChild(document.createElement('button'));
		onTestFinished(() => outside.remove());
		outside.focus();
		press(list, t);
		await vi.waitFor(() => expect(document.activeElement).not.toBe(outside));
		share(list);
		list.buttons[1]?.remove();
		await settled();
		await vi.waitFor(() => expect(placedAt(list)).toBe(0));
		popoverOf(list).send({ type: 'escape-key' }, null);
		await vi.waitFor(() => expect(stateOf(list).kind).toBe('closed'));
		expect(document.activeElement).toBe(list.buttons[0]?.element);
	});

	it('when the trigger that left had it, and the one with the id is not the first of the list', async () => {
		const list = await opened(['a', 'b', 'c'], 'a');
		list.buttons[2]?.take('t');
		await settled();
		await closed(list);
		onPage(list);
		list.buttons[2]?.element.focus();
		press(list, t);
		await vi.waitFor(() => expect(document.activeElement).not.toBe(list.buttons[2]?.element));
		list.buttons[1]?.name('t');
		list.handle.ownerRenamed((id) => (id === 'x-b' ? t : id));
		list.buttons[2]?.remove();
		list.buttons[2]?.element.remove();
		await settled();
		popoverOf(list).send({ type: 'escape-key' }, null);
		await vi.waitFor(() => expect(stateOf(list).kind).toBe('closed'));
		expect(document.activeElement).toBe(list.buttons[1]?.element);
	});
});

describe('the trigger of the open popup is removed while another one waits for its id', () => {
	it('differs from main: a popover with triggerRemoved close closes', async () => {
		const list = await named('neither');
		list.host.removed.set('close');
		await TestBed.tick();
		popoverOf(list).hover.triggerEntered(t, 0, 'hover', false);
		await vi.waitFor(() => expect(list.handle.triggerId()).toBe('t'));
		share(list);
		list.buttons[1]?.remove();
		expect(list.handle.isOpen()).toBe(false);
		expect(holder(list, 't')).toBe(list.buttons[0]?.element);
	});

	it.each(['keep', 'close'] as const)('with triggerRemoved %s it hears of it once', async (removed) => {
		const list = await named('the second');
		list.host.removed.set(removed);
		await TestBed.tick();
		share(list);
		const send = vi.spyOn(popoverOf(list), 'send');
		list.buttons[1]?.remove();
		await settled();
		const heard = send.mock.calls.map(([event]) => event).filter(({ type }) => type.startsWith('trigger-'));
		expect(heard).toEqual([{ type: 'trigger-replaced', trigger: 't' }]);
	});

	it('the popover shows the payload of the one with the id', async () => {
		const list = await named('the second');
		share(list);
		list.buttons[1]?.remove();
		expect(list.handle.payload()).toBe('row a');
	});
});

describe('a second call of the owner in the same update, while a trigger waits', () => {
	const again = (list: Rows) => list.handle.ownerRenamed((id) => id);

	it('after the other one has renamed itself: the popup follows that one, and the first gets the id', async () => {
		const list = await named('the second');
		share(list);
		list.buttons[1]?.take('u');
		again(list);
		await settled();
		expect(list.handle.triggerId()).toBe('u');
		expect(holder(list, 't')).toBe(list.buttons[0]?.element);
	});

	it('after the popup has gone to a third one: it waits on, and holds the id when the other one leaves', async () => {
		const list = await named('the second');
		share(list);
		list.handle.open('x-c');
		again(list);
		expect(holder(list, 't')).toBe(list.buttons[1]?.element);
		list.buttons[1]?.remove();
		expect(holder(list, 't')).toBe(list.buttons[0]?.element);
		expect(list.handle.triggerId()).toBe('x-c');
	});
});

describe('the trigger of the popup takes its old id back by itself after the owner renamed it', () => {
	const renamedAndBack = (list: Rows) => {
		list.buttons[0]?.name('d');
		list.handle.ownerRenamed((id) => (id === 'x-a' ? toBrnTriggerId('d') : id));
		list.buttons[0]?.take('x-a');
	};

	it.each(['nothing else', 'another one renames itself', 'another one is removed'])(
		'the popup stays: %s',
		async (more) => {
			const list = await named('the first');
			renamedAndBack(list);
			if (more === 'another one renames itself') list.buttons[2]?.show('d');
			if (more === 'another one is removed') list.buttons[2]?.remove();
			await settled();
			expect(list.handle.triggerId()).toBe('x-a');
			expect(holder(list, 'x-a')).toBe(list.buttons[0]?.element);
		},
	);

	it('also while it is closing', async () => {
		const list = await named('the first');
		list.handle.close();
		renamedAndBack(list);
		await Promise.resolve();
		expect(stateOf(list).kind).toBe('closing');
		expect(anchor(list)).toBe('x-a');
	});
});

it.each(['before', 'after'])(
	'the popup stays at its trigger that takes an id of its own %s a new one takes the id of the owner',
	async (when) => {
		const list = await named('the first');
		list.buttons[0]?.name('d');
		list.handle.ownerRenamed((id) => (id === 'x-a' ? toBrnTriggerId('d') : id));
		if (when === 'before') list.buttons[0]?.take('own');
		const added = list.add('d');
		if (when === 'after') list.buttons[0]?.take('own');
		await settled();
		expect(list.handle.triggerId()).toBe('own');
		expect(holder(list, 'own')).toBe(list.buttons[0]?.element);
		expect(holder(list, 'd')).toBe(added);
	},
);

it('differs from main: the popup does not go to another trigger that takes the old id of the owner', async () => {
	const list = await named('the first');
	list.buttons[0]?.name('d');
	list.handle.ownerRenamed((id) => (id === 'x-a' ? toBrnTriggerId('d') : id));
	list.buttons[0]?.take('own');
	list.buttons[2]?.take('x-a');
	await settled();
	expect(list.handle.triggerId()).toBeNull();
	expect(holder(list, anchor(list) ?? '')).toBeUndefined();
	expect(list.handle.isOpen()).toBe(true);
});

it('the owner gives two triggers one id: when one of them leaves, the other one is found', async () => {
	const list = await named('neither');
	const both = () => {
		for (const button of [list.buttons[0], list.buttons[2]]) button?.name('d');
		list.handle.ownerRenamed((id) => (id === 'x-a' || id === 'x-c' ? toBrnTriggerId('d') : id));
	};
	both();
	const first = holder(list, 'd');
	list.handle.ownerRenamed((id) => id);
	expect(holder(list, 'd')).toBe(first);
	await settled();
	const [one, other] = first === list.buttons[0]?.element ? [0, 2] : [2, 0];
	list.buttons[one]?.remove();
	expect(holder(list, 'd')).toBe(list.buttons[other]?.element);
});

it('writes nothing to the list when a trigger that had lost its id is removed', async () => {
	const list = await named('neither');
	list.buttons[0]?.take('t');
	await settled();
	const before = list.handle.triggers();
	list.buttons[1]?.remove();
	expect(list.handle.triggers()).toBe(before);
});

it('writes nothing to the list at the end of an update in which nobody waits', async () => {
	const list = await named('neither');
	list.buttons[2]?.show('d');
	const after = list.handle.triggers();
	await settled();
	expect(list.handle.triggers()).toBe(after);
});
