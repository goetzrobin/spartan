import { ChangeDetectionStrategy, Component, ElementRef, type Type, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { userEvent } from 'vitest/browser';
import { HlmHoverCardImports } from '../index';
import { HlmHoverCard } from './hlm-hover-card';

const body = `
	<a hlmHoverCardTrigger href="#profile" [delay]="0" [closeDelay]="0" data-testid="trigger">&#64;spartan</a>
	<hlm-hover-card-content *hlmHoverCardPortal data-testid="content">The Angular UI library</hlm-hover-card-content>
`;
const root = `(openChange)="opens.push($event)" #root="hlmHoverCard" #bare`;

function host(template: string): Type<unknown> {
	@Component({ imports: [HlmHoverCardImports], changeDetection: ChangeDetectionStrategy.OnPush, template })
	class Host {
		public readonly opens: boolean[] = [];
		public readonly byClass = viewChild.required(HlmHoverCard);
		public readonly byRef = viewChild.required('root', { read: HlmHoverCard });
		public readonly bare = viewChild.required('bare', { read: ElementRef });
	}
	return Host;
}

const forms = [
	{ form: 'span', host: host(`<span hlmHoverCard ${root}>${body}</span>`), node: 'SPAN' },
	{ form: 'ng-container', host: host(`<ng-container hlmHoverCard ${root}>${body}</ng-container>`), node: '#comment' },
];

interface Host {
	opens: boolean[];
	byClass(): HlmHoverCard;
	byRef(): HlmHoverCard;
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

describe.each(forms)('HlmHoverCard as $form', ({ host, node }) => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(host as Type<Host>);
		await settle(fixture);
	});

	afterEach(() => fixture.destroy());

	it('renders no root node of its own and sets no root data-slot', () => {
		expect((fixture.nativeElement as HTMLElement).querySelector('[data-slot="hover-card"]')).toBeNull();
		expect(fixture.componentInstance.bare().nativeElement.nodeName).toBe(node);
	});

	it('exposes the directive through exportAs and viewChild', () => {
		expect(fixture.componentInstance.byClass()).toBeInstanceOf(HlmHoverCard);
		expect(fixture.componentInstance.byRef()).toBe(fixture.componentInstance.byClass());
	});

	it('opens on hover with its inputs and outputs and closes when the pointer leaves', async () => {
		await userEvent.hover(get('trigger') as HTMLElement);
		await settle(fixture);
		expect(get('content')).not.toBeNull();
		expect(get('content')?.getAttribute('data-slot')).toBe('hover-card-content');
		expect(fixture.componentInstance.opens).toEqual([true]);

		await userEvent.unhover(get('trigger') as HTMLElement);
		await new Promise<void>((resolve) => setTimeout(resolve, 400));
		await settle(fixture);
		expect(get('content')).toBeNull();
		expect(fixture.componentInstance.opens).toEqual([true, false]);
	});
});

it('does not match a <hlm-hover-card> element', () => {
	@Component({
		imports: [HlmHoverCardImports],
		changeDetection: ChangeDetectionStrategy.OnPush,
		template: `
			<hlm-hover-card></hlm-hover-card>
		`,
	})
	class ElementHost {}
	const fixture = TestBed.createComponent(ElementHost);
	fixture.detectChanges();
	const element = fixture.debugElement.query(By.css('hlm-hover-card'));
	expect(element.injector.get(HlmHoverCard, null, { self: true })).toBeNull();
	fixture.destroy();
});
