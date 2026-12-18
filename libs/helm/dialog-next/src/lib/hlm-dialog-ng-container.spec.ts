import { ChangeDetectionStrategy, Component, ElementRef, type Type, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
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
	{ form: 'span', host: host(`<span hlmDialog ${root}>${body}</span>`), node: 'SPAN' },
	{ form: 'ng-container', host: host(`<ng-container hlmDialog ${root}>${body}</ng-container>`), node: '#comment' },
	{ form: 'element', host: host(`<hlm-dialog ${root}>${body}</hlm-dialog>`), node: 'HLM-DIALOG' },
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

describe.each(forms)('HlmDialog as $form', ({ host, node }) => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(host as Type<Host>);
		await settle(fixture);
	});

	afterEach(() => fixture.destroy());

	it('renders no root node of its own and sets no root data-slot', () => {
		expect((fixture.nativeElement as HTMLElement).querySelector('[data-slot="dialog"]')).toBeNull();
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

it('matches a <hlm-dialog> element', () => {
	@Component({
		imports: [HlmDialogImports],
		changeDetection: ChangeDetectionStrategy.OnPush,
		template: `
			<hlm-dialog></hlm-dialog>
		`,
	})
	class ElementHost {}
	const fixture = TestBed.createComponent(ElementHost);
	fixture.detectChanges();
	const element = fixture.debugElement.query(By.css('hlm-dialog'));
	expect(element.injector.get(HlmDialog, null, { self: true })).toBeInstanceOf(HlmDialog);
	fixture.destroy();
});

it('adds one element for <hlm-dialog> and none for an ng-container', () => {
	const childrenOf = (template: string) => {
		const fixture = TestBed.createComponent(host(template));
		fixture.detectChanges();
		const children = Array.from((fixture.nativeElement as HTMLElement).children, (child) => child.localName);
		fixture.destroy();
		return children;
	};
	expect(childrenOf(`<ng-container hlmDialog ${root}><button>One</button><button>Two</button></ng-container>`)).toEqual(
		['button', 'button'],
	);
	expect(childrenOf(`<hlm-dialog ${root}><button>One</button><button>Two</button></hlm-dialog>`)).toEqual([
		'hlm-dialog',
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
	expect(gapOf(`<ng-container hlmDialog ${root}>${children}</ng-container>`)).toBe(40);
	expect(gapOf(`<hlm-dialog ${root}>${children}</hlm-dialog>`)).toBe(0);
});
