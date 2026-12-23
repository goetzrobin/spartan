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

/** Each test shows what happens today. A change that solves a limit turns its test around. */
describe('known limits of a rename: ids the popover keeps under the old name', () => {
	it('closed: the last trigger, which a later open by the api returns the focus to', async () => {
		const list = await opened(['a', 'b'], 'a');
		await closed(list);
		list.ownerRenamed('y');
		expect(stateOf(list)).toMatchObject({ kind: 'closed', lastTrigger: 'x-a' });
	});

	it('suspended: the last trigger', async () => {
		const list = await opened(['a', 'b'], 'a');
		list.host.suspended.set(true);
		await TestBed.tick();
		await vi.waitFor(() => expect(stateOf(list).kind).toBe('suspended'));
		list.ownerRenamed('y');
		expect(stateOf(list)).toMatchObject({ kind: 'suspended', lastTrigger: 'x-a' });
	});

	it('open by the api: the trigger the focus falls back to', async () => {
		const list = await opened(['a', 'b'], 'a');
		await closed(list);
		list.handle.open(null);
		expect(stateOf(list)).toMatchObject({ kind: 'open', owner: { trigger: null, fallback: 'x-a' } });
		list.ownerRenamed('y');
		expect(stateOf(list)).toMatchObject({ kind: 'open', owner: { trigger: null, fallback: 'x-a' } });
	});

	it('a hover that still waits to open', async () => {
		const list = await opened(['a', 'b'], 'a');
		await closed(list);
		popoverOf(list).hover.triggerEntered(toBrnTriggerId('x-b'), 10_000, 'hover', false);
		expect(stateOf(list)).toMatchObject({ kind: 'closed', pendingOpen: { trigger: 'x-b' } });
		list.ownerRenamed('y');
		expect(stateOf(list)).toMatchObject({ kind: 'closed', pendingOpen: { trigger: 'x-b' } });
	});

	it('open: a hover that waits on another trigger', async () => {
		const list = await opened(['a', 'b'], 'a');
		popoverOf(list).hover.triggerEntered(toBrnTriggerId('x-b'), 10_000, 'hover', false);
		expect(stateOf(list)).toMatchObject({ kind: 'open', mode: { pendingOpen: { trigger: 'x-b' } } });
		list.ownerRenamed('y');
		expect(stateOf(list)).toMatchObject({ kind: 'open', mode: { pendingOpen: { trigger: 'x-b' } } });
	});

	it('controlled: a request to open that the app has not answered', async () => {
		const list = await opened(['a', 'b'], 'a');
		await closed(list);
		list.host.open.set(false);
		await TestBed.tick();
		list.handle.open('x-b');
		expect(stateOf(list)).toMatchObject({ kind: 'closed', openRequested: { trigger: 'x-b' } });
		list.ownerRenamed('y');
		expect(stateOf(list)).toMatchObject({ kind: 'closed', openRequested: { trigger: 'x-b' } });
	});

	it('closing: a trigger that renames itself', async () => {
		const list = await opened(['a', 'b'], 'a');
		list.handle.close();
		list.buttons[0]?.show('c');
		await Promise.resolve();
		expect(stateOf(list)).toMatchObject({ kind: 'closing', owner: { trigger: 'x-a' } });
	});

	it('open without a trigger: the trigger at the place of the row that left renames itself', async () => {
		const list = await opened(['a', 'b'], 'a');
		list.buttons[0]?.remove();
		await settled();
		list.buttons[1]?.show('a');
		await settled();
		expect(anchor(list)).toBe('x-a');
		expect(holder(list, 'x-a')).toBe(list.buttons[1]?.element);
		list.buttons[1]?.show('c');
		await settled();
		expect(anchor(list)).toBe('x-a');
		expect(holder(list, 'x-a')).toBeUndefined();
	});
});

