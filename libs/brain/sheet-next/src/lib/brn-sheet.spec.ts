import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnDialogImports, provideBrnDialogConfig } from '@spartan-ng/brain/dialog-next';
import type { BrnSide } from '@spartan-ng/brain/popover-next';
import { itemAt } from '@spartan-ng/brain/testing';
import { userEvent } from 'vitest/browser';
import { BrnSheet, BrnSheetImports, createBrnSheetHandle } from '../index';

const EXIT_MS = 200;
const START_OFFSET = 40;

@Component({
	imports: [BrnSheetImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="outside">Outside</button>
		<div
			brnSheet
			[modal]="modal()"
			[keepMounted]="keepMounted()"
			[disablePointerDismissal]="disablePointerDismissal()"
			(openChange)="opens.push($event)"
			(openChangeDetails)="reasons.push($event.reason); keep() && $event.cancel()"
			(openChangeComplete)="completed.push($event)"
		>
			<button brnSheetTrigger data-testid="trigger">Open</button>
			<div
				brnSheetPopup
				*brnSheetPortal
				[side]="side()"
				data-testid="content"
				class="sheet"
				style="position: fixed; top: 0; right: 0; width: 240px; height: 300px"
			>
				<h2 brnSheetTitle>Edit profile</h2>
				<p brnSheetDescription>Change your name.</p>
				<input data-testid="first" />
				<button brnSheetClose [disabled]="closeDisabled()" data-testid="close">Close</button>
			</div>
		</div>
	`,
})
class Host {
	public readonly side = signal<BrnSide>('right');
	public readonly modal = signal(true);
	public readonly keepMounted = signal(false);
	public readonly disablePointerDismissal = signal(false);
	public readonly keep = signal(false);
	public readonly closeDisabled = signal(false);
	public readonly opens: boolean[] = [];
	public readonly reasons: string[] = [];
	public readonly completed: boolean[] = [];
}

@Component({
	imports: [BrnSheetImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="open" (click)="open.set(true)">Open</button>
		<div brnSheet [open]="open()" (openChange)="open.set($event)">
			<div brnSheetPopup *brnSheetPortal data-testid="content">Sheet</div>
		</div>
	`,
})
class ControlledHost {
	public readonly open = signal(false);
}

@Component({
	imports: [BrnSheetImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSheet [handle]="handle">
			<button brnSheetTrigger [handle]="handle" payload="left" data-testid="open-left">Left</button>
			<button brnSheetTrigger [handle]="handle" payload="bottom" data-testid="open-bottom">Bottom</button>
			<div
				brnSheetPopup
				*brnSheetPortal="let sheet; handle: handle"
				[side]="sheet.payload ?? 'right'"
				data-testid="content"
				style="position: fixed; top: 0; left: 0"
			>
				<button brnSheetClose data-testid="close">Close</button>
			</div>
		</div>
	`,
})
class TriggerSideHost {
	public readonly handle = createBrnSheetHandle<BrnSide>();
}

@Component({
	imports: [BrnSheetImports, BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSheet>
			<button brnSheetTrigger data-testid="trigger">Open</button>
			<div
				brnSheetPopup
				*brnSheetPortal
				side="left"
				data-testid="outer"
				style="position: fixed; top: 0; left: 0; width: 300px"
			>
				<div brnSheet>
					<button brnSheetTrigger data-testid="open-inner">Inner sheet</button>
					<div
						brnSheetPopup
						*brnSheetPortal
						side="bottom"
						data-testid="inner"
						style="position: fixed; bottom: 0; left: 0"
					>
						<button brnSheetClose data-testid="close-inner">Close</button>
					</div>
				</div>
				<div brnDialog>
					<button brnDialogTrigger data-testid="open-dialog">Dialog</button>
					<div brnDialogPopup *brnDialogPortal data-testid="dialog" style="position: fixed; top: 200px; left: 20px">
						<button brnDialogClose data-testid="close-dialog">Close</button>
					</div>
				</div>
			</div>
		</div>
		<div brnDialog>
			<button brnDialogTrigger data-testid="dialog-trigger">Open dialog</button>
			<div brnDialogPopup *brnDialogPortal data-testid="lower-dialog" style="position: fixed; top: 200px; left: 20px">
				<div brnSheet>
					<button brnSheetTrigger data-testid="open-sheet">Sheet</button>
					<div brnSheetPopup *brnSheetPortal data-testid="upper-sheet" style="position: fixed; top: 0; right: 0">
						<button brnSheetClose data-testid="close-sheet">Close</button>
					</div>
				</div>
			</div>
		</div>
	`,
})
class NestedHost {}

@Component({
	imports: [BrnSheetImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnSheetTrigger [handle]="handle" [disabled]="disabled()" id="detached" data-testid="detached">
			Detached
		</button>
		<div brnSheet [handle]="handle">
			<div brnSheetPopup *brnSheetPortal id="my-sheet" aria-describedby="elsewhere" data-testid="content">
				<h2 brnSheetTitle id="my-title">Title</h2>
			</div>
		</div>
	`,
})
class PartsHost {
	public readonly handle = createBrnSheetHandle();
	public readonly disabled = signal(true);
}

@Component({
	imports: [BrnSheetImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnSheetClose>Close</button>
	`,
})
class StrayHost {}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const backdrops = () => Array.from(document.querySelectorAll<HTMLElement>('[data-brn-popover-backdrop]'));

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await frame();
	}
}

async function press(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	await userEvent.click(get(id));
	await settle(fixture);
}

@Component({
	imports: [BrnSheetImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSheet [closeOnEscape]="closeOnEscape()"></div>
	`,
})
class ConfigHost {
	public readonly closeOnEscape = signal<boolean | undefined>(undefined);
	public readonly sheet = viewChild.required(BrnSheet);
}

describe('BrnSheet configuration', () => {
	it('takes the dialog configuration for an unset input, and the input over it', () => {
		TestBed.configureTestingModule({ providers: [provideBrnDialogConfig({ closeOnEscape: false })] });
		const fixture = TestBed.createComponent(ConfigHost);
		fixture.detectChanges();
		expect(fixture.componentInstance.sheet().settings.closeOnEscape()).toBe(false);
		fixture.componentInstance.closeOnEscape.set(true);
		fixture.detectChanges();
		expect(fixture.componentInstance.sheet().settings.closeOnEscape()).toBe(true);
	});
});

describe('BrnSheet', () => {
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

	it('opens on a trigger press as a labelled and described dialog [sheet-9, sheet-10, sheet-14, sheet-15]', async () => {
		const trigger = get('trigger');
		expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
		expect(trigger.getAttribute('aria-expanded')).toBe('false');
		expect(find('content')).toBeNull();

		await press(fixture, 'trigger');
		const content = get('content');
		expect(trigger.getAttribute('aria-expanded')).toBe('true');
		expect(trigger.getAttribute('aria-controls')).toBe(content.id);
		expect(content.getAttribute('role')).toBe('dialog');
		expect(content.getAttribute('aria-modal')).toBe('true');
		expect(content.getAttribute('aria-labelledby')).toBe(content.querySelector('h2')?.id);
		expect(content.getAttribute('aria-describedby')).toBe(content.querySelector('p')?.id);
		expect(host.opens).toEqual([true]);
	});

	it('marks the content with data-side, right unless told, and with the new side when it changes [sheet-2]', async () => {
		await press(fixture, 'trigger');
		expect(get('content').getAttribute('data-side')).toBe('right');
		for (const side of ['top', 'bottom', 'left', 'right'] as const) {
			host.side.set(side);
			await settle(fixture);
			expect(get('content').getAttribute('data-side')).toBe(side);
		}
	});

	it('stays closed when the open request is cancelled [sheet-12]', async () => {
		host.keep.set(true);
		await press(fixture, 'trigger');
		expect(find('content')).toBeNull();
		expect(host.reasons).toEqual(['trigger-press']);
		expect(host.opens).toEqual([]);
	});

	it('keeps its content mounted and hidden while closed with keepMounted [sheet-13]', async () => {
		host.keepMounted.set(true);
		await settle(fixture);
		const content = get('content');
		expect(content.hidden).toBe(true);
		expect(content.getAttribute('data-side')).toBe('right');

		await press(fixture, 'trigger');
		expect(get('content')).toBe(content);
		expect(content.hidden).toBe(false);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(get('content')).toBe(content);
		expect(content.hidden).toBe(true);
	});

	it('reports the reason of each change: a trigger press, then Escape [sheet-16]', async () => {
		await press(fixture, 'trigger');
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(host.reasons).toEqual(['trigger-press', 'escape-key']);
		expect(host.opens).toEqual([true, false]);
		expect(find('content')).toBeNull();
	});

	it('closes on a press on the backdrop [sheet-17]', async () => {
		await press(fixture, 'trigger');
		expect(backdrops()).toHaveLength(1);
		await userEvent.click(itemAt(backdrops(), 0, 'backdrops()'), { position: { x: 5, y: 400 } });
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(host.reasons).toEqual(['trigger-press', 'outside-press']);
	});

	it('stays open on a press outside with disablePointerDismissal [sheet-18]', async () => {
		host.disablePointerDismissal.set(true);
		await press(fixture, 'trigger');
		await userEvent.click(itemAt(backdrops(), 0, 'backdrops()'), { position: { x: 5, y: 400 } });
		await settle(fixture);
		expect(find('content')).not.toBeNull();
		expect(host.reasons).toEqual(['trigger-press']);
	});

	it('closes from its Close part, and not from a disabled one [sheet-21, sheet-22]', async () => {
		host.closeDisabled.set(true);
		await press(fixture, 'trigger');
		get('close').click();
		await settle(fixture);
		expect(find('content')).not.toBeNull();

		host.closeDisabled.set(false);
		await settle(fixture);
		await press(fixture, 'close');
		expect(find('content')).toBeNull();
		expect(host.reasons).toEqual(['trigger-press', 'close-press']);
	});

	it('makes the rest of the page inert and locks scrolling while open, and frees both when it closes [sheet-24]', async () => {
		await press(fixture, 'trigger');
		expect(get('outside').closest('[inert]')).not.toBeNull();
		expect(get('content').closest('[inert]')).toBeNull();
		expect(document.documentElement.style.overflow).toBe('hidden');

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(get('outside').closest('[inert]')).toBeNull();
		expect(document.documentElement.style.overflow).toBe('');
	});

	it('does not block the page when modal is false [sheet-25]', async () => {
		host.modal.set(false);
		await settle(fixture);
		await press(fixture, 'trigger');
		expect(get('content').getAttribute('aria-modal')).toBeNull();
		expect(get('outside').closest('[inert]')).toBeNull();
		expect(document.documentElement.style.overflow).toBe('');
		expect(backdrops()).toHaveLength(0);
	});

	it('moves focus to the first focusable element, keeps Tab inside and gives focus back to the trigger [sheet-26, sheet-27, sheet-28]', async () => {
		await press(fixture, 'trigger');
		expect(document.activeElement).toBe(get('first'));
		for (let presses = 0; presses < 5; presses++) {
			await userEvent.tab();
			expect(get('content').contains(document.activeElement)).toBe(true);
		}
		await userEvent.tab({ shift: true });
		expect(get('content').contains(document.activeElement)).toBe(true);

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(document.activeElement).toBe(get('trigger'));
	});

	describe('with a transition on its starting and ending style', () => {
		let style: HTMLStyleElement;

		beforeEach(() => {
			style = document.createElement('style');
			style.textContent = `
				.sheet { transition: transform ${EXIT_MS}ms linear, opacity ${EXIT_MS}ms linear !important; }
				.sheet[data-starting-style], .sheet[data-ending-style] { opacity: 0; }
				.sheet[data-side='right'][data-starting-style], .sheet[data-side='right'][data-ending-style] { transform: translateX(${START_OFFSET}px); }
				.sheet[data-side='left'][data-starting-style], .sheet[data-side='left'][data-ending-style] { transform: translateX(-${START_OFFSET}px); }
			`;
			document.head.append(style);
		});

		afterEach(() => {
			style.remove();
		});

		it('starts from its starting style, and reports the open as complete once the transition ends [sheet-32]', async () => {
			host.side.set('left');
			await settle(fixture);
			const startedAt: number[] = [];
			const observer = new MutationObserver(() => {
				const content = find('content');
				if (content?.hasAttribute('data-starting-style') !== true) return;
				expect(content.hasAttribute('data-open')).toBe(true);
				startedAt.push(new DOMMatrix(getComputedStyle(content).transform).m41);
			});
			observer.observe(document.body, { subtree: true, childList: true, attributes: true });
			await press(fixture, 'trigger');
			observer.disconnect();
			const content = get('content');
			expect(startedAt[0]).toBe(-START_OFFSET);
			expect(content.hasAttribute('data-starting-style')).toBe(false);
			expect(content.getAnimations().length).toBeGreaterThan(0);
			expect(host.completed).toEqual([]);

			await wait(EXIT_MS + 100);
			await settle(fixture);
			expect(new DOMMatrix(getComputedStyle(content).transform).m41).toBe(0);
			expect(host.completed).toEqual([true]);
		});

		it('waits for the exit transition before it is removed, then reports the close as complete [sheet-19, sheet-20, sheet-32]', async () => {
			await press(fixture, 'trigger');
			await wait(EXIT_MS + 100);
			await settle(fixture);
			expect(host.completed).toEqual([true]);

			await userEvent.keyboard('{Escape}');
			await settle(fixture);
			const content = get('content');
			expect(content.hasAttribute('data-closed')).toBe(true);
			expect(content.hasAttribute('data-open')).toBe(false);
			expect(content.hasAttribute('data-ending-style')).toBe(true);
			expect(content.getAttribute('data-side')).toBe('right');
			expect(content.getAnimations().length).toBeGreaterThan(0);
			expect(host.opens).toEqual([true, false]);
			expect(host.completed).toEqual([true]);

			await wait(EXIT_MS / 2);
			expect(content.isConnected).toBe(true);
			expect(new DOMMatrix(getComputedStyle(content).transform).m41).toBeGreaterThan(0);

			await wait(EXIT_MS);
			await settle(fixture);
			expect(find('content')).toBeNull();
			expect(host.completed).toEqual([true, false]);
			expect(document.activeElement).toBe(get('trigger'));
		});
	});
});

describe('BrnSheet with the open input', () => {
	it('opens and closes with the open input [sheet-11]', async () => {
		const fixture = TestBed.createComponent(ControlledHost);
		await settle(fixture);
		expect(find('content')).toBeNull();

		await press(fixture, 'open');
		expect(find('content')).not.toBeNull();

		fixture.componentInstance.open.set(false);
		await settle(fixture);
		expect(find('content')).toBeNull();

		fixture.componentInstance.open.set(true);
		await settle(fixture);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(fixture.componentInstance.open()).toBe(false);
		expect(find('content')).toBeNull();
		fixture.destroy();
	});
});

describe('BrnSheet with a side per trigger', () => {
	it('opens on the side the pressed trigger names in its payload [sheet-3]', async () => {
		const fixture = TestBed.createComponent(TriggerSideHost);
		await settle(fixture);
		await press(fixture, 'open-left');
		expect(get('content').getAttribute('data-side')).toBe('left');
		await press(fixture, 'close');
		expect(find('content')).toBeNull();

		await press(fixture, 'open-bottom');
		expect(get('content').getAttribute('data-side')).toBe('bottom');
		fixture.destroy();
	});
});

describe('BrnSheet nested', () => {
	let fixture: ComponentFixture<NestedHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(NestedHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('a nested sheet uses its own side, and Escape closes one sheet at a time [sheet-4, sheet-23]', async () => {
		await press(fixture, 'trigger');
		await press(fixture, 'open-inner');
		expect(get('outer').getAttribute('data-side')).toBe('left');
		expect(get('inner').getAttribute('data-side')).toBe('bottom');
		expect(get('inner').hasAttribute('data-nested')).toBe(true);
		expect(get('outer').hasAttribute('data-nested-dialog-open')).toBe(true);
		expect(get('outer').style.getPropertyValue('--nested-dialogs')).toBe('1');

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('inner')).toBeNull();
		expect(find('outer')).not.toBeNull();
		expect(get('outer').hasAttribute('data-nested-dialog-open')).toBe(false);
		expect(document.activeElement).toBe(get('open-inner'));

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('outer')).toBeNull();
		expect(document.activeElement).toBe(get('trigger'));
	});

	it('a dialog opened from a sheet is nested in it: the sheet counts it and stays open when the dialog closes [sheet-30]', async () => {
		await press(fixture, 'trigger');
		await press(fixture, 'open-dialog');
		expect(get('dialog').hasAttribute('data-nested')).toBe(true);
		expect(get('outer').style.getPropertyValue('--nested-dialogs')).toBe('1');
		expect(get('outer').closest('[inert]')).not.toBeNull();

		await press(fixture, 'close-dialog');
		expect(find('dialog')).toBeNull();
		expect(find('outer')).not.toBeNull();
		expect(get('outer').closest('[inert]')).toBeNull();
		expect(get('outer').style.getPropertyValue('--nested-dialogs')).toBe('0');
		expect(document.documentElement.style.overflow).toBe('hidden');
	});

	it('a sheet opened from a dialog is nested in it: the dialog counts it and stays open when the sheet closes [sheet-29]', async () => {
		await press(fixture, 'dialog-trigger');
		await press(fixture, 'open-sheet');
		expect(get('upper-sheet').hasAttribute('data-nested')).toBe(true);
		expect(get('upper-sheet').getAttribute('data-side')).toBe('right');
		expect(get('lower-dialog').hasAttribute('data-nested-dialog-open')).toBe(true);
		expect(get('lower-dialog').style.getPropertyValue('--nested-dialogs')).toBe('1');

		await press(fixture, 'close-sheet');
		expect(find('upper-sheet')).toBeNull();
		expect(find('lower-dialog')).not.toBeNull();
		expect(document.activeElement).toBe(get('open-sheet'));

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('lower-dialog')).toBeNull();
		expect(document.documentElement.style.overflow).toBe('');
	});
});

describe('BrnSheet parts', () => {
	it('takes the inputs of the dialog parts under the sheet names [sheet-33]', async () => {
		const fixture = TestBed.createComponent(PartsHost);
		await settle(fixture);
		const trigger = get('detached');
		expect(trigger.id).toBe('detached');
		expect(trigger.hasAttribute('disabled')).toBe(true);
		trigger.click();
		await settle(fixture);
		expect(find('content')).toBeNull();

		fixture.componentInstance.disabled.set(false);
		await settle(fixture);
		await press(fixture, 'detached');
		const content = get('content');
		expect(content.id).toBe('my-sheet');
		expect(trigger.getAttribute('aria-controls')).toBe('my-sheet');
		expect(content.getAttribute('aria-labelledby')).toBe('my-title');
		expect(content.getAttribute('aria-describedby')).toBe('elsewhere');

		fixture.componentInstance.handle.close();
		await settle(fixture);
		expect(find('content')).toBeNull();
		fixture.destroy();
	});

	it('names the sheet in the error of a part outside a sheet [sheet-33]', () => {
		expect(() => TestBed.createComponent(StrayHost)).toThrowError(/BrnSheet: .* brnSheet\b/);
	});
});
