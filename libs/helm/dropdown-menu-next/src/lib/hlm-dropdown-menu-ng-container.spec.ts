import { ChangeDetectionStrategy, Component, ElementRef, type Type, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { userEvent } from 'vitest/browser';
import { HlmDropdownMenuImports } from '../index';
import { HlmDropdownMenu } from './hlm-dropdown-menu';

const body = `
	<button hlmDropdownMenuTrigger data-testid="trigger">Open</button>
	<hlm-dropdown-menu-content *hlmDropdownMenuPortal data-testid="content" style="display: block; width: 160px">
		<button hlmDropdownMenuItem>Profile</button>
	</hlm-dropdown-menu-content>
`;
const root = `sideOffset="12" (openChange)="opens.push($event)" #root="hlmDropdownMenu" #bare`;

function host(template: string): Type<unknown> {
	@Component({ imports: [HlmDropdownMenuImports], changeDetection: ChangeDetectionStrategy.OnPush, template })
	class Host {
		public readonly opens: boolean[] = [];
		public readonly byClass = viewChild.required(HlmDropdownMenu);
		public readonly byRef = viewChild.required('root', { read: HlmDropdownMenu });
		public readonly bare = viewChild.required('bare', { read: ElementRef });
	}
	return Host;
}

const forms = [
	{ form: 'span', host: host(`<span hlmDropdownMenu ${root}>${body}</span>`), node: 'SPAN' },
	{
		form: 'ng-container',
		host: host(`<ng-container hlmDropdownMenu ${root}>${body}</ng-container>`),
		node: '#comment',
	},
];

interface Host {
	opens: boolean[];
	byClass(): HlmDropdownMenu;
	byRef(): HlmDropdownMenu;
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

describe.each(forms)('HlmDropdownMenu as $form', ({ host, node }) => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(host as Type<Host>);
		await settle(fixture);
	});

	afterEach(() => fixture.destroy());

	it('renders no root node of its own and sets no root data-slot', () => {
		expect((fixture.nativeElement as HTMLElement).querySelector('[data-slot="dropdown-menu"]')).toBeNull();
		expect(fixture.componentInstance.bare().nativeElement.nodeName).toBe(node);
	});

	it('exposes the directive through exportAs and viewChild', () => {
		expect(fixture.componentInstance.byClass()).toBeInstanceOf(HlmDropdownMenu);
		expect(fixture.componentInstance.byRef()).toBe(fixture.componentInstance.byClass());
	});

	it('opens on the trigger with its inputs and outputs, closes on Escape and returns focus', async () => {
		await userEvent.click(get('trigger') as HTMLElement);
		await settle(fixture);
		expect(get('content')).not.toBeNull();
		const gap =
			(get('content') as HTMLElement).getBoundingClientRect().top -
			(get('trigger') as HTMLElement).getBoundingClientRect().bottom;
		expect(Math.round(gap)).toBe(12);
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

it('does not match a <hlm-dropdown-menu> element', () => {
	@Component({
		imports: [HlmDropdownMenuImports],
		changeDetection: ChangeDetectionStrategy.OnPush,
		template: `
			<hlm-dropdown-menu></hlm-dropdown-menu>
		`,
	})
	class ElementHost {}
	const fixture = TestBed.createComponent(ElementHost);
	fixture.detectChanges();
	const element = fixture.debugElement.query(By.css('hlm-dropdown-menu'));
	expect(element.injector.get(HlmDropdownMenu, null, { self: true })).toBeNull();
	fixture.destroy();
});
