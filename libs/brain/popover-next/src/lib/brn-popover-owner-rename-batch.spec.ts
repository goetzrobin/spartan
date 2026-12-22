import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { createBrnPopoverHandle } from './brn-popover-handle';
import { BrnPopoverTriggerCell } from './brn-popover-trigger-cell';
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
	public readonly buttons: readonly { show(row: string): void; remove(): void }[];

	constructor(rows: readonly string[]) {
		this.buttons = rows.map((first) => this._button(first));
	}

	public ownerRenamed(owner: string): void {
		this._names.owner = owner;
		this.handle.ownerRenamed();
	}

	private _button(first: string) {
		const shown = { row: first };
		const id = () => toBrnTriggerId(`${this._names.owner}-${shown.row}`);
		const cell = new BrnPopoverTriggerCell({
			element: document.createElement('button'),
			disabled: () => false,
			payload: () => undefined,
			closeDelay: () => 0,
			press: () => 'toggles',
			ownerRenamed: () => cell.rename(id(), 'owner'),
		});
		cell.register(this.handle, id());
		return {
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
});
