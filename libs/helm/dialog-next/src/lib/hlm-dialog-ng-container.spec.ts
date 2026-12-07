import { ChangeDetectionStrategy, Component, ElementRef, type Type, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { HlmDialogImports } from '../index';
import { HlmDialog } from './hlm-dialog';

const body = `
	<button hlmDialogTrigger data-testid="trigger">Edit profile</button>
	<hlm-dialog-content *hlmDialogPortal data-testid="content">
		<h2 hlmDialogTitle>Edit profile</h2>
		<input data-testid="name" />
	</hlm-dialog-content>
`;
const root = `dialogRole="alertdialog" (openChange)="opens.push($event)" #root="hlmDialog" #bare`;

function host(template: string): Type<unknown> {
	@Component({ imports: [HlmDialogImports], changeDetection: ChangeDetectionStrategy.OnPush, template })
	class Host {
		public readonly opens: boolean[] = [];
		public readonly byClass = viewChild.required(HlmDialog);
		public readonly byRef = viewChild.required('root', { read: HlmDialog });
		public readonly bare = viewChild.required('bare', { read: ElementRef });
	}
	return Host;
}

const forms = [
	{ form: 'element', host: host(`<hlm-dialog ${root}>${body}</hlm-dialog>`), node: 'HLM-DIALOG' },
	{ form: 'ng-container', host: host(`<ng-container hlmDialog ${root}>${body}</ng-container>`), node: '#comment' },
];

interface Host {
	opens: boolean[];
	byClass(): HlmDialog;
	byRef(): HlmDialog;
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

describe.each(forms)('HlmDialog as $form', ({ form, host, node }) => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(host as Type<Host>);
		await settle(fixture);
	});

	afterEach(() => fixture.destroy());

	it('renders a root node only in the element form', () => {
		const slot = (fixture.nativeElement as HTMLElement).querySelector('[data-slot="dialog"]');
		expect(slot === null).toBe(form === 'ng-container');
		expect(fixture.componentInstance.bare().nativeElement.nodeName).toBe(node);
	});

	it('exposes the directive through exportAs and viewChild', () => {
		expect(fixture.componentInstance.byClass()).toBeInstanceOf(HlmDialog);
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

	it('closes on a press outside', async () => {
		await userEvent.click(get('trigger') as HTMLElement);
		await settle(fixture);
		expect(get('content')).not.toBeNull();

		await userEvent.click(document.body, { position: { x: 1, y: 1 } });
		await settle(fixture);
		expect(get('content')).toBeNull();
		expect(fixture.componentInstance.opens).toEqual([true, false]);
	});
});
