import { ChangeDetectionStrategy, Component, ElementRef, type Type, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { HlmAlertDialogImports } from '../index';
import { HlmAlertDialog } from './hlm-alert-dialog';

const body = `
	<button hlmAlertDialogTrigger data-testid="trigger">Delete account</button>
	<hlm-alert-dialog-content *hlmAlertDialogPortal data-testid="content">
		<h2 hlmAlertDialogTitle>Are you sure?</h2>
		<button hlmAlertDialogCancel data-testid="cancel">Cancel</button>
	</hlm-alert-dialog-content>
`;
const root = `(openChange)="opens.push($event)" #root="hlmAlertDialog" #bare`;

function host(template: string): Type<unknown> {
	@Component({ imports: [HlmAlertDialogImports], changeDetection: ChangeDetectionStrategy.OnPush, template })
	class Host {
		public readonly opens: boolean[] = [];
		public readonly byClass = viewChild.required(HlmAlertDialog);
		public readonly byRef = viewChild.required('root', { read: HlmAlertDialog });
		public readonly bare = viewChild.required('bare', { read: ElementRef });
	}
	return Host;
}

const forms = [
	{ form: 'element', host: host(`<hlm-alert-dialog ${root}>${body}</hlm-alert-dialog>`), node: 'HLM-ALERT-DIALOG' },
	{ form: 'ng-container', host: host(`<ng-container hlmAlertDialog ${root}>${body}</ng-container>`), node: '#comment' },
];

interface Host {
	opens: boolean[];
	byClass(): HlmAlertDialog;
	byRef(): HlmAlertDialog;
	bare(): ElementRef<Node>;
}

function get(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	await new Promise<void>((resolve) => setTimeout(resolve, 20));
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

describe.each(forms)('HlmAlertDialog as $form', ({ form, host, node }) => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(host as Type<Host>);
		await settle(fixture);
	});

	afterEach(() => fixture.destroy());

	it('renders a root node only in the element form', () => {
		const slot = (fixture.nativeElement as HTMLElement).querySelector('[data-slot="alert-dialog"]');
		expect(slot === null).toBe(form === 'ng-container');
		expect(fixture.componentInstance.bare().nativeElement.nodeName).toBe(node);
	});

	it('exposes the directive through exportAs and viewChild', () => {
		expect(fixture.componentInstance.byClass()).toBeInstanceOf(HlmAlertDialog);
		expect(fixture.componentInstance.byRef()).toBe(fixture.componentInstance.byClass());
	});

	it('opens on the trigger with its inputs and outputs, closes on Escape and returns focus', async () => {
		await userEvent.click(get('trigger') as HTMLElement);
		await settle(fixture);
		expect(get('content')).not.toBeNull();
		expect(get('content')?.getAttribute('role')).toBe('alertdialog');
		expect(fixture.componentInstance.opens).toEqual([true]);

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(get('content')).toBeNull();
		expect(fixture.componentInstance.opens).toEqual([true, false]);
		expect(document.activeElement).toBe(get('trigger'));
	});
});
