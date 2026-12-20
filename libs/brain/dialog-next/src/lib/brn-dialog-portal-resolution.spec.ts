import { ChangeDetectionStrategy, Component, input, inputBinding } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnDialogImports } from '../index';
import { brnDialogChangeDetectionModes, find, get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog [open]="true">
			<div brnDialogPopup *brnDialogPortal="let ctx; container: null" data-testid="popup">Popup</div>
		</div>
	`,
})
class EmptyContainerHost {}

@Component({
	selector: 'brn-dialog-nested-level',
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #box data-testid="nested-container">
			<div brnDialog [open]="true">
				<div brnDialogPopup *brnDialogPortal="let ctx; container: box" data-testid="nested-popup">
					@if (remaining() > 1) {
						<brn-dialog-nested-level [remaining]="remaining() - 1" />
					} @else {
						<div data-testid="leaf"></div>
					}
				</div>
			</div>
		</div>
	`,
})
class NestedLevel {
	public readonly remaining = input.required<number>();
}

async function settleUntil(fixture: ComponentFixture<unknown>, done: () => boolean): Promise<void> {
	for (let pass = 0; pass < 40 && !done(); pass++) await settle(fixture);
	expect(done()).toBe(true);
}

describe.each(brnDialogChangeDetectionModes)('BrnDialog portal container resolution (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it('renders the popup in the default container when a template reference stays empty [dlg-283]', async () => {
		const fixture = TestBed.createComponent(EmptyContainerHost);
		await settleUntil(fixture, () => find('popup') !== null);

		expect(get('popup').parentElement).toBe(document.body);
		fixture.destroy();
	});

	it('mounts deeply nested popups inside the template references of their ancestors [dlg-285]', async () => {
		const fixture = TestBed.createComponent(NestedLevel, { bindings: [inputBinding('remaining', () => 18)] });
		await settleUntil(fixture, () => find('leaf') !== null);

		const popups = Array.from(document.querySelectorAll('[data-testid="nested-popup"]'));
		const containers = Array.from(document.querySelectorAll('[data-testid="nested-container"]'));
		expect(popups).toHaveLength(18);
		expect(popups.map((popup) => popup.parentElement)).toEqual(containers);
		fixture.destroy();
	}, 20_000);
});
