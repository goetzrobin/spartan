import { ChangeDetectionStrategy, Component, ElementRef, type Type, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { userEvent } from 'vitest/browser';
import { HlmPopoverImports } from '../index';
import { HlmPopover } from './hlm-popover';

const body = `
	<button hlmPopoverTrigger data-testid="trigger">Open</button>
	<hlm-popover-content *hlmPopoverPortal="let ctx" data-testid="content">
		<button hlmPopoverClose>Close</button>
	</hlm-popover-content>
`;
const root = `side="top" #popover="hlmPopover" #bare (openChange)="opens.push($event)"`;

function host(template: string): Type<unknown> {
	@Component({ imports: [HlmPopoverImports], changeDetection: ChangeDetectionStrategy.OnPush, template })
	class Host {
		public readonly opens: boolean[] = [];
		public readonly byClass = viewChild.required(HlmPopover);
		public readonly byRef = viewChild.required('popover', { read: HlmPopover });
		public readonly bare = viewChild.required('bare', { read: ElementRef });
	}
	return Host;
}

const forms = [
	{ form: 'span', host: host(`<span hlmPopover ${root}>${body}</span>`), node: 'SPAN' },
	{ form: 'ng-container', host: host(`<ng-container hlmPopover ${root}>${body}</ng-container>`), node: '#comment' },
];

interface Host {
	opens: boolean[];
	byClass(): HlmPopover;
	byRef(): HlmPopover;
	bare(): ElementRef<Node>;
}

function get(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

describe.each(forms)('HlmPopover as $form', ({ host, node }) => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(host as Type<Host>);
		await settle(fixture);
	});

	afterEach(() => fixture.destroy());

	it('renders no root node of its own and sets no root data-slot', () => {
		expect((fixture.nativeElement as HTMLElement).querySelector('[data-slot="popover"]')).toBeNull();
		expect(fixture.componentInstance.bare().nativeElement.nodeName).toBe(node);
	});

	it('exposes the directive through exportAs and viewChild', () => {
		const popover = fixture.componentInstance.byClass();
		expect(popover).toBeInstanceOf(HlmPopover);
		expect(fixture.componentInstance.byRef()).toBe(popover);
	});

	it('opens on the trigger with its inputs and outputs, closes on Escape and returns focus', async () => {
		await userEvent.click(get('trigger') as HTMLElement);
		await settle(fixture);
		expect(fixture.componentInstance.byClass().popover.settings.side()).toBe('top');
		expect(get('content')?.getAttribute('data-slot')).toBe('popover-content');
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

it('does not match a <hlm-popover> element', () => {
	@Component({
		imports: [HlmPopoverImports],
		changeDetection: ChangeDetectionStrategy.OnPush,
		template: `
			<hlm-popover></hlm-popover>
		`,
	})
	class ElementHost {}
	const fixture = TestBed.createComponent(ElementHost);
	fixture.detectChanges();
	const element = fixture.debugElement.query(By.css('hlm-popover'));
	expect(element.injector.get(HlmPopover, null, { self: true })).toBeNull();
	fixture.destroy();
});
