import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { HlmDialogImports } from '../index';

@Component({
	imports: [HlmDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmDialog (openChange)="opens.push($event)">
			<button hlmDialogTrigger data-testid="trigger">Edit profile</button>
			<hlm-dialog-content *hlmDialogPortal data-testid="content" [showCloseButton]="closeButton">
				<hlm-dialog-header>
					<h2 hlmDialogTitle>Edit profile</h2>
					<p hlmDialogDescription>Change your name.</p>
				</hlm-dialog-header>
				<input data-testid="name" />
			</hlm-dialog-content>
		</ng-container>
	`,
})
class Host {
	public readonly opens: boolean[] = [];
	public closeButton = true;
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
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

describe('HlmDialog', () => {
	let fixture: ComponentFixture<Host>;

	afterEach(() => {
		fixture.destroy();
	});

	it('opens a labelled modal dialog with a styled backdrop and its own close button [dlg-4, dlg-173, ngdlg-4, ngdlg-40, ngdlg-41, ngdlg-101, old-dlg-15, old-dlg-16]', async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);

		const content = get('content');
		expect(content.getAttribute('data-slot')).toBe('dialog-content');
		expect(content.getAttribute('role')).toBe('dialog');
		expect(content.getAttribute('aria-modal')).toBe('true');
		expect(content.getAttribute('aria-labelledby')).toBe(content.querySelector('h2')?.id);
		const description = content.querySelector('[data-slot="dialog-description"]');
		expect(description?.id).toBeTruthy();
		expect(content.getAttribute('aria-describedby')).toBe(description?.id);
		expect(content.className).toContain('spartan-dialog-content');
		expect(document.querySelector('[data-brn-popover-backdrop]')?.className).toContain('spartan-dialog-overlay');
		expect(fixture.componentInstance.opens).toEqual([true]);

		const close = content.querySelector<HTMLElement>('[data-slot="dialog-close"]');
		expect(close?.textContent).toContain('Close');
		close?.click();
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(document.activeElement).toBe(get('trigger'));
	});

	it('leaves the close button out when asked to', async () => {
		fixture = TestBed.createComponent(Host);
		fixture.componentInstance.closeButton = false;
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(get('content').querySelector('[data-slot="dialog-close"]')).toBeNull();
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('content')).toBeNull();
	});
});
