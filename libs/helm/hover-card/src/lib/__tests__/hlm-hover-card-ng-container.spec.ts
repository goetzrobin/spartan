import { ChangeDetectionStrategy, Component, ElementRef, type Type, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmHoverCardImports } from '../../index';
import { HlmHoverCard } from '../hlm-hover-card';

const body = `
	<button hlmHoverCardTrigger showDelay="0" hideDelay="0" animationDelay="0" data-testid="trigger">spartan</button>
	<hlm-hover-card-content *hlmHoverCardPortal data-testid="content">The Angular UI library</hlm-hover-card-content>
`;
const root = `#root="hlmHoverCard" #bare`;

function host(template: string): Type<unknown> {
	@Component({ imports: [HlmHoverCardImports], changeDetection: ChangeDetectionStrategy.OnPush, template })
	class Host {
		public readonly byClass = viewChild.required(HlmHoverCard);
		public readonly byRef = viewChild.required('root', { read: HlmHoverCard });
		public readonly bare = viewChild.required('bare', { read: ElementRef });
	}
	return Host;
}

const forms = [
	{ form: 'element', host: host(`<hlm-hover-card ${root}>${body}</hlm-hover-card>`), node: 'HLM-HOVER-CARD' },
	{ form: 'ng-container', host: host(`<ng-container hlmHoverCard ${root}>${body}</ng-container>`), node: '#comment' },
];

interface Host {
	byClass(): HlmHoverCard;
	byRef(): HlmHoverCard;
	bare(): ElementRef<Node>;
}

// Trusted pointer events from wherever the real pointer rests would race the synthetic ones below.
const pointerEvents = ['mouseover', 'mouseout', 'mouseenter', 'mouseleave'];
const ignoreRealPointer = (event: Event) => {
	if (event.isTrusted) event.stopImmediatePropagation();
};

function get(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => setTimeout(resolve, 0));
	}
}

describe.each(forms)('HlmHoverCard (legacy) as $form', ({ form, host, node }) => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		pointerEvents.forEach((type) => window.addEventListener(type, ignoreRealPointer, true));
		fixture = TestBed.createComponent(host as Type<Host>);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
		pointerEvents.forEach((type) => window.removeEventListener(type, ignoreRealPointer, true));
		document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
	});

	it('renders a root node only in the element form', () => {
		const slot = (fixture.nativeElement as HTMLElement).querySelector('[data-slot="hover-card"]');
		expect(slot === null).toBe(form === 'ng-container');
		expect(fixture.componentInstance.bare().nativeElement.nodeName).toBe(node);
	});

	it('exposes the directive through exportAs and viewChild', () => {
		expect(fixture.componentInstance.byClass()).toBeInstanceOf(HlmHoverCard);
		expect(fixture.componentInstance.byRef()).toBe(fixture.componentInstance.byClass());
	});

	it('connects the trigger to the content: opens on enter and closes on leave', async () => {
		get('trigger')?.dispatchEvent(new MouseEvent('mouseenter'));
		await settle(fixture);
		expect(get('content')?.getAttribute('data-state')).toBe('open');

		get('trigger')?.dispatchEvent(new MouseEvent('mouseleave'));
		await settle(fixture);
		await vi.waitFor(() => expect(get('content')?.getAttribute('data-state') ?? 'closed').toBe('closed'));
	});
});
