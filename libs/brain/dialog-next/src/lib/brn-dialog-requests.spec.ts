import { ChangeDetectionStrategy, Component, Directive, type OnInit, input, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { itemAt } from '@spartan-ng/brain/testing';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports } from '../index';
import { backdrops, find, get, settle, wait } from './brn-dialog-testing';

@Component({
	selector: 'brn-test-self-focus',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input data-testid="self-focused" />
	`,
})
class SelfFocus implements OnInit {
	ngOnInit(): void {
		queueMicrotask(() => {
			get('self-focused').focus();
		});
	}
}

@Directive({ selector: '[brnTestAutofocus]', host: { '[attr.autofocus]': 'brnTestAutofocus() ? "" : null' } })
class Autofocus {
	public readonly brnTestAutofocus = input(false);
}

@Component({
	imports: [BrnDialogImports, SelfFocus, Autofocus],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="outside">Outside</button>
		<div
			brnDialog
			[modal]="modal()"
			[keepMounted]="keepMounted()"
			(openChangeDetails)="
				requests.push($event.open + ':' + $event.reason); refuse().includes($event.reason) && $event.cancel()
			"
			(openChangeComplete)="completed.push($event)"
		>
			<button brnDialogTrigger data-testid="trigger">Open</button>
			<div
				brnDialogContent
				*brnDialogPortal
				data-testid="content"
				[class]="contentClass()"
				style="position: fixed; top: 100px; left: 100px; width: 200px"
			>
				<h2 brnDialogTitle>Title</h2>
				<p brnDialogDescription>Description</p>
				@if (fields()) {
					<input data-testid="first" />
					<input data-testid="autofocused" [brnTestAutofocus]="autofocus()" />
					<button brnDialogClose data-testid="close">Close</button>
				}
				@if (selfFocus()) {
					<brn-test-self-focus />
				}
				@if (shadow()) {
					<div data-testid="shadow-host"></div>
				}
			</div>
		</div>
		<div brnDialog>
			<button brnDialogTrigger data-testid="other-trigger">Open other</button>
			<div brnDialogContent *brnDialogPortal data-testid="other-content" style="position: fixed; top: 10px; left: 10px">
				<h2 brnDialogTitle>Other</h2>
				<p brnDialogDescription>Other description</p>
				<button brnDialogClose data-testid="other-close">Close</button>
			</div>
		</div>
	`,
})
class Host {
	public readonly modal = signal<boolean | 'trap-focus'>(true);
	public readonly keepMounted = signal(false);
	public readonly refuse = signal<string[]>([]);
	public readonly contentClass = signal('');
	public readonly fields = signal(true);
	public readonly autofocus = signal(false);
	public readonly selfFocus = signal(false);
	public readonly shadow = signal(false);
	public readonly requests: string[] = [];
	public readonly completed: boolean[] = [];
}

