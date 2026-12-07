import { ChangeDetectionStrategy, Component, ElementRef, type Type, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { HlmTooltipImports } from '../index';
import { HlmTooltip } from './hlm-tooltip';

const body = `
	<button hlmTooltipTrigger [delay]="0" [closeDelay]="0" data-testid="trigger">Save</button>
	<hlm-tooltip-content *hlmTooltipPortal data-testid="content">Save the file</hlm-tooltip-content>
`;
const root = `(openChange)="opens.push($event)" #root="hlmTooltip" #bare`;

function host(template: string): Type<unknown> {
	@Component({ imports: [HlmTooltipImports], changeDetection: ChangeDetectionStrategy.OnPush, template })
	class Host {
		public readonly opens: boolean[] = [];
		public readonly byClass = viewChild.required(HlmTooltip);
		public readonly byRef = viewChild.required('root', { read: HlmTooltip });
		public readonly bare = viewChild.required('bare', { read: ElementRef });
	}
	return Host;
}

const forms = [
	{ form: 'element', host: host(`<hlm-tooltip ${root}>${body}</hlm-tooltip>`), node: 'HLM-TOOLTIP' },
	{ form: 'ng-container', host: host(`<ng-container hlmTooltip ${root}>${body}</ng-container>`), node: '#comment' },
];

interface Host {
	opens: boolean[];
	byClass(): HlmTooltip;
	byRef(): HlmTooltip;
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

describe.each(forms)('HlmTooltip as $form', ({ form, host, node }) => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(host as Type<Host>);
		await settle(fixture);
	});

	afterEach(() => fixture.destroy());

	it('renders a root node only in the element form', () => {
		const slot = (fixture.nativeElement as HTMLElement).querySelector('[data-slot="tooltip"]');
		expect(slot === null).toBe(form === 'ng-container');
		expect(fixture.componentInstance.bare().nativeElement.nodeName).toBe(node);
	});

	it('exposes the directive through exportAs and viewChild', () => {
		expect(fixture.componentInstance.byClass()).toBeInstanceOf(HlmTooltip);
		expect(fixture.componentInstance.byRef()).toBe(fixture.componentInstance.byClass());
	});

	it('opens on hover with its inputs and outputs and closes when the pointer leaves', async () => {
		await userEvent.hover(get('trigger') as HTMLElement);
		await settle(fixture);
		expect(get('content')).not.toBeNull();
		expect(get('content')?.getAttribute('role')).toBe('tooltip');
		expect(fixture.componentInstance.opens).toEqual([true]);

		await userEvent.unhover(get('trigger') as HTMLElement);
		await new Promise<void>((resolve) => setTimeout(resolve, 400));
		await settle(fixture);
		expect(get('content')).toBeNull();
		expect(fixture.componentInstance.opens).toEqual([true, false]);
	});
});
