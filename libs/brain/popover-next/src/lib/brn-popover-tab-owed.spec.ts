import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnPopoverImports } from '../index';
import { find, get, settle } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div brnPopover [open]="open()" [modal]="false" (openChange)="changed()">
			<button brnPopoverTrigger data-testid="trigger">Trigger</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
				<button data-testid="inside">Inside</button>
				<div brnPopover [modal]="false">
					<button brnPopoverTrigger data-testid="inner-trigger">Inner</button>
					<div brnPopoverPopup *brnPopoverPortal data-testid="inner"><button data-testid="deep">Deep</button></div>
				</div>
			</div>
		</div>
		<div tabindex="0" data-testid="wrapper" (focus)="passOn(field)"><input #field data-testid="field" /></div>
		<button data-testid="other">Other</button>
	`,
})
class PassingHost {
	public readonly open = signal(true);
	public closesInHandler = false;
	public passed = 0;

	protected changed(): void {
		if (this.closesInHandler) this.open.set(false);
	}

	protected passOn(field: HTMLInputElement): void {
		this.passed++;
		field.focus();
	}
}

const focused = () => document.activeElement?.getAttribute('data-testid');

describe.each(brnChangeDetectionModes)('the focus a popover owes after a Tab (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<PassingHost>;

	beforeEach(async () => {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(PassingHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function tabOut(): Promise<void> {
		get('inner-trigger').tabIndex = -1;
		get('inside').focus();
		await userEvent.keyboard('{Tab}');
		await settle(fixture);
	}

	async function close(): Promise<void> {
		fixture.componentInstance.open.set(false);
		await settle(fixture);
		await expect.poll(() => find('popup')).toBeNull();
	}

	it('leaves the user where they went after the neighbour of the trigger passed the focus on', async () => {
		await tabOut();
		expect(focused()).toBe('field');
		get('other').focus();
		await settle(fixture);
		await close();
		expect(focused()).toBe('other');
		expect(fixture.componentInstance.passed).toBe(1);
	});

	it('moves once when the app closes in its handler', async () => {
		fixture.componentInstance.closesInHandler = true;
		await tabOut();
		await expect.poll(() => find('popup')).toBeNull();
		expect(focused()).toBe('field');
		expect(fixture.componentInstance.passed).toBe(1);
	});

	it('takes the focus along from a popover inside, which closes too', async () => {
		await tabOut();
		await userEvent.click(get('inner-trigger'));
		await settle(fixture);
		get('deep').focus();
		await settle(fixture);
		await close();
		await expect.poll(() => find('inner')).toBeNull();
		expect(focused()).toBe('field');
		expect(fixture.componentInstance.passed).toBe(2);
	});
});