describe('BrnDialog open and close requests', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;
	let style: HTMLStyleElement;

	beforeEach(async () => {
		style = document.createElement('style');
		style.textContent = `
			.slow[data-open] { animation: brn-test-in 200ms linear !important; }
			.slow[data-closed] { animation: brn-test-out 200ms linear !important; }
			@keyframes brn-test-in { from { opacity: 0; } to { opacity: 1; } }
			@keyframes brn-test-out { from { opacity: 1; } to { opacity: 0; } }
		`;
		document.head.append(style);
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
		style.remove();
	});

	async function open(): Promise<void> {
		await userEvent.click(get('trigger'));
		await settle(fixture);
	}

	const isOpen = () => find('content')?.hasAttribute('data-open') === true;

	it('mounts a kept dialog hidden before its first open [dlg-88]', async () => {
		fixture.destroy();
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		host.keepMounted.set(true);
		await settle(fixture);
		expect(get('content').hidden).toBe(true);
		expect(get('content').hasAttribute('data-closed')).toBe(true);
	});

	it('has no content in the page before its first open without keepMounted [dlg-89]', async () => {
		expect(find('content')).toBeNull();

		await open();
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('content')).toBeNull();
	});

	it('reports nothing when the Close part of a closed, kept dialog is clicked [dlg-110]', async () => {
		host.keepMounted.set(true);
		await open();
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		host.requests.length = 0;

		get('close').click();
		await settle(fixture);
		expect(host.requests).toEqual([]);
		expect(get('content').hidden).toBe(true);
	});

	it('stays closed when the open request is cancelled, and the trigger is not marked open [dlg-128]', async () => {
		host.refuse.set(['trigger-press']);
		await open();
		expect(find('content')).toBeNull();
		expect(get('trigger').hasAttribute('data-popup-open')).toBe(false);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
		expect(host.requests).toEqual(['true:trigger-press']);
	});

	it('stays open when a close request from a press outside is cancelled [ngdlg-28]', async () => {
		host.refuse.set(['outside-press']);
		await open();
		await userEvent.click(itemAt(backdrops(), 0, 'backdrops()'));
		await settle(fixture);
		expect(isOpen()).toBe(true);
		expect(host.requests).toEqual(['true:trigger-press', 'false:outside-press']);
	});

	it('does not close on a press of the right mouse button on the backdrop [dlg-10]', async () => {
		await open();
		await userEvent.click(itemAt(backdrops(), 0, 'backdrops()'), { button: 'right' });
		await settle(fixture);
		expect(isOpen()).toBe(true);
		expect(host.requests).toEqual(['true:trigger-press']);
	});

	it('closes with the reason outside-press on a click whose target is the document [dlg-18]', async () => {
		await open();
		document.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(host.requests).toEqual(['true:trigger-press', 'false:outside-press']);
	});

	it.each([false, 'trap-focus'] as const)(
		'with modal %s and so no backdrop, a touch tap outside closes it [dlg-42, dlg-43]',
		async (modal) => {
			host.modal.set(modal);
			await open();
			expect(backdrops()).toHaveLength(0);
			const page = document.documentElement;
			page.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', button: 0 }));
			page.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', button: 0 }));
			page.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
			await settle(fixture);
			expect(find('content')).toBeNull();
			expect(host.requests.at(-1)).toBe('false:outside-press');
		},
	);

	it('reports one completed change, the close, when it is dismissed during its enter animation [dlg-35]', async () => {
		host.contentClass.set('slow');
		await userEvent.click(get('trigger'));
		fixture.detectChanges();
		await wait(50);
		expect(host.completed).toEqual([]);
		itemAt(backdrops(), 0, 'backdrops()').click();
		await wait(400);
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(host.completed).toEqual([false]);
	});

	it('marks the trigger closed as soon as the close starts, while the content is still animating out [ngdlg-128, old-dlg-11]', async () => {
		host.contentClass.set('slow');
		await open();
		await wait(250);
		get('close').click();
		fixture.detectChanges();
		await wait(50);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
		expect(get('content').hasAttribute('data-ending-style')).toBe(true);
		await wait(300);
		await settle(fixture);
		expect(find('content')).toBeNull();
	});

	it('has a backdrop with the role presentation [dlg-102]', async () => {
		await open();
		expect(itemAt(backdrops(), 0, 'backdrops()').getAttribute('role')).toBe('presentation');
	});

	it('gives the content tabindex -1 [ngdlg-5, old-dlg-21, old-dlg-26]', async () => {
		await open();
		expect(get('content').getAttribute('tabindex')).toBe('-1');
	});

	it('focuses the element with the autofocus attribute [ngdlg-34]', async () => {
		host.autofocus.set(true);
		await open();
		expect(document.activeElement).toBe(get('autofocused'));
	});

	it('focuses the content itself, not a field, after a touch press on the trigger [dlg-91]', async () => {
		const trigger = get('trigger');
		trigger.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', button: 0 }));
		trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await settle(fixture);
		expect(document.activeElement).toBe(get('content'));
	});

	it('leaves focus on a control that focused itself when it was created [ngdlg-80]', async () => {
		host.selfFocus.set(true);
		await open();
		expect(document.activeElement).toBe(get('self-focused'));
	});

	it('keeps Tab and Shift+Tab inside a trap-focus dialog that has nothing to tab to [dlg-57]', async () => {
		host.modal.set('trap-focus');
		host.fields.set(false);
		await open();
		expect(document.activeElement).toBe(get('content'));
		await userEvent.keyboard('{Tab}');
		expect(document.activeElement).toBe(get('content'));
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		expect(document.activeElement).toBe(get('content'));
	});

	it('gives focus back to a field in shadow content after a backdrop press that did not close it [ngdlg-150]', async () => {
		host.shadow.set(true);
		host.refuse.set(['outside-press']);
		await open();
		const root = get('shadow-host').attachShadow({ mode: 'open' });
		const field = document.createElement('input');
		root.append(field);
		field.focus();
		expect(root.activeElement).toBe(field);

		await userEvent.click(itemAt(backdrops(), 0, 'backdrops()'));
		await wait(50);
		expect(isOpen()).toBe(true);
		expect(root.activeElement).toBe(field);
		expect(document.activeElement).toBe(get('shadow-host'));
	});

	it('gives every dialog, title and description its own id [ngdlg-10, ngdlg-11, ngdlg-12]', async () => {
		await open();
		const first = get('content');
		const ids = [first.id, first.getAttribute('aria-labelledby'), first.getAttribute('aria-describedby')];
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		await userEvent.click(get('other-trigger'));
		await settle(fixture);
		const second = get('other-content');
		ids.push(second.id, second.getAttribute('aria-labelledby'), second.getAttribute('aria-describedby'));
		expect(ids.every((id) => typeof id === 'string' && id.length > 0)).toBe(true);
		expect(new Set(ids).size).toBe(6);
	});
});

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog [open]="open" defaultOpen>
			<div brnDialogContent *brnDialogPortal data-testid="both-content"></div>
		</div>
	`,
})
class BothHost {
	public open = false;
}

describe('BrnDialog with open and defaultOpen', () => {
	it.each([false, true])('ignores defaultOpen when [open]=%s is set [dlg-125, dlg-126]', async (open) => {
		const fixture = TestBed.createComponent(BothHost);
		fixture.componentInstance.open = open;
		fixture.detectChanges();
		await fixture.whenStable();
		fixture.detectChanges();
		expect(document.querySelector('[data-testid="both-content"]') !== null).toBe(open);
		await userEvent.keyboard('{Escape}');
		fixture.detectChanges();
		await fixture.whenStable();
		expect(document.querySelector('[data-testid="both-content"]') !== null).toBe(open);
		fixture.destroy();
	});
});
