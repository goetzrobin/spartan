import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnCompositeImports } from '@spartan-ng/brain/composite-next';
import { userEvent } from 'vitest/browser';
import { BrnAlertDialogImports } from '../index';

@Component({
	imports: [BrnAlertDialogImports, BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCompositeRoot role="toolbar" orientation="horizontal" (highlightedIndexChange)="highlighted.push($event)">
			<button brnCompositeItem>First</button>
			<div brnAlertDialog [open]="true">
				<div brnAlertDialogPopup *brnAlertDialogPortal="let context; container: holder">
					<textarea data-testid="editor"></textarea>
				</div>
			</div>
			<button brnCompositeItem>Last</button>
			<div #holder></div>
		</div>
	`,
})
class ToolbarHost {
	public readonly highlighted: number[] = [];
}

describe('BrnAlertDialogPopup in a toolbar', () => {
	it('keeps the arrow keys of a popup portaled inside the toolbar, through the dialog popup it hosts', async () => {
		const fixture = TestBed.createComponent(ToolbarHost);
		fixture.detectChanges();
		await fixture.whenStable();
		await expect.poll(() => document.querySelector('[data-testid="editor"]')).not.toBeNull();
		const editor = document.querySelector<HTMLElement>('[data-testid="editor"]');
		editor?.focus();
		expect(editor).toHaveFocus();
		const highlighted = fixture.componentInstance.highlighted;
		highlighted.length = 0;
		await userEvent.keyboard('{ArrowRight}');
		expect(highlighted).toEqual([]);
		expect(editor).toHaveFocus();
	});
});
