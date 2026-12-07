import { ChangeDetectionStrategy, Component, ElementRef, type Type, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnDialogState } from '@spartan-ng/brain/dialog';
import { userEvent } from 'vitest/browser';
import { HlmAlertDialogImports } from '../../index';
import { HlmAlertDialog } from '../hlm-alert-dialog';

const body = `
	<button hlmAlertDialogTrigger data-testid="trigger">Open</button>
	<hlm-alert-dialog-content *hlmAlertDialogPortal data-testid="content">
		<h2 hlmAlertDialogTitle>Edit profile</h2>
		<input data-testid="name" />
	</hlm-alert-dialog-content>
`;
const root = `closeOnOutsidePointerEvents (stateChanged)="states.push($event)" #root="hlmAlertDialog" #bare`;

function host(template: string): Type<unknown> {
	@Component({ imports: [HlmAlertDialogImports], changeDetection: ChangeDetectionStrategy.OnPush, template })
	class Host {
		public readonly states: BrnDialogState[] = [];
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
	states: BrnDialogState[];
	byClass(): HlmAlertDialog;
	byRef(): HlmAlertDialog;
	bare(): ElementRef<Node>;
}

function get(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function backdrop(): HTMLElement | null {
	return document.querySelector<HTMLElement>('.cdk-overlay-backdrop');
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		await new Promise<void>((resolve) => setTimeout(resolve, 20));
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function closed(fixture: ComponentFixture<unknown>): Promise<void> {
	await expect
		.poll(async () => {
			await settle(fixture);
			return get('content');
		})
		.toBeNull();
}

describe.each(forms)('HlmAlertDialog as $form', ({ form, host, node }) => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(host as Type<Host>);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
		document.querySelectorAll('.cdk-overlay-container').forEach((element) => element.remove());
	});

	it('renders a root node only in the element form, and no overlay element inside it', () => {
		const rendered = fixture.componentInstance.bare().nativeElement;
		expect(rendered.nodeName).toBe(node);
		expect((fixture.nativeElement as HTMLElement).querySelector('hlm-alert-dialog-overlay')).toBeNull();
		expect(form === 'element' ? (rendered as HTMLElement).firstElementChild : null).toBe(
			form === 'element' ? get('trigger') : null,
		);
	});

	it('exposes the directive through exportAs and viewChild', () => {
		expect(fixture.componentInstance.byClass()).toBeInstanceOf(HlmAlertDialog);
		expect(fixture.componentInstance.byRef()).toBe(fixture.componentInstance.byClass());
	});

	it('opens on the trigger with the overlay class and its inputs, closes on Escape and returns focus', async () => {
		await userEvent.click(get('trigger') as HTMLElement);
		await settle(fixture);
		expect(get('content')).not.toBeNull();
		expect(backdrop()?.classList.contains('spartan-alert-dialog-overlay')).toBe(true);
		expect(document.querySelector('[role="alertdialog"]')).not.toBeNull();
		expect(fixture.componentInstance.states).toEqual(['open']);

		await userEvent.keyboard('{Escape}');
		await closed(fixture);
		expect(fixture.componentInstance.states).toEqual(['open', 'closed']);
		expect(document.activeElement).toBe(get('trigger'));
	});

	it('closes on a backdrop click', async () => {
		await userEvent.click(get('trigger') as HTMLElement);
		await settle(fixture);
		expect(get('content')).not.toBeNull();

		const shade = backdrop() as HTMLElement;
		await Promise.all(shade.getAnimations({ subtree: true }).map((animation) => animation.finished));
		await userEvent.click(shade, { position: { x: shade.clientWidth - 2, y: 2 } });
		await closed(fixture);
		expect(fixture.componentInstance.states).toEqual(['open', 'closed']);
	});
});
