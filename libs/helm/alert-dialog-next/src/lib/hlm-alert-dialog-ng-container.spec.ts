import { ChangeDetectionStrategy, Component, ElementRef, type Type, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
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
	{ form: 'span', host: host(`<span hlmAlertDialog ${root}>${body}</span>`), node: 'SPAN' },
	{ form: 'ng-container', host: host(`<ng-container hlmAlertDialog ${root}>${body}</ng-container>`), node: '#comment' },
	{ form: 'element', host: host(`<hlm-alert-dialog ${root}>${body}</hlm-alert-dialog>`), node: 'HLM-ALERT-DIALOG' },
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

describe.each(forms)('HlmAlertDialog as $form', ({ host, node }) => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(host as Type<Host>);
		await settle(fixture);
	});

	afterEach(() => fixture.destroy());

	it('renders no root node of its own and sets no root data-slot', () => {
		expect((fixture.nativeElement as HTMLElement).querySelector('[data-slot="alert-dialog"]')).toBeNull();
		expect(fixture.componentInstance.bare().nativeElement.nodeName).toBe(node);
	});

	it('exposes the directive through exportAs and viewChild', () => {
		expect(fixture.componentInstance.byClass()).toBeInstanceOf(HlmAlertDialog);
		expect(fixture.componentInstance.byRef()).toBe(fixture.componentInstance.byClass());
	});

	it('opens on the trigger with its outputs, closes on Escape and returns focus', async () => {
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

it('matches a <hlm-alert-dialog> element', () => {
	@Component({
		imports: [HlmAlertDialogImports],
		changeDetection: ChangeDetectionStrategy.OnPush,
		template: `
			<hlm-alert-dialog></hlm-alert-dialog>
		`,
	})
	class ElementHost {}
	const fixture = TestBed.createComponent(ElementHost);
	fixture.detectChanges();
	const element = fixture.debugElement.query(By.css('hlm-alert-dialog'));
	expect(element.injector.get(HlmAlertDialog, null, { self: true })).toBeInstanceOf(HlmAlertDialog);
	fixture.destroy();
});

it('adds one element for <hlm-alert-dialog> and none for an ng-container', () => {
	const childrenOf = (template: string) => {
		const fixture = TestBed.createComponent(host(template));
		fixture.detectChanges();
		const children = Array.from((fixture.nativeElement as HTMLElement).children, (child) => child.localName);
		fixture.destroy();
		return children;
	};
	expect(
		childrenOf(`<ng-container hlmAlertDialog ${root}><button>One</button><button>Two</button></ng-container>`),
	).toEqual(['button', 'button']);
	expect(childrenOf(`<hlm-alert-dialog ${root}><button>One</button><button>Two</button></hlm-alert-dialog>`)).toEqual([
		'hlm-alert-dialog',
	]);
});

it('makes two flex items of two children only without the element', () => {
	const gapOf = (template: string) => {
		const fixture = TestBed.createComponent(host(`<div style="display: flex; gap: 40px">${template}</div>`));
		fixture.detectChanges();
		const [one, two] = fixture.debugElement
			.queryAll(By.css('button'))
			.map((button) => (button.nativeElement as HTMLElement).getBoundingClientRect());
		const gap = Number(two?.left) - Number(one?.right);
		fixture.destroy();
		return gap;
	};
	const children = '<button>One</button><button>Two</button>';
	expect(gapOf(`<ng-container hlmAlertDialog ${root}>${children}</ng-container>`)).toBe(40);
	expect(gapOf(`<hlm-alert-dialog ${root}>${children}</hlm-alert-dialog>`)).toBe(0);
});
