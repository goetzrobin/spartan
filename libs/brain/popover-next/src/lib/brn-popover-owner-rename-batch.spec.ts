import { ChangeDetectionStrategy, Component } from '@angular/core';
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
		<div brnPopover [handle]="handle">
			<div brnPopoverPopup *brnPopoverPortal>Popup</div>
		</div>
	`,
})
class HandleHost {
	public readonly handle = createBrnPopoverHandle();
}

/** Buttons that a list reuses for its rows, under an owner that puts its own name before the row. */
class Rows {
	private readonly _names = { owner: 'x' };
	public readonly handle = TestBed.createComponent(HandleHost).componentInstance.handle;
	public readonly buttons: readonly { readonly element: HTMLElement; show(row: string): void; remove(): void }[];

	constructor(rows: readonly string[]) {
		this.buttons = rows.map((first) => this._button(first));
	}

	public ownerRenamed(owner: string): void {
		const before = this._names.owner;
		this._names.owner = owner;
		this.handle.ownerRenamed((id) => toBrnTriggerId(id.replace(new RegExp(`^${before}-`), `${owner}-`)));
	}

	private _button(first: string) {
		const shown = { row: first };
		const element = document.createElement('button');
		const id = () => toBrnTriggerId(`${this._names.owner}-${shown.row}`);
		const cell = new BrnPopoverTriggerCell({
			element,
			disabled: () => false,
			payload: () => undefined,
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
