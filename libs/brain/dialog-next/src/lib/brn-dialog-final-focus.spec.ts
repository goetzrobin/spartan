import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports } from '../index';
import { find, get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input data-testid="initial-outside" #initial />
		<div brnDialog [initialFocus]="initial" [finalFocus]="withFinal() ? final : true">
			<button brnDialogTrigger data-testid="trigger">Open</button>
			<div brnDialogContent *brnDialogPortal data-testid="popup" style="position: fixed; top: 100px; left: 100px">
				<button brnDialogClose data-testid="close">Close</button>
			</div>
		</div>
		<input data-testid="final-outside" #final />
	`,
})
class Host {
	public readonly withFinal = signal(true);
}

describe('BrnDialog finalFocus when initialFocus points outside the popup', () => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openAndClose(): Promise<void> {
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(get('initial-outside').closest('[inert]')).not.toBeNull();
		expect(document.activeElement).not.toBe(get('initial-outside'));
		await userEvent.click(get('close'));
		await settle(fixture);
		expect(find('popup')).toBeNull();
	}

	it('gives focus to finalFocus [dlg-92]', async () => {
		await openAndClose();
		expect(document.activeElement).toBe(get('final-outside'));
	});

	it('gives focus to the trigger when finalFocus is not set [dlg-93]', async () => {
		fixture.componentInstance.withFinal.set(false);
		await settle(fixture);
		await openAndClose();
		expect(document.activeElement).toBe(get('trigger'));
	});
});
