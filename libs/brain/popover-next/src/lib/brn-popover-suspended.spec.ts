import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type BrnPopoverChangeDetails, BrnPopoverImports, createBrnPopoverHandle } from '../index';
import { clickMouse, find, get, reasons, settle, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnPopover
			[suspended]="suspended()"
			[defaultOpen]="defaultOpen"
			[handle]="handle"
			(openChangeDetails)="changed($event)"
		>
			<button brnPopoverTrigger id="suspended-trigger" data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup"><input data-testid="inside" /></div>
		</div>
	`,
})
class SuspendedHost {
	public static createdOpen = false;
	public readonly defaultOpen = SuspendedHost.createdOpen;
	public readonly suspended = signal(SuspendedHost.createdOpen);
	public readonly handle = createBrnPopoverHandle();
	public readonly changes: BrnPopoverChangeDetails[] = [];
	public readonly cancels = signal(false);

	public changed(details: BrnPopoverChangeDetails): void {
		this.changes.push(details);
		if (this.cancels()) details.cancel();
	}
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnPopover
			[suspended]="suspended()"
			[open]="open()"
			(openChange)="changed($event)"
			(openChangeComplete)="completed.push($event)"
		>
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup"><input data-testid="inside" /></div>
		</div>
		<output data-testid="open">{{ open() }}</output>
	`,
})
class ControlledHost {
	public static createdOpen = false;
	public readonly suspended = signal(ControlledHost.createdOpen);
	public readonly open = signal(ControlledHost.createdOpen);
	public readonly follows = signal(true);
	public readonly changes: boolean[] = [];
	public readonly completed: boolean[] = [];

