import { ApplicationRef, ChangeDetectionStrategy, Component, type TemplateRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import {
	BrnDialogClose,
	BrnDialogDescription,
	BrnDialogService,
	BrnDialogTitle,
	injectBrnDialogContext,
	injectBrnDialogRef,
} from '../index';

@Component({
	imports: [BrnDialogTitle, BrnDialogDescription, BrnDialogClose],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<h2 brnDialogTitle>Pick a user</h2>
		<p brnDialogDescription>Click a name.</p>
		@for (user of _context.users; track user) {
			<button [attr.data-testid]="user" (click)="_ref.close(user)">{{ user }}</button>
		}
		<button brnDialogClose data-testid="cancel">Cancel</button>
		<button data-testid="context-close" (click)="_context.close('from context')">Done</button>
	`,
})
class PickUser {
	protected readonly _context = injectBrnDialogContext<{ users: string[] }>();
	protected readonly _ref = injectBrnDialogRef<string>();
}

@Component({
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="opener">Open</button>
		<ng-template #confirm let-context>
			<p data-testid="question">Delete {{ context.name }}?</p>
			<button data-testid="yes" (click)="context.close(true)">Yes</button>
		</ng-template>
	`,
})
class Page {
	public readonly confirm = viewChild.required<TemplateRef<unknown>>('confirm');
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`No element with test id ${id}`);
	return element;
}

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');

async function settled(): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, 0));
	await TestBed.inject(ApplicationRef).whenStable();
}

describe('BrnDialogService', () => {
	let service: BrnDialogService;
	const results: unknown[] = [];

	beforeEach(() => {
		service = TestBed.inject(BrnDialogService);
		results.length = 0;
		const style = document.createElement('style');
		style.dataset['testid'] = 'picker-style';
		style.textContent = '.picker { position: fixed; top: 100px; left: 100px; }';
		document.head.append(style);
	});

	afterEach(() => {
		document.querySelectorAll('[data-brn-dialog-host]').forEach((host) => host.remove());
		get('picker-style').remove();
	});

	const openPicker = () => {
		const ref = service.open<string, { users: string[] }>(PickUser, {
			context: { users: ['ada', 'grace'] },
			contentClass: 'picker',
		});
		ref.closed$.subscribe((result) => results.push(result));
		return ref;
	};

	it('opens the component in a modal dialog that its title and description label [ngdlg-4, ngdlg-32]', async () => {
		openPicker();
		await settled();

		const content = dialog();
		expect(content).not.toBeNull();
		expect(content?.getAttribute('aria-modal')).toBe('true');
		expect(content?.classList.contains('picker')).toBe(true);
		expect(document.getElementById(content?.getAttribute('aria-labelledby') ?? '')?.textContent).toBe('Pick a user');
		expect(document.getElementById(content?.getAttribute('aria-describedby') ?? '')?.textContent).toBe('Click a name.');
		expect(content?.contains(document.activeElement)).toBe(true);
	});

	it('gives the component its context and hands the result to closed$ [ngdlg-14, ngdlg-47, ngdlg-48]', async () => {
		openPicker();
		await settled();

		await userEvent.click(get('grace'));
		await settled();

		expect(results).toEqual(['grace']);
		expect(dialog()).toBeNull();
		expect(document.querySelector('[data-brn-dialog-host]')).toBeNull();
	});

	it('closes with a result through the close function on the context [ngdlg-15]', async () => {
		openPicker();
		await settled();

		await userEvent.click(get('context-close'));
		await settled();

		expect(results).toEqual(['from context']);
	});

	it('closes with no result on Escape, on the close part and from the ref [dlg-109, ngdlg-25]', async () => {
		openPicker();
		await settled();
		await userEvent.keyboard('{Escape}');
		await settled();

		openPicker();
		await settled();
		await userEvent.click(get('cancel'));
		await settled();

		const ref = openPicker();
		await settled();
		ref.close();
		await settled();

		expect(results).toEqual([undefined, undefined, undefined]);
		expect(dialog()).toBeNull();
	});

	it('closes a dialog on Escape and marks the event as handled [old-dlg-9]', async () => {
		const ref = openPicker();
		await settled();
		const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });

		(document.activeElement ?? document.body).dispatchEvent(escape);
		await settled();

		expect(escape.defaultPrevented).toBe(true);
		expect(ref.open()).toBe(false);
		expect(results).toEqual([undefined]);
	});

	it('gives focus back to the element that had it before the dialog opened [dlg-174]', async () => {
		const fixture = TestBed.createComponent(Page);
		await fixture.whenStable();
		get('opener').focus();

		openPicker();
		await settled();
		expect(document.activeElement).not.toBe(get('opener'));
		await userEvent.keyboard('{Escape}');
		await settled();

		expect(document.activeElement).toBe(get('opener'));
	});

	it('opens a template with the context as its implicit value [ngdlg-15]', async () => {
		const fixture = TestBed.createComponent(Page);
		await fixture.whenStable();

		const ref = service.open<boolean, { name: string }>(fixture.componentInstance.confirm(), {
			context: { name: 'report.pdf' },
			contentClass: 'picker',
		});
		ref.closed$.subscribe((result) => results.push(result));
		await settled();
		expect(get('question').textContent).toBe('Delete report.pdf?');

		await userEvent.click(get('yes'));
		await settled();
		expect(results).toEqual([true]);
	});

	it('opens a second dialog over the first and closes them one at a time [dlg-37]', async () => {
		openPicker();
		await settled();
		const second = service.open(PickUser, { context: { users: ['linus'] }, contentClass: 'picker' });
		await settled();
		expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(2);

		await userEvent.keyboard('{Escape}');
		await settled();
		expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1);
		expect(second.open()).toBe(false);
		expect(results).toEqual([]);

		await userEvent.keyboard('{Escape}');
		await settled();
		expect(results).toEqual([undefined]);
	});
});
