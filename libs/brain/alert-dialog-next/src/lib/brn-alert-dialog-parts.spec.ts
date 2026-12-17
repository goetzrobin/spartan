import { ChangeDetectionStrategy, Component, type Type, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { BrnAlertDialogImports, createBrnAlertDialogHandle } from '../index';

@Component({
	imports: [BrnAlertDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button
			brnAlertDialogTrigger
			data-testid="trigger"
			[id]="triggerId()"
			[disabled]="triggerDisabled()"
			[handle]="handle"
			[payload]="payload()"
		>
			Delete
		</button>
		<div brnAlertDialog [handle]="handle">
			<div
				brnAlertDialogPopup
				*brnAlertDialogPortal="let dialog; handle: handle"
				data-testid="popup"
				[id]="popupId()"
				[aria-describedby]="describedBy()"
			>
				<h2 brnAlertDialogTitle data-testid="title" [id]="titleId()">Delete the file?</h2>
				<p brnAlertDialogDescription data-testid="description" [id]="descriptionId()">This cannot be undone.</p>
				<span data-testid="payload">{{ dialog.payload }}</span>
				<span brnAlertDialogClose data-testid="close" [disabled]="closeDisabled()">Cancel</span>
			</div>
		</div>
	`,
})
class PartsHost {
	public readonly handle = createBrnAlertDialogHandle<string>();
	public readonly triggerId = signal('trigger-a');
	public readonly triggerDisabled = signal(false);
	public readonly payload = signal('file-a');
	public readonly popupId = signal('popup-a');
	public readonly describedBy = signal<string | null>(null);
	public readonly titleId = signal('title-a');
	public readonly descriptionId = signal('description-a');
	public readonly closeDisabled = signal(false);
}

@Component({
	imports: [BrnAlertDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnAlertDialogTrigger>Open</button>
	`,
})
class OrphanTrigger {}

@Component({
	imports: [BrnAlertDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div *brnAlertDialogPortal></div>
	`,
})
class OrphanPortal {}

@Component({
	imports: [BrnAlertDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAlertDialogPopup></div>
	`,
})
class OrphanPopup {}

@Component({
	imports: [BrnAlertDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<h2 brnAlertDialogTitle>Delete the file?</h2>
	`,
})
class OrphanTitle {}

@Component({
	imports: [BrnAlertDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<p brnAlertDialogDescription></p>
	`,
})
class OrphanDescription {}

@Component({
	imports: [BrnAlertDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnAlertDialogClose>Cancel</button>
	`,
})
class OrphanClose {}

@Component({
	imports: [BrnAlertDialogImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnAlertDialogClose>Cancel</button>
		</div>
	`,
})
class OrphanCloseInPopover {}

interface OrphanCase {
	readonly name: string;
	readonly host: Type<unknown>;
	readonly message: string;
}

const inside = (part: string): string => `BrnAlertDialog: ${part} must be placed inside an element with brnAlertDialog`;

const ORPHANS: readonly OrphanCase[] = [
	{ name: 'trigger', host: OrphanTrigger, message: `${inside('brnAlertDialogTrigger')}, or given a handle.` },
	{ name: 'portal', host: OrphanPortal, message: `${inside('*brnAlertDialogPortal')}.` },
	{ name: 'popup', host: OrphanPopup, message: `${inside('brnAlertDialogPopup')}.` },
	{ name: 'title', host: OrphanTitle, message: `${inside('brnAlertDialogTitle')}.` },
	{ name: 'description', host: OrphanDescription, message: `${inside('brnAlertDialogDescription')}.` },
	{ name: 'close', host: OrphanClose, message: `${inside('brnAlertDialogClose')}.` },
	{ name: 'close in a popover', host: OrphanCloseInPopover, message: `${inside('brnAlertDialogClose')}.` },
];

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
		await new Promise<void>((resolve) => {
			requestAnimationFrame(() => {
				resolve();
			});
		});
	}
}

describe('BrnAlertDialog part inputs', () => {
	let fixture: ComponentFixture<PartsHost>;
	let host: PartsHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(PartsHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function press(id: string): Promise<void> {
		get(id).click();
		await settle(fixture);
	}

	it('trigger: takes and follows its id, and the handle opens by that id', async () => {
		expect(get('trigger').id).toBe('trigger-a');
		host.triggerId.set('trigger-b');
		await settle(fixture);
		expect(get('trigger').id).toBe('trigger-b');
		host.handle.open('trigger-b');
		await settle(fixture);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
	});

	it('trigger: does not open while it is disabled', async () => {
		host.triggerDisabled.set(true);
		await settle(fixture);
		expect(get('trigger').hasAttribute('disabled')).toBe(true);
		expect(get('trigger').getAttribute('aria-disabled')).toBe('true');
		await press('trigger');
		expect(find('popup')).toBeNull();

		host.triggerDisabled.set(false);
		await settle(fixture);
		await press('trigger');
		expect(find('popup')).not.toBeNull();
	});

	it('trigger: opens the alert dialog of its handle with its payload, and follows the payload', async () => {
		await press('trigger');
		expect(get('payload').textContent).toBe('file-a');
		host.payload.set('file-b');
		await settle(fixture);
		expect(get('payload').textContent).toBe('file-b');
	});

	it('popup: takes and follows its id', async () => {
		await press('trigger');
		expect(get('popup').id).toBe('popup-a');
		expect(get('trigger').getAttribute('aria-controls')).toBe('popup-a');
		host.popupId.set('popup-b');
		await settle(fixture);
		expect(get('popup').id).toBe('popup-b');
		expect(get('trigger').getAttribute('aria-controls')).toBe('popup-b');
	});

	it('popup: an aria-describedby wins over the description part', async () => {
		await press('trigger');
		expect(get('popup').getAttribute('aria-describedby')).toBe('description-a');
		host.describedBy.set('elsewhere');
		await settle(fixture);
		expect(get('popup').getAttribute('aria-describedby')).toBe('elsewhere');
	});

	it('title and description: take and follow their ids, and the popup refers to them', async () => {
		await press('trigger');
		expect(get('title').id).toBe('title-a');
		expect(get('description').id).toBe('description-a');
		expect(get('popup').getAttribute('aria-labelledby')).toBe('title-a');

		host.titleId.set('title-b');
		host.descriptionId.set('description-b');
		await settle(fixture);
		expect(get('title').id).toBe('title-b');
		expect(get('description').id).toBe('description-b');
		expect(get('popup').getAttribute('aria-labelledby')).toBe('title-b');
		expect(get('popup').getAttribute('aria-describedby')).toBe('description-b');
	});

	it('close: does not close while it is disabled', async () => {
		await press('trigger');
		host.closeDisabled.set(true);
		await settle(fixture);
		expect(get('close').getAttribute('aria-disabled')).toBe('true');
		expect(get('close').hasAttribute('data-disabled')).toBe(true);
		await press('close');
		expect(find('popup')).not.toBeNull();

		host.closeDisabled.set(false);
		await settle(fixture);
		await press('close');
		expect(find('popup')).toBeNull();
	});
});

describe('BrnAlertDialog parts outside an alert dialog', () => {
	it.each(ORPHANS)('$name: names the alert dialog in the error', ({ host, message }) => {
		expect(() => {
			TestBed.createComponent(host).detectChanges();
		}).toThrowError(message);
	});
});