	public changed(open: boolean): void {
		this.changes.push(open);
		if (this.follows()) this.open.set(open);
	}
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnPopover
			[suspended]="suspended()"
			[handle]="handle"
			(openChangeDetails)="detailed($event)"
			(openChange)="heard.push('change ' + $event)"
		>
			<button brnPopoverTrigger id="reopening-trigger" data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">Content</div>
		</div>
	`,
})
class ReopeningHost {
	public readonly suspended = signal(false);
	public readonly reopens = signal(false);
	public readonly handle = createBrnPopoverHandle();
	public readonly heard: string[] = [];

	public detailed(details: BrnPopoverChangeDetails): void {
		this.heard.push(`details ${details.open}`);
		if (this.reopens() && !details.open) this.handle.open('reopening-trigger');
	}
}

describe.each(brnChangeDetectionModes)('BrnPopover suspended (%s)', (_mode, providers) => {
	beforeEach(() => {
		SuspendedHost.createdOpen = false;
		ControlledHost.createdOpen = false;
		TestBed.configureTestingModule({ providers });
	});

	async function create<Host>(host: new () => Host): Promise<ComponentFixture<Host>> {
		const fixture = TestBed.createComponent(host);
		await settle(fixture);
		return fixture;
	}

	it('closes when it becomes suspended, for the reason disabled, and gives focus back to its trigger', async () => {
		const fixture = await create(SuspendedHost);
		clickMouse(get('trigger'));
		await until(fixture, () => document.activeElement === find('inside'));
		fixture.componentInstance.suspended.set(true);
		await until(fixture, () => find('popup') === null);
		expect(reasons(fixture.componentInstance.changes)).toEqual([
			{ open: true, reason: 'trigger-press' },
			{ open: false, reason: 'disabled' },
		]);
		expect(document.activeElement).toBe(get('trigger'));
	});

	it('closes also when the close is canceled', async () => {
		const fixture = await create(SuspendedHost);
		clickMouse(get('trigger'));
		await until(fixture, () => find('popup') !== null);
		fixture.componentInstance.cancels.set(true);
		fixture.componentInstance.suspended.set(true);
		await until(fixture, () => find('popup') === null);
		expect(find('popup')).toBeNull();
	});

	it('opens for no press and no handle while suspended, without an open change, and opens again after', async () => {
		const fixture = await create(SuspendedHost);
		const host = fixture.componentInstance;
		host.suspended.set(true);
		await settle(fixture);
		clickMouse(get('trigger'));
		host.handle.open('suspended-trigger');
		await settle(fixture);
		expect(find('popup')).toBeNull();
		expect(host.changes).toEqual([]);
		host.suspended.set(false);
		await settle(fixture);
		expect(find('popup')).toBeNull();
		clickMouse(get('trigger'));
		await until(fixture, () => find('popup') !== null);
		expect(reasons(host.changes)).toEqual([{ open: true, reason: 'trigger-press' }]);
	});

	it('does not open by defaultOpen when it is created suspended, nor when it is resumed', async () => {
		SuspendedHost.createdOpen = true;
		const fixture = await create(SuspendedHost);
		expect(find('popup')).toBeNull();
		fixture.componentInstance.suspended.set(false);
		await settle(fixture);
		expect(find('popup')).toBeNull();
		expect(fixture.componentInstance.changes).toEqual([]);
	});

	it('opens under an open input that is true once the suspension it was created with ends', async () => {
		ControlledHost.createdOpen = true;
		const fixture = await create(ControlledHost);
		const host = fixture.componentInstance;
		expect(find('popup')).toBeNull();
		host.suspended.set(false);
		await until(fixture, () => find('popup') !== null);
		await settle(fixture);
		expect(host.changes).toEqual([]);
		expect(host.completed).toEqual([true]);
	});

	it('closes a controlled popover and tells its parent once, after the render that suspended it', async () => {
		const fixture = await create(ControlledHost);
		const host = fixture.componentInstance;
		host.open.set(true);
		await until(fixture, () => find('popup') !== null);
		host.suspended.set(true);
		fixture.detectChanges();
		expect(host.changes).toEqual([]);
		await until(fixture, () => find('popup') === null);
		expect(host.changes).toEqual([false]);
		expect(get('open').textContent).toBe('false');
	});

	it('opens again when it is resumed under an open input that stayed true, and does not loop', async () => {
		const fixture = await create(ControlledHost);
		const host = fixture.componentInstance;
		host.follows.set(false);
		host.open.set(true);
		await until(fixture, () => find('popup') !== null);
		await settle(fixture);
		host.suspended.set(true);
		await until(fixture, () => find('popup') === null);
		host.suspended.set(false);
		await until(fixture, () => find('popup') !== null);
		await settle(fixture);
		expect(host.changes).toEqual([false]);
		expect(host.completed).toEqual([true, false, true]);
	});

	it('stays closed when it is resumed after its parent took the close', async () => {
		const fixture = await create(ControlledHost);
		const host = fixture.componentInstance;
		host.open.set(true);
		await until(fixture, () => find('popup') !== null);
		host.suspended.set(true);
		await until(fixture, () => find('popup') === null);
		host.suspended.set(false);
		await settle(fixture);
		expect(find('popup')).toBeNull();
		expect(host.changes).toEqual([false]);
	});

	it('takes the suspension before an open that arrives in the same render', async () => {
		const fixture = await create(ControlledHost);
		const host = fixture.componentInstance;
		host.suspended.set(true);
		host.open.set(true);
		await settle(fixture);
		expect(find('popup')).toBeNull();
		expect(host.changes).toEqual([]);
	});

	it('takes an open that arrives in the render that resumes it', async () => {
		const fixture = await create(ControlledHost);
		const host = fixture.componentInstance;
		host.suspended.set(true);
		await settle(fixture);
		host.suspended.set(false);
		host.open.set(true);
		await until(fixture, () => find('popup') !== null);
		expect(host.changes).toEqual([]);
	});

	it('reports no change of its own when its parent closes it in the render that suspends it', async () => {
		const fixture = await create(ControlledHost);
		const host = fixture.componentInstance;
		host.open.set(true);
		await until(fixture, () => find('popup') !== null);
		host.suspended.set(true);
		host.open.set(false);
		await until(fixture, () => find('popup') === null);
		expect(host.changes).toEqual([]);
	});

	it('refuses an open input that turns true in the render after the one that suspended it', async () => {
		const fixture = await create(ControlledHost);
		const host = fixture.componentInstance;
		host.suspended.set(true);
		fixture.detectChanges();
		host.open.set(true);
		fixture.detectChanges();
		expect(find('popup')).toBeNull();
		await settle(fixture);
		expect(find('popup')).toBeNull();
		expect(host.changes).toEqual([]);
	});

	it('refuses an open by its handle right after the render that suspended it', async () => {
		const fixture = await create(SuspendedHost);
		const host = fixture.componentInstance;
		host.suspended.set(true);
		fixture.detectChanges();
		host.handle.open('suspended-trigger');
		await settle(fixture);
		expect(find('popup')).toBeNull();
		expect(host.changes).toEqual([]);
	});

	it('reports nothing when it is destroyed before its close was reported', async () => {
		const fixture = await create(ControlledHost);
		const host = fixture.componentInstance;
		host.open.set(true);
		await until(fixture, () => find('popup') !== null);
		host.suspended.set(true);
		fixture.detectChanges();
		fixture.destroy();
		await new Promise((resolve) => setTimeout(resolve));
		expect(host.changes).toEqual([]);
	});

	it('reports its close before an open that comes in the same task, so the parent hears the open last', async () => {
		const fixture = await create(SuspendedHost);
		const host = fixture.componentInstance;
		clickMouse(get('trigger'));
		await until(fixture, () => find('popup') !== null);
		host.changes.length = 0;
		host.suspended.set(true);
		fixture.detectChanges();
		host.suspended.set(false);
		fixture.detectChanges();
		expect(host.changes).toEqual([]);
		host.handle.open('suspended-trigger');
		expect(reasons(host.changes)).toEqual([
			{ open: false, reason: 'disabled' },
			{ open: true, reason: 'imperative-action' },
		]);
		await settle(fixture);
		expect(host.changes).toHaveLength(2);
		expect(find('popup')).not.toBeNull();
	});

	it('opens once when it is resumed in the task that created it suspended and open', async () => {
		ControlledHost.createdOpen = true;
		const fixture = TestBed.createComponent(ControlledHost);
		fixture.detectChanges();
		fixture.componentInstance.suspended.set(false);
		fixture.detectChanges();
		await until(fixture, () => find('popup') !== null);
		await settle(fixture);
		expect(fixture.componentInstance.changes).toEqual([]);
		expect(fixture.componentInstance.completed).toEqual([true]);
	});

	it('finishes the report of its close before an open that a listener of that report asks for', async () => {
		const fixture = await create(ReopeningHost);
		const host = fixture.componentInstance;
		clickMouse(get('trigger'));
		await until(fixture, () => find('popup') !== null);
		host.heard.length = 0;
		host.reopens.set(true);
		host.suspended.set(true);
		fixture.detectChanges();
		host.suspended.set(false);
		fixture.detectChanges();
		await settle(fixture);
		expect(host.heard).toEqual(['details false', 'change false', 'details true', 'change true']);
		expect(find('popup')).not.toBeNull();
	});

	it('withdraws the report of its close when its open input opens it again in the same task', async () => {
		const fixture = await create(ControlledHost);
		const host = fixture.componentInstance;
		host.open.set(true);
		await until(fixture, () => find('popup') !== null);
		host.suspended.set(true);
		fixture.detectChanges();
		host.suspended.set(false);
		host.open.set(false);
		fixture.detectChanges();
		host.open.set(true);
		fixture.detectChanges();
		await settle(fixture);
		expect(host.changes).toEqual([]);
		expect(find('popup')).not.toBeNull();
	});

	it('is not left suspended by a suspension that ended before it was taken', async () => {
		const fixture = await create(ControlledHost);
		const host = fixture.componentInstance;
		host.suspended.set(true);
		fixture.detectChanges();
		host.suspended.set(false);
		fixture.detectChanges();
		await settle(fixture);
		host.open.set(true);
		await until(fixture, () => find('popup') !== null);
		expect(host.changes).toEqual([]);
	});
});
