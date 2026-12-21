import {
	ChangeDetectionStrategy,
	Component,
	Directive,
	inject,
	input,
	type OnChanges,
	signal,
	viewChild,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnPopoverImports, injectBrnPopover } from '../index';
import { BrnPopover } from './brn-popover';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import { find, fire, get, settle, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Directive({ selector: '[brnTestUnmountOnClose]' })
class UnmountOnClose implements OnChanges {
	public readonly open = input.required<boolean>({ alias: 'brnTestUnmountOnClose' });
	private readonly _popover = injectBrnPopover();

	ngOnChanges(): void {
		if (!this.open()) this._popover.unmount();
	}
}

@Directive({ selector: '[brnTestLeavesFocus]' })
class LeavesFocus {
	constructor() {
		inject(BrnPopover).behavior.use({ initialFocus: () => false });
	}
}

@Component({
	imports: [BrnPopoverImports, UnmountOnClose],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="parent-close" style="position: fixed; top: 200px; left: 200px" (click)="open.set(false)">
			Close
		</button>
		<div brnPopover #popover="brnPopover" [modal]="false" [open]="open()" (openChangeComplete)="completes.push($event)">
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
				<span [brnTestUnmountOnClose]="popover.isOpen()">Content</span>
			</div>
		</div>
	`,
})
class ControlledUnmountHost {
	public readonly open = signal(true);
	public readonly completes: boolean[] = [];
}

@Component({
	imports: [BrnPopoverImports, UnmountOnClose],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover #popover="brnPopover" [modal]="false" defaultOpen (openChangeComplete)="completes.push($event)">
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
				<span [brnTestUnmountOnClose]="popover.isOpen()">Content</span>
			</div>
		</div>
	`,
})
class OwnUnmountHost {
	public readonly popover = viewChild.required(BrnPopover);
	public readonly completes: boolean[] = [];
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnPopover
			[modal]="false"
			[open]="true"
			(openChangeDetails)="declined($event)"
			(openChangeComplete)="completes.push($event)"
		>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">Content</div>
		</div>
	`,
})
class DeclinedCloseHost {
	public readonly popover = viewChild.required(BrnPopover);
	public readonly completes: boolean[] = [];
	public readonly changes: BrnPopoverChangeDetails[] = [];

	protected declined(details: BrnPopoverChangeDetails): void {
		this.changes.push(details);
		if (details.open) return;
		details.preventUnmountOnClose();
		this.popover().api.unmount();
	}
}

@Component({
	imports: [BrnPopoverImports, LeavesFocus],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover brnTestLeavesFocus [modal]="false" (openChangeDetails)="held($event)">
			<button brnPopoverTrigger data-testid="trigger">Toggle</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">Content</div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class HeldCloseHost {
	public readonly changes: [boolean, string][] = [];

	protected held(details: BrnPopoverChangeDetails): void {
		this.changes.push([details.open, details.reason]);
		details.preventUnmountOnClose();
	}
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false" defaultOpen>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
				<div brnPopover>
					<button brnPopoverTrigger data-testid="nested-trigger">Nested</button>
				</div>
			</div>
		</div>
		<button data-testid="outside">Outside</button>
	`,
})
class NestedTriggerHost {}

describe.each(brnChangeDetectionModes)('BrnPopover end of an open popup (%s)', (_mode, providers) => {
	const fixtures: ComponentFixture<unknown>[] = [];

	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	afterEach(() => {
		for (const fixture of fixtures.splice(0)) fixture.destroy();
	});

	async function render<Host>(create: () => ComponentFixture<Host>): Promise<ComponentFixture<Host>> {
		const fixture = create();
		fixtures.push(fixture);
		await settle(fixture);
		return fixture;
	}

	it('closes as soon as focus leaves the popup on pointer down outside after a nested trigger was pressed [root-92]', async () => {
		const fixture = await render(() => TestBed.createComponent(NestedTriggerHost));
		await until(fixture, () => find('nested-trigger') !== null);
		get('nested-trigger').focus();
		fire(get('nested-trigger'), 'pointerdown', { pointerType: 'mouse' });
		await new Promise((resolve) => setTimeout(resolve, 0));

		fire(get('outside'), 'pointerdown', { pointerType: 'mouse' });
		get('outside').focus();

		await until(fixture, () => find('popup') === null);
	});

	it('completes closing once when a popup descendant calls unmount in the pass that applies a pending unmount [root-93]', async () => {
		const fixture = await render(() => TestBed.createComponent(OwnUnmountHost));
		await until(fixture, () => find('popup') !== null);
		const { api } = fixture.componentInstance.popover();

		api.close();
		api.unmount();

		await until(fixture, () => find('popup') === null);
		expect(fixture.componentInstance.completes.filter((open) => !open)).toHaveLength(1);
	});

	it('completes closing once when a popup descendant calls unmount on a controlled close [root-94]', async () => {
		const fixture = await render(() => TestBed.createComponent(ControlledUnmountHost));
		await until(fixture, () => find('popup') !== null);

		await userEvent.click(get('parent-close'));

		await until(fixture, () => find('popup') === null);
		expect(fixture.componentInstance.completes.filter((open) => !open)).toHaveLength(1);
	});

	it('drops unmount when a controlled close is declined [root-95]', async () => {
		const fixture = await render(() => TestBed.createComponent(DeclinedCloseHost));
		const host = fixture.componentInstance;
		await until(fixture, () => find('popup') !== null);

		host.popover().api.close();
		await settle(fixture);

		expect(host.changes.filter((change) => !change.open)).toHaveLength(1);
		expect(find('popup')).not.toBeNull();
		expect(host.completes).not.toContain(false);
	});

	it('does not close again on focus out after the popup closed [root-96]', async () => {
		const fixture = await render(() => TestBed.createComponent(HeldCloseHost));
		await userEvent.click(get('trigger'));
		await until(fixture, () => find('popup') !== null);
		expect(document.activeElement).toBe(get('trigger'));
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(get('trigger').hasAttribute('data-popup-open')).toBe(false);
		expect(find('popup')).not.toBeNull();

		await userEvent.keyboard('{Tab}');
		await settle(fixture);

		expect(document.activeElement).toBe(get('after'));
		expect(fixture.componentInstance.changes).toEqual([
			[true, 'trigger-press'],
			[false, 'escape-key'],
		]);
	});
});
