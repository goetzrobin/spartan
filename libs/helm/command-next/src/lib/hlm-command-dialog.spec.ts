import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { HlmCommandImports } from '../index';

const EXIT_MS = 150;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

@Component({
	imports: [HlmCommandImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-command-dialog
			[open]="open()"
			(openChange)="changes.push($event)"
			(openChangeDetails)="reasons.push($event.reason)"
			(openChangeComplete)="completed.push($event)"
		>
			<hlm-command>
				<hlm-command-input aria-label="Search" />
				<hlm-command-list>
					<hlm-command-item>Calendar</hlm-command-item>
				</hlm-command-list>
			</hlm-command>
		</hlm-command-dialog>
	`,
})
class CommandDialogHost {
	public readonly open = signal(false);
	public readonly completed: boolean[] = [];
	public readonly changes: boolean[] = [];
	public readonly reasons: string[] = [];
}

async function settle(fixture: { detectChanges(): void; whenStable(): Promise<unknown> }) {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await wait(0);
	}
}

const popup = () => document.querySelector('[data-slot="command-dialog"]');

describe('HlmCommandDialog', () => {
	it('renders the dialog and its backdrop in a portal, outside the host [cmdk-11]', async () => {
		const fixture = TestBed.createComponent(CommandDialogHost);
		fixture.componentInstance.open.set(true);
		await settle(fixture);
		expect(document.querySelectorAll('[data-slot="command-dialog"]')).toHaveLength(1);
		expect(document.querySelectorAll('[data-brn-popover-backdrop]')).toHaveLength(1);
		expect(fixture.nativeElement.contains(popup())).toBe(false);
		expect(popup()?.querySelector('[data-slot="command-item"]')?.textContent?.trim()).toBe('Calendar');
	});

	it('reports the close as complete once the dialog has closed [old-cmd-1, cmd-16]', async () => {
		const fixture = TestBed.createComponent(CommandDialogHost);
		fixture.componentInstance.open.set(true);
		await settle(fixture);
		fixture.componentInstance.open.set(false);
		await settle(fixture);
		await wait(50);
		expect(popup()).toBeNull();
		expect(fixture.componentInstance.completed.filter((open) => !open)).toHaveLength(1);
	});

	it('reports the engine change and its reason when Escape closes the dialog [cmd-16]', async () => {
		const fixture = TestBed.createComponent(CommandDialogHost);
		fixture.componentInstance.open.set(true);
		await settle(fixture);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(fixture.componentInstance.changes).toEqual([false]);
		expect(fixture.componentInstance.reasons).toEqual(['escape-key']);
	});

	describe('with an exit animation', () => {
		const style = document.createElement('style');
		beforeEach(() => {
			style.textContent = `
				@keyframes hlm-test-command-dialog-exit { from { opacity: 1; } to { opacity: 0; } }
				[data-slot='command-dialog'][data-ending-style] { animation: hlm-test-command-dialog-exit ${EXIT_MS}ms linear; }
			`;
			document.head.appendChild(style);
		});
		afterEach(() => style.remove());

		it('reports the close as complete only after the exit animation has finished [old-cmd-2, cmd-16]', async () => {
			const fixture = TestBed.createComponent(CommandDialogHost);
			fixture.componentInstance.open.set(true);
			await settle(fixture);
			fixture.componentInstance.open.set(false);
			await settle(fixture);
			expect(popup()).not.toBeNull();
			expect(fixture.componentInstance.completed.filter((open) => !open)).toHaveLength(0);
			await wait(EXIT_MS + 150);
			await settle(fixture);
			expect(popup()).toBeNull();
			expect(fixture.componentInstance.completed.filter((open) => !open)).toHaveLength(1);
		});
	});
});
