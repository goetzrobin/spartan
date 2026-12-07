import { ChangeDetectionStrategy, Component, ElementRef, type Type, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnDialogState } from '@spartan-ng/brain/dialog';
import { userEvent } from 'vitest/browser';
import { HlmDialogImports } from '../index';
import { HlmDialog } from './hlm-dialog';

const body = `
	<button hlmDialogTrigger data-testid="trigger">Open</button>
	<hlm-dialog-content *hlmDialogPortal data-testid="content">
		<h2 hlmDialogTitle>Edit profile</h2>
		<input data-testid="name" />
	</hlm-dialog-content>
`;
const root = `role="alertdialog" (stateChanged)="states.push($event)" #root="hlmDialog" #bare`;

function host(template: string): Type<unknown> {
	@Component({ imports: [HlmDialogImports], changeDetection: ChangeDetectionStrategy.OnPush, template })
	class Host {
		public readonly states: BrnDialogState[] = [];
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
	states: BrnDialogState[];
	byClass(): HlmDialog;
	byRef(): HlmDialog;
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

describe.each(forms)('HlmDialog as $form', ({ form, host, node }) => {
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
		expect((fixture.nativeElement as HTMLElement).querySelector('hlm-dialog-overlay')).toBeNull();
		expect(form === 'element' ? (rendered as HTMLElement).firstElementChild : null).toBe(
			form === 'element' ? get('trigger') : null,
		);
	});

	it('exposes the directive through exportAs and viewChild', () => {
		expect(fixture.componentInstance.byClass()).toBeInstanceOf(HlmDialog);
		expect(fixture.componentInstance.byRef()).toBe(fixture.componentInstance.byClass());
	});

	it('opens on the trigger with the overlay class and its inputs, closes on Escape and returns focus', async () => {
		await userEvent.click(get('trigger') as HTMLElement);
		await settle(fixture);
		expect(get('content')).not.toBeNull();
		expect(backdrop()?.classList.contains('spartan-dialog-overlay')).toBe(true);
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

describe('HlmDialog with an overlay written inside it', () => {
	@Component({
		imports: [HlmDialogImports],
		changeDetection: ChangeDetectionStrategy.OnPush,
		template: `
			<ng-container hlmDialog>
				<hlm-dialog-overlay class="custom-shade" />
				<button hlmDialogTrigger data-testid="trigger">Open</button>
				<hlm-dialog-content *hlmDialogPortal data-testid="content">
					<h2 hlmDialogTitle>Edit profile</h2>
				</hlm-dialog-content>
			</ng-container>
		`,
	})
	class Host {}

	afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((element) => element.remove()));

	it('takes the backdrop class from the overlay written by hand', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		await userEvent.click(get('trigger') as HTMLElement);
		await settle(fixture);
		expect(backdrop()?.classList.contains('custom-shade')).toBe(true);
		fixture.destroy();
	});
});
