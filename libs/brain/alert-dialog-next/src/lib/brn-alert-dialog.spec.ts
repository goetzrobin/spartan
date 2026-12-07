import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnDialogImports } from '@spartan-ng/brain/dialog-next';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnAlertDialogImports, createBrnAlertDialogHandle } from '../index';

@Component({
	imports: [BrnAlertDialogImports, BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="outside">Outside</button>
		<button brnAlertDialogTrigger [handle]="handle" data-testid="detached">Delete from elsewhere</button>
		@if (show()) {
			<div
				brnAlertDialog
				[handle]="handle"
				(openChangeDetails)="reasons.push($event.reason); keep() && $event.cancel()"
				(openChangeComplete)="completed.push($event)"
			>
				<button brnAlertDialogTrigger data-testid="trigger">Delete</button>
				<div
					brnAlertDialogContent
					*brnAlertDialogPortal
					data-testid="content"
					style="position: fixed; top: 100px; left: 100px; width: 240px"
				>
					<h2 brnAlertDialogTitle>Delete the file?</h2>
					<p brnAlertDialogDescription>This cannot be undone.</p>
					<button brnAlertDialogClose data-testid="cancel">Cancel</button>
					<button data-testid="confirm">Delete</button>
					<div brnDialog>
						<button brnDialogTrigger data-testid="open-details">Details</button>
						<div
							brnDialogContent
							*brnDialogPortal
							data-testid="details"
							style="position: fixed; top: 200px; left: 200px"
						>
							<div brnAlertDialog>
								<button brnAlertDialogTrigger data-testid="open-inner">Really?</button>
								<div
									brnAlertDialogContent
									*brnAlertDialogPortal
									data-testid="inner"
									style="position: fixed; top: 260px; left: 260px"
								>
									<button brnAlertDialogClose data-testid="close-inner">No</button>
								</div>
							</div>
							<button brnDialogClose data-testid="close-details">Close</button>
						</div>
					</div>
				</div>
			</div>
		}
	`,
})
class Host {
	public readonly handle = createBrnAlertDialogHandle();
	public readonly show = signal(true);
	public readonly keep = signal(false);
	public readonly reasons: string[] = [];
	public readonly completed: boolean[] = [];
}

@Component({
	imports: [BrnAlertDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAlertDialog [defaultOpen]="true">
			<div brnAlertDialogViewport *brnAlertDialogPortal data-testid="alert-viewport" style="position: fixed; inset: 0">
				<div
					brnAlertDialogContent
					data-testid="alert-popup"
					style="position: fixed; top: 100px; left: 100px; width: 200px"
				>
					<button brnAlertDialogClose>Cancel</button>
				</div>
			</div>
		</div>
	`,
})
class WithViewport {}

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
		await new Promise<void>((resolve) => {
			requestAnimationFrame(() => {
				resolve();
			});
		});
	}
}

