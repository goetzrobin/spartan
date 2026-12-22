import { ChangeDetectionStrategy, Component, Directive, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '../index';
import { type BrnMenuHandle, createBrnMenuHandle } from './brn-menu-handle';
import { settle } from './brn-menu-testing.test';

@Directive({ selector: '[brnTestOpenOnCreate]' })
class OpenOnCreate {
	constructor() {
		inject(RequestsBeforeMountHost).handle.open('trigger');
	}
}

@Component({
	imports: [BrnMenuImports, OpenOnCreate],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnMenuTrigger [handle]="handle" id="trigger">Trigger</button>
		<div brnMenu [handle]="handle" (openChange)="changes.push($event)">
			<span brnTestOpenOnCreate></span>
			<div brnMenuPopup *brnMenuPortal>
				<div brnMenuItem>Item</div>
			</div>
		</div>
	`,
})
class RequestsBeforeMountHost {
	public readonly handle: BrnMenuHandle = createBrnMenuHandle();
	public readonly changes: boolean[] = [];
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnMenuTrigger [handle]="handle" id="trigger-a">A</button>
		<button brnMenuTrigger [handle]="handle" id="trigger-b">B</button>
		<div brnMenu [handle]="handle" (openChange)="changes.push($event)">
			<div brnMenuPopup *brnMenuPortal>
				<div brnMenuItem>Item</div>
			</div>
		</div>
	`,
})
class TwoTriggerHost {
	public readonly handle: BrnMenuHandle = createBrnMenuHandle();
	public readonly changes: boolean[] = [];
}

const menuShown = () => document.querySelector('[role="menu"]') !== null;

describe('BrnMenu root open change requests through a handle', () => {
	it('ignores a request made before the root has mounted [menu-115]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const fixture = TestBed.createComponent(RequestsBeforeMountHost);
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual([]);
		expect(menuShown()).toBe(false);
		expect(warn).toHaveBeenCalledWith(expect.stringContaining('handle.open() was called while no root'));
		warn.mockRestore();
		fixture.destroy();
	});

	it('reports two identical requests made in one tick once, unlike Base UI [menu-114]', async () => {
		const fixture = TestBed.createComponent(TwoTriggerHost);
		await settle(fixture);
		fixture.componentInstance.handle.open('trigger-b');
		fixture.componentInstance.handle.open('trigger-b');
		await settle(fixture);
		expect(menuShown()).toBe(true);
		expect(fixture.componentInstance.changes).toEqual([true]);
		fixture.destroy();
	});
});
