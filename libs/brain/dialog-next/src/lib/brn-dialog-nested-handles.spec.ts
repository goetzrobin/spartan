import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports, createBrnDialogHandle } from '../index';
import { find, get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog defaultOpen>
			<div brnDialogContent *brnDialogPortal data-testid="parent" style="position: fixed; top: 20px; left: 20px">
				<button brnDialogTrigger [handle]="child" data-testid="open-child">Open child</button>
				<div brnDialog [handle]="child">
					<div brnDialogContent *brnDialogPortal data-testid="child" style="position: fixed; top: 80px; left: 80px">
						<button brnDialogClose data-testid="close-child">Close child</button>
					</div>
				</div>
			</div>
		</div>
	`,
})
class ChildHandleHost {
	public readonly child = createBrnDialogHandle();
}

describe('BrnDialog nested through a handle', () => {
	it('updates the parent each time a nested dialog on a handle opens and closes [dlg-65]', async () => {
		const fixture = TestBed.createComponent(ChildHandleHost);
		await settle(fixture);
		const parent = get('parent');

		for (let round = 0; round < 2; round++) {
			await userEvent.click(get('open-child'));
			await settle(fixture);
			expect(get('child')).not.toBeNull();
			expect(parent.hasAttribute('data-nested-dialog-open')).toBe(true);
			expect(parent.style.getPropertyValue('--nested-dialogs')).toBe('1');

			await userEvent.click(get('close-child'));
			await settle(fixture);
			expect(find('child')).toBeNull();
			expect(parent.hasAttribute('data-nested-dialog-open')).toBe(false);
			expect(parent.style.getPropertyValue('--nested-dialogs')).toBe('0');
		}
		fixture.destroy();
	});
});
