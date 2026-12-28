import { ChangeDetectionStrategy, Component, Directive, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnDialog, BrnDialogImports, provideBrnDialogBackdrop } from '../index';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="outside">Outside</button>
		<div brnDialog [modal]="modal()" (openChangeDetails)="changes.push($event.reason); keep() && $event.cancel()">
			<button brnDialogTrigger data-testid="trigger">Edit profile</button>
			<div
				brnDialogPopup
				*brnDialogPortal
				data-testid="content"
				style="position: fixed; top: 100px; left: 100px; width: 200px"
			>
				<h2 brnDialogTitle>Edit profile</h2>
				<p brnDialogDescription>Change your name.</p>
				<input data-testid="name" />
				<button brnDialogClose data-testid="close">Close</button>
			</div>
		</div>
		<div style="height: 3000px"></div>
	`,
})
class Host {
	public readonly modal = signal<boolean | 'trap-focus'>(true);
	public readonly keep = signal(false);
	public readonly changes: string[] = [];
}

@Directive({
	selector: '[brnTestDialog]',
	providers: [provideBrnDialogBackdrop('cover')],
	hostDirectives: [BrnDialog],
})
class StyledDialog {}

@Component({
	imports: [BrnDialogImports, StyledDialog],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTestDialog>
			<button brnDialogTrigger data-testid="trigger">Open</button>
			<div brnDialogPopup *brnDialogPortal data-testid="content" style="position: fixed; top: 100px; left: 100px">
				<button brnDialogClose data-testid="close">Close</button>
			</div>
		</div>
	`,
})
class PlainHost {}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const backdrop = () => document.querySelector<HTMLElement>('[data-brn-popover-backdrop]');

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

describe('BrnDialog', () => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function open(): Promise<void> {
		await userEvent.click(get('trigger'));
		await settle(fixture);
	}

	it('opens as a modal dialog that is labelled and described by its parts [dlg-4, dlg-134, dlg-136, dlg-137, ngdlg-1, ngdlg-6, ngdlg-7, ngdlg-37, ngdlg-38, ngdlg-39, ngdlg-126, ngdlg-127, old-dlg-1, old-dlg-21]', async () => {
		expect(get('trigger').getAttribute('aria-haspopup')).toBe('dialog');
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
		await open();

		const content = get('content');
		expect(content.getAttribute('role')).toBe('dialog');
		expect(content.getAttribute('aria-modal')).toBe('true');
		expect(content.getAttribute('aria-labelledby')).toBe(content.querySelector('h2')?.id);
		expect(content.getAttribute('aria-describedby')).toBe(content.querySelector('p')?.id);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
	});

	it('leaves the content where its own styles put it', async () => {
		await open();
		const content = get('content');
		expect(content.getBoundingClientRect().left).toBe(100);
		expect(content.getBoundingClientRect().top).toBe(100);
		expect(content.hasAttribute('data-side')).toBe(false);
		expect(content.hasAttribute('data-anchor-hidden')).toBe(false);
	});

	it('moves focus into the dialog and keeps Tab inside it [dlg-167, ngdlg-32, ngdlg-33, ngdlg-45]', async () => {
		await open();
		expect(document.activeElement).toBe(get('name'));
		await userEvent.keyboard('{Tab}');
		expect(document.activeElement).toBe(get('close'));
		await userEvent.keyboard('{Tab}');
		expect(document.activeElement).toBe(get('name'));
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		expect(document.activeElement).toBe(get('close'));
	});

	it('makes the rest of the page inert, locks scrolling and covers the trigger with a backdrop [dlg-23, dlg-25, dlg-104]', async () => {
		await open();
		expect(get('outside').closest('[inert]')).not.toBeNull();
		expect(document.documentElement.style.overflow).toBe('hidden');
		const cover = backdrop();
		expect(cover).not.toBeNull();
		expect(cover?.style.clipPath).toBe('');
		expect(cover?.hasAttribute('data-open')).toBe(true);

		await userEvent.click(get('close'));
		await settle(fixture);
		expect(get('outside').closest('[inert]')).toBeNull();
		expect(document.documentElement.style.overflow).toBe('');
		expect(backdrop()).toBeNull();
	});

	it('closes on Escape and gives focus back to the trigger [dlg-11, dlg-127, dlg-145, ngdlg-25, ngdlg-42, old-dlg-13]', async () => {
		await open();
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(document.activeElement).toBe(get('trigger'));
		expect(fixture.componentInstance.changes).toEqual(['trigger-press', 'escape-key']);
	});

	it('closes on a press on the backdrop [dlg-7, dlg-9, ngdlg-17, ngdlg-43, ngdlg-147]', async () => {
		await open();
		backdrop()?.click();
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(fixture.componentInstance.changes).toEqual(['trigger-press', 'outside-press']);
	});

	it('stays open when the close request is cancelled [dlg-12, ngdlg-31]', async () => {
		await open();
		fixture.componentInstance.keep.set(true);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(get('content').hasAttribute('data-open')).toBe(true);
	});

	it('does not block the page when modal is off [dlg-24, dlg-26, ngdlg-78]', async () => {
		fixture.componentInstance.modal.set(false);
		await settle(fixture);
		await open();
		expect(get('content').hasAttribute('aria-modal')).toBe(false);
		expect(backdrop()).toBeNull();
		expect(document.documentElement.style.overflow).toBe('');
	});
});

describe('BrnDialog with a styled backdrop', () => {
	it('gives the backdrop the provided class and lets it finish its exit animation', async () => {
		const style = document.createElement('style');
		style.textContent = `
			.cover[data-closed] { animation: brn-cover-out 150ms linear forwards paused !important; }
			@keyframes brn-cover-out { from { opacity: 1; } to { opacity: 0; } }
		`;
		document.head.append(style);
		const fixture = TestBed.createComponent(PlainHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(backdrop()?.className).toBe('cover');

		await userEvent.click(get('close'));
		await settle(fixture);
		expect(backdrop()?.hasAttribute('data-closed')).toBe(true);
		for (const animation of backdrop()?.getAnimations() ?? []) animation.finish();
		await settle(fixture);
		expect(backdrop()).toBeNull();
		style.remove();
		fixture.destroy();
	});
});