describe('known limits of two triggers with one id', () => {
	it('a popup opened by a press on the first sits at the second', async () => {
		const list = await opened(['a', 'b', 'c'], 'c');
		await closed(list);
		list.buttons[1]?.show('a');
		await settled();
		const pressed = list.buttons[0]?.id();
		if (pressed === undefined || pressed === null) throw new Error('the first button has no id');
		press(list, pressed);
		expect(list.handle.isOpen()).toBe(true);
		expect(holder(list, anchor(list) ?? '')).toBe(list.buttons[1]?.element);
	});

	async function named(open: boolean): Promise<Rows> {
		const list = await opened(['a', 'b'], 'a');
		list.buttons[1]?.take('t');
		await settled();
		if (!open) await closed(list);
		return list;
	}

	/** Button 0 gets the id of button 1 from the owner, and button 1 keeps it. */
	const share = (list: Rows) => {
		list.buttons[0]?.name('t');
		list.handle.ownerRenamed((id) => (id === 'x-a' ? toBrnTriggerId('t') : id));
	};

	it('the trigger that kept its id is not found when that of the open popup took it and left', async () => {
		const list = await named(true);
		share(list);
		list.buttons[0]?.remove();
		await settled();
		expect(holder(list, 't')).toBeUndefined();
	});

	it('nor when that popup is closing', async () => {
		const list = await named(true);
		list.handle.close();
		share(list);
		list.buttons[0]?.remove();
		expect(stateOf(list).kind).toBe('closing');
		await settled();
		expect(holder(list, 't')).toBeUndefined();
	});

	it('known limit, worse than main: it is not found before the end of the pass in which the trigger of the open popup renames itself', async () => {
		const list = await named(false);
		press(list, toBrnTriggerId('t'));
		share(list);
		list.buttons[1]?.take('u');
		expect(() => list.handle.open('t')).toThrow('no trigger uses the id "t"');
		await settled();
		expect(holder(list, 't')).toBe(list.buttons[0]?.element);
	});

	it('known limit, worse than main: it waits on after the popup has closed, and a press on it opens the popup at the other one, whose removal closes it', async () => {
		const list = await named(false);
		list.host.removed.set('close');
		await TestBed.tick();
		press(list, toBrnTriggerId('t'));
		share(list);
		await closed(list);
		const pressed = list.buttons[0]?.id();
		if (pressed === undefined || pressed === null) throw new Error('the first button has no id');
		press(list, pressed);
		expect(holder(list, anchor(list) ?? '')).toBe(list.buttons[1]?.element);
		list.buttons[1]?.remove();
		expect(list.handle.isOpen()).toBe(false);
	});

	it('known limit, worse than main: a hover on it that waits to open is dropped when the other one is removed', async () => {
		const list = await named(false);
		press(list, toBrnTriggerId('t'));
		share(list);
		await closed(list);
		popoverOf(list).hover.triggerEntered(toBrnTriggerId('t'), 10_000, 'hover', false);
		expect(stateOf(list)).toMatchObject({ kind: 'closed', pendingOpen: { trigger: 't' } });
		list.buttons[1]?.remove();
		expect(stateOf(list)).toMatchObject({ kind: 'closed', pendingOpen: null });
	});

	it('known limit, worse than main: a request to open from it that the app has not answered is dropped when the other one is removed', async () => {
		const list = await named(false);
		press(list, toBrnTriggerId('t'));
		share(list);
		await closed(list);
		list.host.open.set(false);
		await TestBed.tick();
		list.handle.open('t');
		expect(stateOf(list)).toMatchObject({ kind: 'closed', openRequested: { trigger: 't' } });
		list.buttons[1]?.remove();
		expect(stateOf(list)).toMatchObject({ kind: 'closed', openRequested: null });
	});

	it('known limit, worse than main: the popup goes to a trigger that takes the new id between two calls that rename its own there and back', async () => {
		const list = await named(true);
		const rename = (from: string, to: string) => {
			list.buttons[0]?.name(to);
			list.handle.ownerRenamed((id) => (id === from ? toBrnTriggerId(to) : id));
		};
		rename('x-a', 'd');
		list.buttons[1]?.take('d');
		rename('d', 'x-a');
		await settled();
		expect(holder(list, anchor(list) ?? '')).toBe(list.buttons[1]?.element);
	});

	it('known limit, worse than main: a closing popup does not follow a trigger that takes back the id it had before an earlier update', async () => {
		const list = await named(true);
		list.handle.close();
		list.buttons[0]?.name('d');
		list.handle.ownerRenamed((id) => (id === 'x-a' ? toBrnTriggerId('d') : id));
		await Promise.resolve();
		await Promise.resolve();
		list.buttons[0]?.take('x-a');
		await Promise.resolve();
		expect(stateOf(list).kind).toBe('closing');
		expect(anchor(list)).toBe('d');
	});

	it('known limit, worse than main: with triggerRemoved close, the popup closes when a trigger that took the new id from its own is removed', async () => {
		const list = await named(true);
		list.host.removed.set('close');
		await TestBed.tick();
		list.buttons[0]?.name('d');
		list.handle.ownerRenamed((id) => (id === 'x-a' ? toBrnTriggerId('d') : id));
		list.buttons[1]?.take('d');
		list.buttons[1]?.remove();
		expect(list.handle.isOpen()).toBe(false);
		expect(list.buttons[0]?.id()).toBe('d');
	});

	it('the popup sits at the trigger that gets the id after the other one was removed, without being its own', async () => {
		const list = await named(false);
		press(list, toBrnTriggerId('t'));
		list.buttons[1]?.remove();
		share(list);
		await settled();
		expect(holder(list, anchor(list) ?? '')).toBe(list.buttons[0]?.element);
		expect(list.handle.triggerId()).toBeNull();
	});

	it('known limit, different from main, where the popup lets go: a trigger that takes the new id by itself in the pass gets the popup, when the trigger of the popup leaves it', async () => {
		const list = await opened(['a', 'b'], 'a');
		list.buttons[0]?.name('t');
		list.handle.ownerRenamed((id) => (id === 'x-a' ? toBrnTriggerId('t') : id));
		list.buttons[0]?.take('u');
		list.buttons[1]?.take('t');
		await settled();
		expect(list.handle.triggerId()).toBe('t');
		expect(holder(list, 't')).toBe(list.buttons[1]?.element);
	});

	it('the popup jumps when its trigger renames itself before the call, and the owner gives the old id to another one', async () => {
		const list = await opened(['a', 'b'], 'a');
		list.buttons[1]?.take('t');
		await settled();
		list.handle.open('t');
		list.buttons[1]?.take('u');
		share(list);
		await settled();
		expect(list.handle.triggerId()).toBe('t');
		expect(holder(list, 't')).toBe(list.buttons[0]?.element);
	});

	it('the popup does not follow a row that is back under its new id before the call, nor any later call', async () => {
		const list = await opened(['a', 'b'], 'a');
		list.buttons[0]?.remove();
		await settled();
		list.buttons[1]?.take('y-a');
		list.ownerRenamed('y');
		await settled();
		expect(holder(list, 'y-a')).toBe(list.buttons[1]?.element);
		expect(anchor(list)).toBe('x-a');
		list.ownerRenamed('z');
		await settled();
		expect(anchor(list)).toBe('x-a');
	});
});

