import { ChangeDetectionStrategy, Component, ElementRef, type Type, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { userEvent } from 'vitest/browser';
import { HlmContextMenuImports } from '../index';
import { HlmContextMenu } from './hlm-context-menu';

const body = `
	<div hlmContextMenuTrigger data-testid="area" style="position: fixed; top: 50px; left: 50px; width: 300px; height: 200px">
		Area
	</div>
	<hlm-context-menu-content *hlmContextMenuPortal data-testid="content" style="display: block; width: 160px">
		<button hlmContextMenuItem data-testid="copy">Copy</button>
	</hlm-context-menu-content>
`;
const root = `#root="hlmContextMenu" #bare (openChange)="opens.push($event)"`;

function host(template: string): Type<unknown> {
	@Component({ imports: [HlmContextMenuImports], changeDetection: ChangeDetectionStrategy.OnPush, template })
	class Host {
		public readonly opens: boolean[] = [];
		public readonly byClass = viewChild.required(HlmContextMenu);
		public readonly byRef = viewChild.required('root', { read: HlmContextMenu });
		public readonly bare = viewChild.required('bare', { read: ElementRef });
	}
	return Host;
}

const forms = [
	{ form: 'span', host: host(`<span hlmContextMenu ${root}>${body}</span>`), node: 'SPAN' },
	{ form: 'ng-container', host: host(`<ng-container hlmContextMenu ${root}>${body}</ng-container>`), node: '#comment' },
];

interface Host {
	opens: boolean[];
	byClass(): HlmContextMenu;
	byRef(): HlmContextMenu;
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

async function openAt(fixture: ComponentFixture<unknown>, x: number, y: number): Promise<void> {
	get('area')?.dispatchEvent(
		new MouseEvent('contextmenu', { clientX: x, clientY: y, button: 2, bubbles: true, cancelable: true }),
	);
	await settle(fixture);
}

describe.each(forms)('HlmContextMenu as $form', ({ host, node }) => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(host as Type<Host>);
		await settle(fixture);
	});

	afterEach(() => fixture.destroy());

	it('renders no root node of its own and sets no root data-slot', () => {
		expect((fixture.nativeElement as HTMLElement).querySelector('[data-slot="context-menu"]')).toBeNull();
		expect(fixture.componentInstance.bare().nativeElement.nodeName).toBe(node);
	});

	it('exposes the directive through exportAs and viewChild', () => {
		expect(fixture.componentInstance.byClass()).toBeInstanceOf(HlmContextMenu);
		expect(fixture.componentInstance.byRef()).toBe(fixture.componentInstance.byClass());
	});

	it('opens at the pointer on right click and closes on Escape', async () => {
		await openAt(fixture, 120, 90);
		const content = get('content');
		expect(content?.getAttribute('role')).toBe('menu');
		expect(Math.round(content?.getBoundingClientRect().left ?? 0)).toBeGreaterThanOrEqual(120);
		expect(fixture.componentInstance.opens).toEqual([true]);

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(get('content')).toBeNull();
		expect(fixture.componentInstance.opens).toEqual([true, false]);
	});

	it('closes on a press outside', async () => {
		await openAt(fixture, 120, 90);
		expect(get('content')).not.toBeNull();

		await userEvent.click(document.body, { position: { x: 10, y: 10 } });
		await settle(fixture);
		expect(get('content')).toBeNull();
		expect(fixture.componentInstance.opens).toEqual([true, false]);
	});
});

it('does not match a <hlm-context-menu> element', () => {
	@Component({
		imports: [HlmContextMenuImports],
		changeDetection: ChangeDetectionStrategy.OnPush,
		template: `
			<hlm-context-menu></hlm-context-menu>
		`,
	})
	class ElementHost {}
	const fixture = TestBed.createComponent(ElementHost);
	fixture.detectChanges();
	const element = fixture.debugElement.query(By.css('hlm-context-menu'));
	expect(element.injector.get(HlmContextMenu, null, { self: true })).toBeNull();
	fixture.destroy();
});
