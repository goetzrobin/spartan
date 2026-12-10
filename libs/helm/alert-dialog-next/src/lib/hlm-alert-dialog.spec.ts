import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { HlmAlertDialogImports } from '../index';

@Component({
	imports: [HlmAlertDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmAlertDialog (openChange)="opens.push($event)">
			<button hlmAlertDialogTrigger data-testid="trigger">Delete account</button>
			<hlm-alert-dialog-content *hlmAlertDialogPortal data-testid="content" size="sm">
				<hlm-alert-dialog-header>
					<h2 hlmAlertDialogTitle>Are you sure?</h2>
					<p hlmAlertDialogDescription>This cannot be undone.</p>
				</hlm-alert-dialog-header>
				<hlm-alert-dialog-footer>
					<button hlmAlertDialogCancel data-testid="cancel">Cancel</button>
					<button hlmAlertDialogAction data-testid="action">Delete</button>
				</hlm-alert-dialog-footer>
			</hlm-alert-dialog-content>
		</ng-container>
	`,
})
class Host {
	public readonly opens: boolean[] = [];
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

describe('HlmAlertDialog', () => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('opens a styled alert dialog over a styled backdrop [adlg-1, adlg-4]', () => {
		const content = get('content');
		expect(content.getAttribute('role')).toBe('alertdialog');
		expect(content.getAttribute('aria-modal')).toBe('true');
		expect(content.getAttribute('data-slot')).toBe('alert-dialog-content');
		expect(content.getAttribute('data-size')).toBe('sm');
		expect(content.className).toContain('spartan-alert-dialog-content');
		expect(content.getAttribute('aria-labelledby')).toBe(content.querySelector('h2')?.id);
		expect(content.getAttribute('aria-describedby')).toBe(content.querySelector('p')?.id);
		expect(document.querySelector('[data-brn-popover-backdrop]')?.className).toContain('spartan-alert-dialog-overlay');
		expect(get('cancel').getAttribute('data-slot')).toBe('alert-dialog-cancel');
		expect(get('action').getAttribute('type')).toBe('button');
	});

	it('stays open on a backdrop press and on the action, and closes from Cancel [adlg-9]', async () => {
		const cover = document.querySelector<HTMLElement>('[data-brn-popover-backdrop]');
		await userEvent.click(cover ?? document.body, { position: { x: 5, y: 5 } });
		await settle(fixture);
		expect(get('content').hasAttribute('data-open')).toBe(true);

		get('action').click();
		await settle(fixture);
		expect(get('content').hasAttribute('data-open')).toBe(true);

		get('cancel').click();
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(fixture.componentInstance.opens).toEqual([true, false]);
		expect(document.activeElement).toBe(get('trigger'));
	});
});
