import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports, createBrnPopoverHandle } from '../index';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import { clickMouse, find, fire, pressMouse, reasons, settle, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnPopoverTrigger [handle]="handle" id="trigger" data-testid="trigger">Open</button>
		@if (controlled()) {
			<div
				brnPopover
				[handle]="handle"
				[modal]="false"
				[open]="open()"
				keepMounted
				(openChangeDetails)="changed($event)"
			>
				<div brnPopoverPopup *brnPopoverPortal data-testid="popup">Content</div>
			</div>
		} @else {
			<div brnPopover [handle]="handle" [modal]="false" defaultOpen keepMounted (openChangeDetails)="changed($event)">
				<div brnPopoverPopup *brnPopoverPortal data-testid="popup">Content</div>
			</div>
		}
	`,
})
class SessionHost {
	public readonly handle = createBrnPopoverHandle();
	public readonly controlled = signal(false);
	public readonly open = signal(true);
	public readonly changes: BrnPopoverChangeDetails[] = [];

	protected changed(details: BrnPopoverChangeDetails): void {
		this.changes.push(details);
		this.open.set(details.open);
	}
}

const visible = () => find('popup')?.hasAttribute('data-open') === true;

describe.each(brnChangeDetectionModes)('BrnPopover dismissal across open sessions (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<SessionHost>;
	let host: SessionHost;

	async function render(controlled: boolean): Promise<void> {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(SessionHost);
		host = fixture.componentInstance;
		host.controlled.set(controlled);
		await until(fixture, visible);
	}

	afterEach(() => {
		fixture.destroy();
	});

	it.each([
		{ name: 'controlled updates', controlled: true, batched: false },
		{ name: 'separate handle actions', controlled: false, batched: false },
		{ name: 'batched handle actions', controlled: false, batched: true },
	])(
		'ignores a mouse press from before a close and reopen through $name [root-97]',
		async ({ controlled, batched }) => {
			await render(controlled);
			pressMouse(document.body);
			expect(host.changes).toEqual([]);

			if (controlled) host.open.set(false);
			else host.handle.close();
			if (!batched) await until(fixture, () => !visible());
			if (controlled) host.open.set(true);
			else host.handle.open('trigger');
			await until(fixture, visible);
			host.changes.splice(0);

			fire(document.body, 'mouseup');
			fire(document.body, 'click', { detail: 1 });
			await settle(fixture);
			expect(host.changes).toEqual([]);
			expect(visible()).toBe(true);

			clickMouse(document.body);
			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		},
	);

	it('keeps a mouse press across an open call while already open [root-98]', async () => {
		await render(false);
		pressMouse(document.body);

		host.handle.open('trigger');
		await settle(fixture);
		expect(visible()).toBe(true);
		host.changes.splice(0);

		fire(document.body, 'mouseup');
		fire(document.body, 'click', { detail: 1 });

		expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
	});
});
