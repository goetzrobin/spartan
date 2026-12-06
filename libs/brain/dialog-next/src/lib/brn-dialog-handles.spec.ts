import { ChangeDetectionStrategy, Component, type OnInit, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports, createBrnDialogHandle } from '../index';
import { find, get, settle } from './brn-dialog-testing';

const shared = createBrnDialogHandle<string>();

@Component({
	selector: 'brn-test-opener',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: '',
})
class Opener implements OnInit {
	ngOnInit(): void {
		shared.open('two');
	}
}

@Component({
	imports: [BrnDialogImports, Opener],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnDialogTrigger id="one" [handle]="handle" [payload]="payloadOne()">One</button>
		@if (wrapTwo()) {
			<span><button brnDialogTrigger id="two" [handle]="handle" payload="second">Two</button></span>
		} @else {
			<button brnDialogTrigger id="two" [handle]="handle" payload="second">Two</button>
		}
		<button brnDialogTrigger id="three" [handle]="handle" payload="third">Three</button>
		@if (late()) {
			<button brnDialogTrigger id="late" [handle]="handle">Late</button>
		}
		@if (show()) {
			<div
				brnDialog
				[handle]="handle"
				[modal]="false"
				[open]="controlled() ? open() : undefined"
				(openChange)="open.set($event)"
				(openChangeDetails)="triggers.push($event.trigger)"
			>
				@if (openOnInit()) {
					<brn-test-opener />
				}
				<div
					brnDialogContent
					*brnDialogPortal="let dialog; handle: handle"
					data-testid="content"
					style="position: fixed; top: 150px; left: 150px"
				>
					<p data-testid="payload">{{ dialog.payload }}</p>
					<button brnDialogClose data-testid="close">Close</button>
				</div>
			</div>
		}
		@if (showSecond()) {
			<div brnDialog [handle]="handle" [modal]="false">
				<div
					brnDialogContent
					*brnDialogPortal
					data-testid="second-content"
					style="position: fixed; top: 250px; left: 250px"
				>
					<button brnDialogClose>Close</button>
				</div>
			</div>
		}
	`,
})
class Host {
	public readonly handle = shared;
	public readonly show = signal(true);
	public readonly showSecond = signal(false);
	public readonly late = signal(false);
	public readonly wrapTwo = signal(false);
	public readonly openOnInit = signal(false);
	public readonly controlled = signal(false);
	public readonly open = signal(false);
	public readonly payloadOne = signal('first');
	public readonly triggers: (string | null)[] = [];
}

describe('BrnDialog with detached triggers on a handle', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;
	const byId = (id: string) => document.getElementById(id) as HTMLElement;
	const expanded = (id: string) => byId(id).getAttribute('aria-expanded');

	async function create(setup: (host: Host) => void = () => undefined): Promise<void> {
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		setup(host);
		await settle(fixture);
	}

	afterEach(() => {
		fixture.destroy();
	});

	async function press(id: string): Promise<void> {
		await userEvent.click(byId(id));
		await settle(fixture);
	}

	function watch(id: string): () => number {
		let changes = 0;
		const observer = new MutationObserver((records) => (changes += records.length));
		observer.observe(byId(id), { attributes: true });
		return () => {
			changes += observer.takeRecords().length;
			observer.disconnect();
			return changes;
		};
	}

	it('does not touch an inactive trigger while another opens and closes the dialog [dlg-60]', async () => {
		await create();
		const changes = watch('three');
		for (let round = 0; round < 2; round++) {
			await press('one');
			expect(expanded('one')).toBe('true');
			await userEvent.keyboard('{Escape}');
			await settle(fixture);
		}
		expect(changes()).toBe(0);
	});

	it('does not touch an inactive trigger while the dialog moves between two others [dlg-61]', async () => {
		await create();
		const changes = watch('three');
		host.handle.open('one');
		await settle(fixture);
		host.handle.open('two');
		await settle(fixture);
		expect([expanded('one'), expanded('two')]).toEqual(['false', 'true']);
		host.handle.close();
		await settle(fixture);
		expect(changes()).toBe(0);
	});

	it('leaves the open trigger marked when another trigger is created while the dialog is open [dlg-2]', async () => {
		await create();
		await press('one');
		host.late.set(true);
		await settle(fixture);
		expect(expanded('one')).toBe('true');
		expect(byId('one').getAttribute('aria-controls')).toBe(get('content').id);
		expect(expanded('late')).toBe('false');
		expect(byId('late').hasAttribute('aria-controls')).toBe(false);
	});

	it('marks the trigger a child opened by id in its ngOnInit, while the dialog is being created [dlg-72]', async () => {
		await create((created) => created.openOnInit.set(true));
		expect(find('content')).not.toBeNull();
		expect(expanded('two')).toBe('true');
		expect(get('payload').textContent).toBe('second');
	});

	it('shows the new payload when the payload of the active trigger changes [dlg-76, dlg-81]', async () => {
		await create();
		await press('one');
		expect(get('payload').textContent).toBe('first');
		host.payloadOne.set('changed');
		await settle(fixture);
		expect(get('payload').textContent).toBe('changed');
	});

	it('closes on Escape while focus is on a trigger that did not open it [dlg-82, ngdlg-86]', async () => {
		await create();
		await press('one');
		byId('two').focus();
		await settle(fixture);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('content')).toBeNull();
	});

	it('starts closed when it is created again after it was destroyed while open, and every trigger opens it [dlg-77, dlg-79]', async () => {
		await create();
		await press('one');
		host.show.set(false);
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(expanded('one')).toBe('false');

		host.show.set(true);
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(host.handle.isOpen()).toBe(false);
		await press('two');
		expect(expanded('two')).toBe('true');
		expect(get('payload').textContent).toBe('second');
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		await press('one');
		expect(expanded('one')).toBe('true');
	});

	it('starts closed when a dialog held open by [open] is created again without it [dlg-80]', async () => {
		await create((created) => {
			created.controlled.set(true);
			created.open.set(true);
		});
		expect(find('content')).not.toBeNull();
		host.show.set(false);
		await settle(fixture);
		host.controlled.set(false);
		host.show.set(true);
		await settle(fixture);
		expect(find('content')).toBeNull();
		await press('one');
		expect(find('content')).not.toBeNull();
	});

	it('opens by id with that trigger marked and its payload, after the dialog was created again [dlg-83]', async () => {
		await create();
		host.show.set(false);
		await settle(fixture);
		host.show.set(true);
		await settle(fixture);
		host.handle.open('three');
		await settle(fixture);
		expect(expanded('three')).toBe('true');
		expect(byId('three').getAttribute('aria-controls')).toBe(get('content').id);
		expect(get('payload').textContent).toBe('third');
	});

	it('drives the newer of two dialogs on one handle, and the older one again once the newer is gone [dlg-74, dlg-75]', async () => {
		await create((created) => created.showSecond.set(true));
		await press('one');
		expect(find('second-content')).not.toBeNull();
		expect(find('content')).toBeNull();
		host.handle.close();
		await settle(fixture);

		host.showSecond.set(false);
		await settle(fixture);
		await press('one');
		expect(find('content')).not.toBeNull();
		host.handle.close();
		await settle(fixture);

		host.showSecond.set(true);
		await settle(fixture);
		host.show.set(false);
		await settle(fixture);
		await press('two');
		expect(find('second-content')).not.toBeNull();
	});

	it('throws when opened with an id that no trigger uses [dlg-157]', async () => {
		await create();
		expect(() => {
			host.handle.open('missing');
		}).toThrowError('BrnPopover: no trigger uses the id "missing".');
		expect(find('content')).toBeNull();
	});

	it('keeps a trigger working after it moved into another wrapper and back [dlg-160]', async () => {
		await create();
		for (const wrapped of [true, false]) {
			host.wrapTwo.set(wrapped);
			await settle(fixture);
			await press('two');
			expect(expanded('two')).toBe('true');
			expect(get('payload').textContent).toBe('second');
			await userEvent.keyboard('{Escape}');
			await settle(fixture);
			expect(find('content')).toBeNull();
		}
	});
});

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog defaultOpen defaultTriggerId="nobody" (openChangeDetails)="triggers.push($event.trigger)">
			<button brnDialogTrigger id="somebody">Open</button>
			<div brnDialogContent *brnDialogPortal data-testid="content">
				<button brnDialogClose data-testid="close">Close</button>
			</div>
		</div>
	`,
})
class UnknownTriggerHost {
	public readonly triggers: (string | null)[] = [];
}

describe('BrnDialog opened by default for a trigger id nobody uses', () => {
	it('reports the id it was given when it closes [dlg-6]', async () => {
		const fixture = TestBed.createComponent(UnknownTriggerHost);
		await settle(fixture);
		expect(find('content')).not.toBeNull();
		get('close').click();
		await settle(fixture);
		expect(fixture.componentInstance.triggers).toEqual(['nobody']);
		fixture.destroy();
	});
});
