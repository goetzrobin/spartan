import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { itemAt, itemsOf } from '@spartan-ng/brain/testing';
import { userEvent } from 'vitest/browser';
import { BrnDialog, BrnDialogImports, BrnDialogService, createBrnDialogHandle } from '../index';
import { backdrops, find, get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<main data-testid="page">
			<button data-testid="page-button">Page</button>
			<div brnPopover>
				<button brnPopoverTrigger data-testid="page-popover-trigger">Page popover</button>
				<div
					brnPopoverContent
					*brnPopoverPortal
					data-testid="page-popover"
					style="position: fixed; top: 300px; left: 300px"
				>
					<button data-testid="page-popover-button">In the page popover</button>
				</div>
			</div>
		</main>

		<div brnDialog #first="brnDialog" [modal]="firstModal()" [handle]="firstHandle">
			<button brnDialogTrigger data-testid="open-first">Open first</button>
			<div brnDialogContent *brnDialogPortal data-testid="first" style="position: fixed; top: 20px; left: 20px">
				<input data-testid="first-field" />
				<div brnPopover>
					<button brnPopoverTrigger data-testid="inner-popover-trigger">Popover</button>
					<div
						brnPopoverContent
						*brnPopoverPortal
						data-testid="inner-popover"
						style="position: fixed; top: 200px; left: 20px"
					>
						<button data-testid="inner-popover-button">In the popover</button>
					</div>
				</div>
				<button brnDialogTrigger data-testid="open-second" [handle]="secondHandle">Open second</button>
				<button brnDialogClose>Close</button>
			</div>
		</div>

		<div brnDialog #second="brnDialog" [modal]="secondModal()" [handle]="secondHandle">
			<div brnDialogContent *brnDialogPortal data-testid="second" style="position: fixed; top: 80px; left: 180px">
				<input data-testid="second-field" />
				<button brnDialogTrigger data-testid="open-third" [handle]="thirdHandle">Open third</button>
				<button brnDialogTrigger data-testid="reopen-first" [handle]="firstHandle">Open first from here</button>
				<button brnDialogClose>Close</button>
			</div>
		</div>

		<div brnDialog #third="brnDialog" [handle]="thirdHandle">
			<div brnDialogContent *brnDialogPortal data-testid="third" style="position: fixed; top: 140px; left: 340px">
				<button brnDialogClose data-testid="close-third">Close</button>
			</div>
		</div>
	`,
})
class Host {
	public readonly first = viewChild.required<BrnDialog>('first');
	public readonly second = viewChild.required<BrnDialog>('second');
	public readonly third = viewChild.required<BrnDialog>('third');
	public readonly firstHandle = createBrnDialogHandle();
	public readonly secondHandle = createBrnDialogHandle();
	public readonly thirdHandle = createBrnDialogHandle();
	public readonly firstModal = signal<boolean | 'trap-focus'>(true);
	public readonly secondModal = signal<boolean | 'trap-focus'>(true);
}

describe('BrnDialog stacked with other dialogs and popovers', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;
	const root = document.documentElement;
	const inert = (id: string) => get(id).closest('[inert]') !== null;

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

	it('a modal dialog over a non-modal one makes the page and that dialog inert and locks scrolling, until it closes [ngdlg-89, ngdlg-96]', async () => {
		host.firstModal.set(false);
		await press('open-first');
		expect(inert('page')).toBe(false);
		expect(root.style.overflow).toBe('');

		await press('open-second');
		expect(get('second').getAttribute('aria-modal')).toBe('true');
		expect(inert('page')).toBe(true);
		expect(inert('first')).toBe(true);
		expect(root.style.overflow).toBe('hidden');

		host.second().api.close();
		await settle(fixture);
		expect(inert('page')).toBe(false);
		expect(inert('first')).toBe(false);
		expect(root.style.overflow).toBe('');
	});

	it('a non-modal dialog opened from a modal one is usable, and the page behind both stays out of reach [ngdlg-84, ngdlg-90]', async () => {
		host.secondModal.set(false);
		await press('open-first');
		await press('open-second');
		expect(inert('second')).toBe(false);
		expect(inert('first')).toBe(false);
		expect(inert('page')).toBe(true);

		get('second-field').focus();
		for (let presses = 0; presses < 8; presses++) {
			await userEvent.keyboard('{Tab}');
			expect(get('page').contains(document.activeElement)).toBe(false);
		}
	});

	it('a non-modal dialog between two modal ones is inert until the top one closes [ngdlg-91]', async () => {
		host.secondModal.set(false);
		await press('open-first');
		await press('open-second');
		await press('open-third');
		expect(inert('second')).toBe(true);
		expect(inert('first')).toBe(true);
		expect(inert('third')).toBe(false);

		await press('close-third');
		expect(inert('second')).toBe(false);
		expect(inert('first')).toBe(false);
		expect(inert('page')).toBe(true);
	});

	it('a dialog declared first and opened from inside a later one is on top: Escape and a backdrop press close it alone [dlg-63]', async () => {
		host.firstHandle.open(get('open-first').id);
		await settle(fixture);
		host.first().api.close();
		await settle(fixture);
		host.second().api.open();
		await settle(fixture);

		await press('reopen-first');
		expect(get('first').hasAttribute('data-open')).toBe(true);
		expect(inert('second')).toBe(true);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('first')).toBeNull();
		expect(get('second').hasAttribute('data-open')).toBe(true);

		await press('reopen-first');
		await userEvent.click(backdrops().at(-1) ?? document.body);
		await settle(fixture);
		expect(find('first')).toBeNull();
		expect(get('second').hasAttribute('data-open')).toBe(true);
	});

	it('a popover inside a dialog is not a dialog surface: not modal, and no backdrop of its own', async () => {
		await press('open-first');
		const before = backdrops().length;
		await press('inner-popover-trigger');
		expect(get('inner-popover').hasAttribute('aria-modal')).toBe(false);
		expect(backdrops().length).toBe(before);
		expect(inert('first')).toBe(false);
	});

	it('a press on the backdrop closes the dialog and a popover open inside it together [ngdlg-106]', async () => {
		await press('open-first');
		await press('inner-popover-trigger');
		await userEvent.click(itemAt(backdrops(), 0, 'backdrops()'), { position: { x: 5, y: 5 } });
		await settle(fixture);
		expect(find('inner-popover')).toBeNull();
		expect(find('first')).toBeNull();
	});

	it('gives focus back to the dialog trigger when it is closed by code while focus is in a popover inside it [ngdlg-75]', async () => {
		host.firstModal.set(false);
		await press('open-first');
		await press('inner-popover-trigger');
		get('inner-popover-button').focus();

		host.first().api.close();
		await settle(fixture);
		expect(find('first')).toBeNull();
		expect(document.activeElement).toBe(get('open-first'));
	});

	it('a popover open on the page is inert while a modal dialog is open, and usable after [ngdlg-105]', async () => {
		await press('page-popover-trigger');
		expect(inert('page-popover')).toBe(false);
		host.first().api.open();
		await settle(fixture);
		expect(inert('page-popover')).toBe(true);

		host.first().api.close();
		await settle(fixture);
		expect(find('page-popover') === null || !inert('page-popover')).toBe(true);
	});

	it('a popover opened in a dialog is inert under a nested modal dialog and usable again after it closes [ngdlg-102, ngdlg-103]', async () => {
		await press('open-first');
		await press('inner-popover-trigger');
		expect(inert('inner-popover')).toBe(false);

		host.second().api.open();
		await settle(fixture);
		expect(inert('inner-popover')).toBe(true);
		expect(inert('first')).toBe(true);

		host.second().api.close();
		await settle(fixture);
		expect(inert('inner-popover')).toBe(false);
		await press('inner-popover-button');
		expect(get('inner-popover').hasAttribute('data-open')).toBe(true);
	});

	it('a non-modal dialog closes when focus moves to the page, and focus stays where it went [ngdlg-81, ngdlg-83]', async () => {
		host.firstModal.set(false);
		await press('open-first');
		get('page-button').focus();
		await settle(fixture);
		expect(find('first')).toBeNull();
		expect(document.activeElement).toBe(get('page-button'));
	});
});

@Component({
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="in-service-dialog">Button</button>
	`,
})
class Plain {}

