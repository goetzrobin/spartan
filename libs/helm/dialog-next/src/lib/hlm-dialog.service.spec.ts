import { ApplicationRef, ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { injectBrnDialogContext } from '@spartan-ng/brain/dialog-next';
import { HlmDialogImports, HlmDialogService } from '../index';

@Component({
	imports: [HlmDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-dialog-header>
			<h2 hlmDialogTitle>Select user</h2>
			<p hlmDialogDescription>Click a name.</p>
		</hlm-dialog-header>
		<button data-testid="pick" (click)="_context.close(_context.user)">{{ _context.user }}</button>
	`,
})
class SelectUser {
	protected readonly _context = injectBrnDialogContext<{ user: string }>();
}

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
const closeButton = () => dialog()?.querySelector<HTMLElement>('[data-slot="dialog-close"]') ?? null;

async function settled(): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, 0));
	await TestBed.inject(ApplicationRef).whenStable();
}

describe('HlmDialogService', () => {
	afterEach(() => {
		document.querySelectorAll('[data-brn-dialog-host]').forEach((host) => host.remove());
	});

	it('opens the component in styled dialog content with a close button, and returns the result [old-dlg-19]', async () => {
		const results: unknown[] = [];
		const ref = TestBed.inject(HlmDialogService).open<string, { user: string }>(SelectUser, {
			context: { user: 'ada' },
			contentClass: 'sm:max-w-xl',
		});
		ref.closed$.subscribe((result) => results.push(result));
		await settled();

		const content = dialog();
		expect(content?.tagName.toLowerCase()).toBe('hlm-dialog-content');
		expect(content?.classList.contains('spartan-dialog-content')).toBe(true);
		expect(content?.classList.contains('sm:max-w-xl')).toBe(true);
		expect(content?.getAttribute('aria-modal')).toBe('true');
		expect(closeButton()?.textContent).toContain('Close');
		expect(document.querySelector('.spartan-dialog-overlay')).not.toBeNull();

		const pick = document.querySelector<HTMLElement>('[data-testid="pick"]');
		if (pick === null) throw new Error('the component did not render');
		pick.click();
		await settled();

		expect(results).toEqual(['ada']);
		expect(dialog()).toBeNull();
	});

	it('leaves the close button out, or labels it, when asked [old-dlg-17]', async () => {
		const service = TestBed.inject(HlmDialogService);
		const first = service.open(SelectUser, { context: { user: 'ada' }, showCloseButton: false });
		await settled();
		expect(closeButton()).toBeNull();
		first.close();
		await settled();

		service.open(SelectUser, { context: { user: 'ada' }, closeLabel: 'Dismiss' });
		await settled();
		expect(closeButton()?.textContent).toContain('Dismiss');
	});

	it('runs change detection without NG0100 after the opened content registers its description [old-dlg-20]', async () => {
		const application = TestBed.inject(ApplicationRef);
		const errors: unknown[] = [];
		const original = console.error;
		console.error = (...args: unknown[]) => errors.push(...args);
		try {
			TestBed.inject(HlmDialogService).open(SelectUser, { context: { user: 'ada' } });
			await settled();
			expect(() => application.tick()).not.toThrow();
			await settled();
			expect(() => application.tick()).not.toThrow();
		} finally {
			console.error = original;
		}
		expect(errors.filter((error) => String(error).includes('NG0100'))).toEqual([]);
		expect(dialog()?.getAttribute('aria-describedby')).toBe(
			dialog()?.querySelector('[data-slot="dialog-description"]')?.id,
		);
	});
});
