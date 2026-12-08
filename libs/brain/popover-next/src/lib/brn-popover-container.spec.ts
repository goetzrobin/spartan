import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BRN_POPOVER_CONTAINER, type BrnPopoverContainer, BrnPopoverImports } from '../index';

const CONTAINER_ID = 'brn-popover-container';

@Component({
	selector: 'brn-container-test',
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="outside">Outside</div>
		<div brnPopover [modal]="modal()" [defaultOpen]="true" (openChange)="changes.push($event)">
			<div
				brnPopoverContent
				*brnPopoverPortal="let ctx; container: container()"
				data-testid="content"
				aria-describedby="given-description"
			>
				<p brnPopoverDescription>Own description</p>
				<button data-testid="inside">Inside</button>
				<button brnPopoverClose data-testid="close">Close</button>
			</div>
		</div>
	`,
})
class ContainerHost {
	public readonly container = input<BrnPopoverContainer | undefined>(undefined);
	public readonly modal = input<boolean>(false);
	public readonly changes: boolean[] = [];
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function query(root: ParentNode, id: string): HTMLElement | null {
	return root.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

const inert = (element: Element) => element.closest('[inert]') !== null;

describe('BrnPopover content outside <body>', () => {
	let box: HTMLElement;
	let sibling: HTMLElement;
	let host: HTMLElement | null = null;
	const fixtures: ComponentFixture<ContainerHost>[] = [];

	beforeEach(() => {
		box = document.createElement('div');
		box.id = CONTAINER_ID;
		sibling = document.createElement('div');
		document.body.append(box, sibling);
	});

	afterEach(() => {
		for (const fixture of fixtures.splice(0)) fixture.destroy();
		box.remove();
		sibling.remove();
		host?.remove();
		host = null;
	});

	async function render(
		inputs: { container?: BrnPopoverContainer; modal?: boolean },
		mount?: Node,
	): Promise<ComponentFixture<ContainerHost>> {
		const fixture = TestBed.createComponent(ContainerHost);
		fixtures.push(fixture);
		if (mount !== undefined) mount.appendChild(fixture.nativeElement);
		for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
		await settle(fixture);
		return fixture;
	}

	it('keeps an aria-describedby written on the content over its description', async () => {
		await render({});
		expect(query(document, 'content')?.getAttribute('aria-describedby')).toBe('given-description');
	});

	it('uses BRN_POPOVER_CONTAINER when the container input is undefined, and <body> when it is null', async () => {
		TestBed.configureTestingModule({ providers: [{ provide: BRN_POPOVER_CONTAINER, useValue: `#${CONTAINER_ID}` }] });
		await render({});
		expect(box.contains(query(document, 'content'))).toBe(true);
		fixtures.splice(0).forEach((fixture) => fixture.destroy());

		await render({ container: null });
		expect(query(document, 'content')?.parentElement).toBe(document.body);
	});

	it('a modal popover in a container leaves the container usable and makes the page beside it inert', async () => {
		const fixture = await render({ container: box, modal: true });
		expect(inert(box)).toBe(false);
		expect(inert(sibling)).toBe(true);
		fixture.destroy();
		expect(inert(sibling)).toBe(false);
	});

	it('lifts the inert a modal below set on the container a modal above opens into, and puts it back', async () => {
		const below = await render({ container: box, modal: true });
		expect(inert(sibling)).toBe(true);
		const above = await render({ container: sibling, modal: true });
		expect(inert(sibling)).toBe(false);
		expect(inert(box)).toBe(true);

		above.destroy();
		expect(inert(sibling)).toBe(true);
		below.destroy();
		expect(inert(sibling)).toBe(false);
		expect(inert(box)).toBe(false);
	});

	it('keeps the page out of reach of the top modal when the modal below closes first', async () => {
		const below = await render({ container: box, modal: true });
		const above = await render({ container: sibling, modal: true });
		below.destroy();
		expect(inert(sibling)).toBe(false);
		expect(inert(box)).toBe(true);

		above.destroy();
		expect(inert(sibling)).toBe(false);
		expect(inert(box)).toBe(false);
	});

	it('makes a container a lower modal lifted inert again under a third modal opened into <body>', async () => {
		const first = await render({ container: box, modal: true });
		const second = await render({ container: sibling, modal: true });
		const third = await render({ container: null, modal: true });
		expect(inert(sibling)).toBe(true);
		expect(inert(box)).toBe(true);

		third.destroy();
		expect(inert(sibling)).toBe(false);
		expect(inert(box)).toBe(true);
		second.destroy();
		expect(inert(sibling)).toBe(true);
		expect(inert(box)).toBe(false);
		first.destroy();
		expect(inert(sibling)).toBe(false);
	});

	it('makes a popover opened above the top modal inert under a newer modal, and gives it back after', async () => {
		await render({ container: null, modal: true });
		await render({ container: null, modal: false });
		const popover = document.querySelectorAll('[data-testid="content"]')[1];
		expect(popover !== undefined && inert(popover)).toBe(false);
		const newer = await render({ container: null, modal: true });
		expect(popover !== undefined && inert(popover)).toBe(true);

		newer.destroy();
		expect(popover !== undefined && inert(popover)).toBe(false);
	});

	it('a modal popover in an open shadow root keeps its host usable and puts its backdrop beside it', async () => {
		host = document.body.appendChild(document.createElement('div'));
		const shadow = host.attachShadow({ mode: 'open' });
		await render({ container: shadow, modal: true });
		expect(query(shadow, 'content')).not.toBeNull();
		expect(host.hasAttribute('inert')).toBe(false);
		expect(shadow.querySelector('[data-brn-popover-backdrop]')).not.toBeNull();
		expect(inert(sibling)).toBe(true);
	});

	it('in a closed shadow root, focus and presses inside count as inside, and a press beside it as outside', async () => {
		host = document.body.appendChild(document.createElement('div'));
		const shadow = host.attachShadow({ mode: 'closed' });
		const mount = shadow.appendChild(document.createElement('div'));
		const fixture = await render({ container: shadow }, mount);
		const inside = query(shadow, 'inside');
		inside?.focus();
		inside?.click();
		await settle(fixture);
		expect(query(shadow, 'content')).not.toBeNull();

		query(shadow, 'outside')?.click();
		await settle(fixture);
		expect(query(shadow, 'content')).toBeNull();
		expect(fixture.componentInstance.changes).toEqual([false]);
	});
});

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="content">Content</div>
		</div>
	`,
})
class PlainHost {}

describe('BrnPopover without a container', () => {
	it('still moves the content to <body> when nothing provides BRN_POPOVER_CONTAINER', async () => {
		const fixture = TestBed.createComponent(PlainHost);
		await settle(fixture);
		document.querySelector<HTMLElement>('[data-testid="trigger"]')?.click();
		await settle(fixture);
		expect(document.querySelector('[data-testid="content"]')?.parentElement).toBe(document.body);
		fixture.destroy();
	});
});
