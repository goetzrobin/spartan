import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnAlertDialogImports } from '@spartan-ng/brain/alert-dialog-next';
import { BrnDialogImports } from '@spartan-ng/brain/dialog-next';
import { BrnDrawerImports, createBrnDrawerHandle } from '../index';
import { need, settle } from './brn-drawer-testing.test';

@Component({
	imports: [BrnDrawerImports, BrnDialogImports, BrnAlertDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [open]="true" [modal]="false">
			<div brnDrawerViewport *brnDrawerPortal>
				<div brnDrawerPopup data-testid="parent-popup" style="position: fixed; top: 0; left: 0">
					<div brnDrawer [open]="true" [modal]="false">
						<div brnDrawerViewport *brnDrawerPortal>
							<div brnDrawerPopup data-testid="child-popup" style="position: fixed; top: 40px; left: 0">
								<div brnDialog [modal]="false">
									<button brnDialogTrigger data-testid="open-dialog">Open dialog</button>
									<div
										brnDialogPopup
										*brnDialogPortal
										data-testid="dialog-popup"
										style="position: fixed; top: 120px; left: 0"
									>
										Dialog
									</div>
								</div>
								<div brnAlertDialog>
									<button brnAlertDialogTrigger data-testid="open-alert-dialog">Open alert dialog</button>
									<div
										brnAlertDialogPopup
										*brnAlertDialogPortal
										data-testid="alert-dialog-popup"
										style="position: fixed; top: 160px; left: 0"
									>
										Alert dialog
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class NestedHost {}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [open]="true" [modal]="false">
			<div brnDrawerViewport *brnDrawerPortal>
				<div brnDrawerPopup data-testid="parent-popup" style="position: fixed; top: 0; left: 0">
					Parent
					@if (childShown()) {
						<div brnDrawer [open]="true" [modal]="false">
							<div brnDrawerViewport *brnDrawerPortal>
								<div brnDrawerPopup data-testid="child-popup" style="position: fixed; top: 40px; left: 0">Child</div>
							</div>
						</div>
					}
				</div>
			</div>
		</div>
	`,
})
class RemovedChildHost {
	public readonly childShown = signal(true);
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [open]="true" [modal]="false">
			<div brnDrawerViewport *brnDrawerPortal>
				<div brnDrawerPopup data-testid="parent-popup" style="position: fixed; top: 0; left: 0">
					<div brnDrawer [open]="true" [modal]="false">
						<div brnDrawerViewport *brnDrawerPortal>
							<div brnDrawerPopup style="position: fixed; top: 40px; left: 0">Open child</div>
						</div>
					</div>
					<div brnDrawer [handle]="handle" [modal]="false">
						<div brnDrawerViewport *brnDrawerPortal="let drawer; handle: handle">
							<div brnDrawerPopup style="position: fixed; top: 80px; left: 0">Closed child</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class HandleChildHost {
	public readonly handle = createBrnDrawerHandle();
}

async function nestedCountsWhileOpening(trigger: string, popup: string): Promise<string[]> {
	const fixture = TestBed.createComponent(NestedHost);
	await settle(fixture);
	const parentPopup = need('parent-popup');
	const childPopup = need('child-popup');
	const observed = [parentPopup.style.getPropertyValue('--nested-drawers')];
	const observer = new MutationObserver(() => {
		observed.push(parentPopup.style.getPropertyValue('--nested-drawers'));
	});
	observer.observe(parentPopup, { attributeFilter: ['style'], attributes: true });

	await settle(fixture);
	expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('1');
	expect(parentPopup).toHaveAttribute('data-nested-drawer-open', '');
	expect(childPopup.style.getPropertyValue('--nested-drawers')).toBe('0');
	expect(childPopup).not.toHaveAttribute('data-nested-drawer-open');

	need(trigger).click();
	await settle(fixture);

	expect(need(popup)).toBeVisible();
	expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('1');
	expect(childPopup.style.getPropertyValue('--nested-drawers')).toBe('0');
	expect(childPopup).not.toHaveAttribute('data-nested-drawer-open');
	observer.disconnect();
	return observed;
}

describe('BrnDrawer nested drawers, from Base UI DrawerPopup.test.tsx', () => {
	it('does not treat dialogs inside nested drawers as nested drawers [drw-65]', async () => {
		expect(await nestedCountsWhileOpening('open-dialog', 'dialog-popup')).not.toContain('2');
	});

	it('does not treat alert dialogs inside nested drawers as nested drawers [drw-66]', async () => {
		expect(await nestedCountsWhileOpening('open-alert-dialog', 'alert-dialog-popup')).not.toContain('2');
	});

	it('keeps the parent nested state when a closed handle-backed nested drawer mounts [drw-64]', async () => {
		const fixture = TestBed.createComponent(HandleChildHost);
		await settle(fixture);
		const parentPopup = need('parent-popup');
		expect(parentPopup).toHaveAttribute('data-nested-drawer-open');
		expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('1');
	});

	it('forgets a nested drawer that is destroyed while open', async () => {
		const fixture = TestBed.createComponent(RemovedChildHost);
		await settle(fixture);
		const parentPopup = need('parent-popup');
		expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('1');
		expect(parentPopup).toHaveAttribute('data-nested-drawer-open', '');
		expect(parentPopup.style.getPropertyValue('--drawer-height')).not.toBe('');

		fixture.componentInstance.childShown.set(false);
		await settle(fixture);

		expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('0');
		expect(parentPopup).not.toHaveAttribute('data-nested-drawer-open');
		expect(parentPopup.style.getPropertyValue('--drawer-height')).toBe('');
	});
});