describe('known limits of the call itself', () => {
	it('an error of a trigger: the popover keeps all old ids, and the next call makes up for it', async () => {
		const list = await opened(['a', 'b'], 'a');
		const answers = ['y-a'];
		const next = answers[Symbol.iterator]();
		expect(() =>
			list.call(
				(id) => id.replace('x-', 'y-'),
				() => {
					const answer = next.next();
					if (answer.done === true) throw new Error('no name for this row');
					return answer.value;
				},
			),
		).toThrow('no name for this row');
		expect([...list.handle.triggers().keys()]).toEqual(['x-a', 'x-b']);
		expect(list.handle.triggerId()).toBe('x-a');
		list.call(
			(id) => id.replace('x-', 'y-'),
			(row) => `y-${row}`,
		);
		expect([...list.handle.triggers().keys()]).toEqual(['y-a', 'y-b']);
		expect(list.handle.triggerId()).toBe('y-a');
	});

	it('a second call from the `openChangeDetails` handler of the close it causes: the closing popup keeps the first new id', async () => {
		const list = await opened(['a', 'b'], 'a');
		list.host.mode.set('close');
		await TestBed.tick();
		list.host.onChange.set(() => list.ownerRenamed('z'));
		list.ownerRenamed('y');
		expect([...list.handle.triggers().keys()]).toEqual(['z-a', 'z-b']);
		expect(anchor(list)).toBe('y-a');
	});

	it('a multi-line inline trigger: the popup forgets the line it was opened from', async () => {
		const list = await opened(['a', 'b'], 'a', 'span');
		const [first] = list.buttons;
		if (first === undefined) throw new Error('no trigger');
		const box = document.body.appendChild(document.createElement('div'));
		box.style.cssText = 'width: 60px; font: 16px monospace;';
		first.element.textContent = 'aaaa bbbb cccc';
		box.append(first.element);
		const { inline } = popoverOf(list).parts;
		inline.enable();
		const lines = first.element.getClientRects();
		expect(lines.length).toBeGreaterThan(1);
		const line = lines[lines.length - 1];
		if (line === undefined) throw new Error('no line');
		inline.pointerOnTrigger(toBrnTriggerId('x-a'), first.element, line.x + 1, line.y + 1, 'closed');
		const top = (id: string) =>
			inline.reference()?.(first.element, toBrnTriggerId(id), 'bottom').getBoundingClientRect().top;
		const plain = top('another-trigger');
		expect(top('x-a')).not.toBe(plain);
		list.ownerRenamed('y');
		expect(top('y-a')).toBe(plain);
		box.remove();
	});

	it('known limit, worse than main: `triggerRenamed` close: the popup closes, although the app already asked for another trigger', async () => {
		const list = await opened(['a', 'b'], 'a');
		list.host.mode.set('close');
		list.host.wanted.set('y-b');
		await TestBed.tick();
		list.ownerRenamed('y');
		await settled();
		expect(list.handle.isOpen()).toBe(false);
	});

	it('a row that comes back under a new name plays its enter animation again', async () => {
		const style = document.head.appendChild(document.createElement('style'));
		style.textContent =
			'@keyframes brn-limit-enter { from { opacity: 0.5; } to { opacity: 1; } } ' +
			'[data-brn-limit] { animation: brn-limit-enter 10s !important; }';
		onTestFinished(() => style.remove());
		const run = async (rename: boolean): Promise<number> => {
			const list = await opened(['a', 'b'], 'a');
			for (const { element } of list.buttons) onTestFinished(() => element.remove());
			document.body.append(...list.buttons.map(({ element }) => element));
			const positioner = await vi.waitFor(() => {
				const found = [...document.querySelectorAll('[data-brn-popover-positioner]')].at(-1);
				if (found === undefined) throw new Error('no popup');
				return found;
			});
			const [popup] = positioner.children;
			if (popup === undefined) throw new Error('no popup');
			popup.setAttribute('data-brn-limit', '');
			await new Promise((resolve) => setTimeout(resolve, 400));
			list.buttons[0]?.show('c');
			list.buttons[1]?.show('d');
			await vi.waitFor(() => expect(positioner.hasAttribute('data-anchor-hidden')).toBe(true));
			if (rename) list.ownerRenamed('y');
			list.buttons[1]?.show('a');
			await vi.waitFor(() => expect(positioner.hasAttribute('data-anchor-hidden')).toBe(false));
			const enter = popup.getAnimations().find((animation) => animation instanceof CSSAnimation);
			return Number(enter?.currentTime);
		};
		expect(await run(false)).toBeGreaterThan(400);
		expect(await run(true)).toBeLessThan(400);
	});
});

describe('known limits of a list that reuses its triggers, as before the rename by the owner', () => {
	it('a popup without a trigger jumps when the first trigger renames itself', async () => {
		const list = await opened(['a', 'b'], 'a');
		await closed(list);
		onPage(list);
		list.handle.open(null);
		await vi.waitFor(() => expect(placedAt(list)).toBe(0));
		list.buttons[0]?.show('c');
		await vi.waitFor(() => expect(placedAt(list)).toBe(1));
		expect(stateOf(list)).toMatchObject({ kind: 'open', owner: { trigger: null } });
	});
});