describe('BrnDialogService and the page', () => {
	afterEach(() => {
		document.querySelectorAll('[data-brn-dialog-host]').forEach((host) => host.remove());
	});

	it('locks scrolling for a dialog opened from code and unlocks when it has closed [ngdlg-100]', async () => {
		const service = TestBed.inject(BrnDialogService);
		const ref = service.open(Plain);
		await settle();
		expect(document.documentElement.style.overflow).toBe('hidden');
		ref.close();
		await settle();
		expect(document.documentElement.style.overflow).toBe('');
	});

	it('opens in the body, and of two stacked dialogs only the top one is usable [ngdlg-56, ngdlg-68]', async () => {
		const service = TestBed.inject(BrnDialogService);
		const lower = service.open(Plain);
		await settle();
		const upper = service.open(Plain);
		await settle();
		const [first, second] = itemsOf(
			Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]')),
			2,
			`querySelectorAll('[role="dialog"]')`,
		);
		expect(first.parentElement).toBe(document.body);
		expect(second.parentElement).toBe(document.body);
		expect(first.hasAttribute('inert')).toBe(true);
		expect(second.closest('[inert]')).toBeNull();

		upper.close();
		await settle();
		expect(first.hasAttribute('inert')).toBe(false);
		lower.close();
		await settle();
	});

	it('opens without options, and closed$ carries the typed result [ngdlg-46, ngdlg-51]', async () => {
		const service = TestBed.inject(BrnDialogService);
		const results: (number | undefined)[] = [];
		const ref = service.open<number>(Plain);
		ref.closed$.subscribe((result) => results.push(result));
		await settle();
		expect(get('in-service-dialog')).not.toBeNull();
		ref.close(7);
		await settle();
		expect(results).toEqual([7]);
	});
});
