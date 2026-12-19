import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnMenubarImports } from '../index';
import { get, settle } from './brn-menubar-testing.test';

@Component({
	imports: [BrnMenubarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenubar disabled>
			<div brnMenubarMenu [open]="true" [modal]="false">
				<button brnMenubarTrigger data-testid="file">File</button>
				<div brnMenuPopup *brnMenuPortal data-testid="file-menu" style="display: block">
					<div brnMenuItem data-testid="file-item" (click)="clicks.push('open')">Open</div>
					<ng-container brnSubmenu [open]="true">
						<div brnSubmenuTrigger data-testid="share">Share</div>
						<div brnMenuPopup *brnMenuPortal style="display: block">
							<div brnMenuItem data-testid="email" (click)="clicks.push('email')">Email</div>
						</div>
					</ng-container>
				</div>
			</div>
		</div>
	`,
})
class DisabledBar {
	public readonly clicks: string[] = [];
}

describe('BrnMenubar disabled', () => {
	it('disables the items of a menu held open while the bar is disabled [mb-44]', async () => {
		const fixture = TestBed.createComponent(DisabledBar);
		await settle(fixture);
		const item = get('file-item');
		expect(item.getAttribute('aria-disabled')).toBe('true');
		expect(get('email').getAttribute('aria-disabled')).toBe('true');

		item.click();
		get('email').click();
		await settle(fixture);
		expect(fixture.componentInstance.clicks).toEqual([]);
		fixture.destroy();
	});
});
