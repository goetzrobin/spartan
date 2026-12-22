import { ChangeDetectionStrategy, Component, Directive, inject, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnPopoverImports } from '../index';
import { BrnPopover } from './brn-popover';
import { brnChangeDetectionModes } from './brn-popover-test-modes';
import { toBrnTriggerId } from './model/brn-popover-model';

@Directive({ selector: '[brnTestOwner]', exportAs: 'brnTestOwner' })
class TestOwner {
	private readonly _popover = inject(BrnPopover);

	public open(trigger: string): void {
		this._popover.send({ type: 'owner-open', reason: 'list-navigation', trigger: toBrnTriggerId(trigger) });
	}
}

@Component({
	imports: [BrnPopoverImports, TestOwner],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="page-first">Page first</button>
		<div brnPopover brnTestOwner #owner="brnTestOwner">
			<button brnPopoverTrigger id="clear" data-testid="clear">Clear</button>
			<button brnPopoverTrigger id="toggle" data-testid="toggle" [attr.tabindex]="tabindex()">Toggle</button>
			<button data-testid="after">After</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup"><button data-testid="inside">Inside</button></div>
		</div>
		<button data-testid="open" (click)="owner.open('toggle')">Open at the toggle</button>
	`,
})
class OwnerHost {
	public readonly tabindex = signal<string | null>(null);
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

describe.each(brnChangeDetectionModes)('a popover its owner opens (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<OwnerHost>;

	beforeEach(async () => {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(OwnerHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openAtToggle(): Promise<void> {
		get('open').click();
		await settle(fixture);
		get('inside').focus();
	}

	it('goes back with Shift+Tab to the trigger that opened it, not to the first one', async () => {
		await openAtToggle();
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await settle(fixture);
		expect(document.activeElement).toBe(get('toggle'));
	});

	it('goes on with Tab to the element after the trigger that opened it', async () => {
		await openAtToggle();
		await userEvent.keyboard('{Tab}');
		await settle(fixture);
		expect(document.activeElement).toBe(get('after'));
	});

	it('goes on with Tab to the element after a trigger that is itself not tabbable', async () => {
		fixture.componentInstance.tabindex.set('-1');
		await settle(fixture);
		await openAtToggle();
		await userEvent.keyboard('{Tab}');
		await settle(fixture);
		expect(document.activeElement).toBe(get('after'));
	});
});
