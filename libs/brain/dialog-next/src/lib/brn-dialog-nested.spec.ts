import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports } from '../index';
import { find, get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog>
			<button brnDialogTrigger data-testid="open-parent">Open</button>
			<div brnDialogContent *brnDialogPortal data-testid="parent" style="position: fixed; top: 20px; left: 20px">
				@if (showChild()) {
					<div brnDialog [keepMounted]="keepChild()">
						<button brnDialogTrigger data-testid="open-child">Open child</button>
						<div brnDialogContent *brnDialogPortal data-testid="child" style="position: fixed; top: 80px; left: 80px">
							<div brnDialog>
								<button brnDialogTrigger data-testid="open-grandchild">Open grandchild</button>
								<div
									brnDialogContent
									*brnDialogPortal
									data-testid="grandchild"
									style="position: fixed; top: 140px; left: 140px"
								>
									<button brnDialogClose data-testid="close-grandchild">Close</button>
								</div>
							</div>
							<button brnDialogClose data-testid="close-child">Close</button>
						</div>
					</div>
				}
				<button brnDialogClose data-testid="close-parent">Close</button>
			</div>
		</div>
	`,
})
class Host {
	public readonly showChild = signal(true);
	public readonly keepChild = signal(false);
}

describe('BrnDialog nested in a dialog', () => {
	let fixture: ComponentFixture<Host>;
	const count = (id: string) => get(id).style.getPropertyValue('--nested-dialogs');

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function press(id: string): Promise<void> {
		await userEvent.click(get(id));
		await settle(fixture);
	}

	it('counts the open dialogs nested in it in --nested-dialogs [dlg-96]', async () => {
		await press('open-parent');
		expect(count('parent')).toBe('0');

		await press('open-child');
		expect(count('parent')).toBe('1');
		expect(count('child')).toBe('0');

		await press('open-grandchild');
		expect(count('parent')).toBe('2');
		expect(count('child')).toBe('1');
		expect(count('grandchild')).toBe('0');

		await press('close-grandchild');
		expect(count('parent')).toBe('1');
		await press('close-child');
		expect(count('parent')).toBe('0');
	});

	it('marks a nested dialog with data-nested and its parent with data-nested-dialog-open [dlg-100]', async () => {
		await press('open-parent');
		expect(get('parent').hasAttribute('data-nested')).toBe(false);
		expect(get('parent').hasAttribute('data-nested-dialog-open')).toBe(false);

		await press('open-child');
		expect(get('parent').hasAttribute('data-nested-dialog-open')).toBe(true);
		expect(get('child').hasAttribute('data-nested')).toBe(true);
		expect(get('child').hasAttribute('data-nested-dialog-open')).toBe(false);

		await press('close-child');
		expect(get('parent').hasAttribute('data-nested-dialog-open')).toBe(false);
	});

	it('lowers the count when an open nested dialog is removed [dlg-97]', async () => {
		await press('open-parent');
		await press('open-child');
		expect(count('parent')).toBe('1');

		fixture.componentInstance.showChild.set(false);
		await settle(fixture);
		expect(find('child')).toBeNull();
		expect(count('parent')).toBe('0');
		expect(get('parent').hasAttribute('data-nested-dialog-open')).toBe(false);
	});

	it('keeps the count when a closed nested dialog is removed [dlg-98]', async () => {
		fixture.componentInstance.keepChild.set(true);
		await press('open-parent');
		await press('open-child');
		await press('close-child');
		expect(count('parent')).toBe('0');

		fixture.componentInstance.showChild.set(false);
		await settle(fixture);
		expect(count('parent')).toBe('0');
	});
});