describe('BrnAlertDialog', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function press(id: string): Promise<void> {
		await userEvent.click(get(id));
		await settle(fixture);
	}

	it('opens with the role alertdialog, modal, labelled and described by its parts [adlg-1, adlg-4]', async () => {
		expect(get('trigger').getAttribute('aria-haspopup')).toBe('dialog');
		await press('trigger');
		const content = get('content');
		expect(content.getAttribute('role')).toBe('alertdialog');
		expect(content.getAttribute('aria-modal')).toBe('true');
		expect(content.getAttribute('aria-labelledby')).toBe(content.querySelector('h2')?.id);
		expect(content.getAttribute('aria-describedby')).toBe(content.querySelector('p')?.id);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		expect(get('trigger').getAttribute('aria-controls')).toBe(content.id);
		expect(document.activeElement).toBe(get('cancel'));
	});

	it('blocks the page: inert outside, scroll locked, a backdrop over the trigger [adlg-13]', async () => {
		await press('trigger');
		expect(get('outside').closest('[inert]')).not.toBeNull();
		expect(document.documentElement.style.overflow).toBe('hidden');
		expect(backdrop()).not.toBeNull();

		await press('cancel');
		expect(get('outside').closest('[inert]')).toBeNull();
		expect(document.documentElement.style.overflow).toBe('');
		expect(backdrop()).toBeNull();
	});

	it('does not close or ask to close on a press on the backdrop, and keeps focus inside [adlg-9]', async () => {
		await press('trigger');
		get('confirm').focus();
		await userEvent.click(backdrop() ?? document.body);
		await new Promise((resolve) => setTimeout(resolve, 50));
		await settle(fixture);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		expect(host.reasons).toEqual(['trigger-press']);
		expect(document.activeElement).toBe(get('confirm'));
	});

	it('closes on Escape and from the Close part, gives focus back, and reports each change [adlg-2]', async () => {
		await press('trigger');
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(document.activeElement).toBe(get('trigger'));

		await press('trigger');
		await press('cancel');
		expect(find('content')).toBeNull();
		expect(host.reasons).toEqual(['trigger-press', 'escape-key', 'trigger-press', 'close-press']);
		expect(host.completed).toEqual([true, false, true, false]);
	});

	it('keeps the trigger marked open and the handle open when a close is cancelled [adlg-10]', async () => {
		await press('trigger');
		host.keep.set(true);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(get('trigger').hasAttribute('data-popup-open')).toBe(true);
		expect(host.handle.isOpen()).toBe(true);
	});

	it('opens from a detached trigger and through the handle, and leaves the other trigger alone [adlg-3, adlg-7]', async () => {
		await press('detached');
		expect(get('content').getAttribute('role')).toBe('alertdialog');
		expect(get('detached').getAttribute('aria-expanded')).toBe('true');
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
		expect(get('trigger').hasAttribute('aria-controls')).toBe(false);

		host.handle.close();
		await settle(fixture);
		expect(find('content')).toBeNull();
		host.handle.open(get('trigger').id);
		await settle(fixture);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
	});

	it('is still an alert dialog that ignores the backdrop after its root is created again [adlg-11, adlg-12]', async () => {
		await press('detached');
		host.show.set(false);
		await settle(fixture);
		expect(find('content')).toBeNull();
		host.show.set(true);
		await settle(fixture);

		await press('detached');
		expect(get('content').getAttribute('role')).toBe('alertdialog');
		expect(get('content').getAttribute('aria-modal')).toBe('true');
		await userEvent.click(backdrop() ?? document.body);
		await settle(fixture);
		expect(get('content').hasAttribute('data-open')).toBe(true);
	});

	it('counts nested dialogs of both kinds and marks them [old-adlg-1]', async () => {
		await press('trigger');
		await press('open-details');
		expect(get('content').style.getPropertyValue('--nested-dialogs')).toBe('1');
		expect(get('content').hasAttribute('data-nested-dialog-open')).toBe(true);
		expect(get('details').hasAttribute('data-nested')).toBe(true);

		await press('open-inner');
		expect(get('content').style.getPropertyValue('--nested-dialogs')).toBe('2');
		expect(get('details').style.getPropertyValue('--nested-dialogs')).toBe('1');
		expect(get('inner').hasAttribute('data-nested')).toBe(true);

		await press('close-inner');
		await press('close-details');
		expect(get('content').style.getPropertyValue('--nested-dialogs')).toBe('0');
		expect(get('content').hasAttribute('data-nested-dialog-open')).toBe(false);
	});

	it('renders a viewport around the alert dialog, and a press on it does not close [adlg-8]', async () => {
		const own = TestBed.createComponent(WithViewport);
		await settle(own);
		const viewport = get('alert-viewport');
		expect(viewport.contains(get('alert-popup'))).toBe(true);
		expect(get('alert-popup').getAttribute('role')).toBe('alertdialog');
		expect(viewport.getAttribute('role')).toBe('presentation');

		await userEvent.click(viewport, { position: { x: 10, y: 10 } });
		await settle(own);
		expect(get('alert-popup').hasAttribute('data-open')).toBe(true);
		own.destroy();
	});

	it('closes from a Close part inside a popover open in it, and the popover with it', async () => {
		@Component({
			imports: [BrnAlertDialogImports, BrnPopoverImports],
			changeDetection: ChangeDetectionStrategy.OnPush,
			template: `
				<div brnAlertDialog defaultOpen>
					<div
						brnAlertDialogContent
						*brnAlertDialogPortal
						data-testid="alert"
						style="position: fixed; top: 100px; left: 100px"
					>
						<div brnPopover>
							<button brnPopoverTrigger data-testid="open-popover">More</button>
							<div brnPopoverContent *brnPopoverPortal data-testid="popover">
								<button brnAlertDialogClose data-testid="close-all">Cancel</button>
							</div>
						</div>
					</div>
				</div>
			`,
		})
		class PopoverInAlert {}
		const popoverFixture = TestBed.createComponent(PopoverInAlert);
		await settle(popoverFixture);
		await userEvent.click(get('open-popover'));
		await settle(popoverFixture);
		expect(get('popover')).toBeTruthy();

		await userEvent.click(get('close-all'));
		await settle(popoverFixture);
		expect(find('popover')).toBeNull();
		expect(find('alert')).toBeNull();
		popoverFixture.destroy();
	});

	it('names the alert dialog in the error of a part used outside one', () => {
		@Component({
			imports: [BrnAlertDialogImports],
			changeDetection: ChangeDetectionStrategy.OnPush,
			template: `
				<div brnAlertDialogContent></div>
			`,
		})
		class Orphan {}
		expect(() => TestBed.createComponent(Orphan)).toThrowError(
			'BrnAlertDialog: brnAlertDialogContent must be placed inside an element with brnAlertDialog.',
		);
	});
});
