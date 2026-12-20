import {
	ChangeDetectionStrategy,
	Component,
	type ElementRef,
	afterNextRender,
	input,
	inputBinding,
	signal,
	viewChild,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { type BrnPopoverContainer, BrnPopoverImports } from '../index';
import { get, settle } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false" [defaultOpen]="true">
			<div brnPopoverPopup *brnPopoverPortal="let ctx; container: container()" data-testid="popup">Popup</div>
		</div>
	`,
})
class ContainerHost {
	public readonly container = input<BrnPopoverContainer>(null);
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (ancestor()) {
			<div #box data-testid="container">
				<div brnPopover [modal]="false" [defaultOpen]="true">
					<div brnPopoverPopup *brnPopoverPortal="let ctx; container: box" data-testid="popup">Popup</div>
				</div>
			</div>
		} @else {
			<div brnPopover [modal]="false" [defaultOpen]="true">
				<div brnPopoverPopup *brnPopoverPortal="let ctx; container: box" data-testid="popup">Popup</div>
			</div>
			<div #box data-testid="container"></div>
		}
	`,
})
class TemplateRefHost {
	public readonly ancestor = input.required<boolean>();
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (_shown()) {
			<div #box data-testid="container"></div>
		}
		<div brnPopover [modal]="false" [defaultOpen]="true">
			<div brnPopoverPopup *brnPopoverPortal="let ctx; container: _box()?.nativeElement ?? null" data-testid="popup">
				Popup
			</div>
		</div>
	`,
})
class LateContainerHost {
	protected readonly _shown = signal(false);
	protected readonly _box = viewChild<ElementRef<HTMLElement>>('box');

	constructor() {
		afterNextRender(() => this._shown.set(true));
	}
}

function portalElement(): HTMLElement {
	const portal = get('popup').parentElement;
	if (portal === null) throw new Error('the popup has no portal element');
	return portal;
}

describe.each(brnChangeDetectionModes)('BrnPopover portal conformance (%s)', (_mode, providers) => {
	const fixtures: ComponentFixture<unknown>[] = [];
	let container: HTMLElement;

	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
		container = document.body.appendChild(document.createElement('div'));
	});

	afterEach(() => {
		for (const fixture of fixtures.splice(0)) fixture.destroy();
		container.remove();
	});

	async function renderInto(value: BrnPopoverContainer): Promise<void> {
		const fixture = TestBed.createComponent(ContainerHost);
		fixtures.push(fixture);
		fixture.componentRef.setInput('container', value);
		await settle(fixture);
	}

	describe('prop: container', () => {
		it('renders the popup inside an element [portal-conformance-1]', async () => {
			await renderInto(container);

			expect(container.contains(get('popup'))).toBe(true);
		});

		it('renders the popup inside a container that is set after the first render [portal-conformance-3]', async () => {
			const fixture = TestBed.createComponent(LateContainerHost);
			fixtures.push(fixture);
			await settle(fixture);

			expect(get('container').contains(get('popup'))).toBe(true);
		});

		it('moves the popup when the container changes [portal-conformance-4]', async () => {
			const fixture = TestBed.createComponent(ContainerHost);
			fixtures.push(fixture);
			fixture.componentRef.setInput('container', undefined);
			await settle(fixture);
			const popup = get('popup');
			expect(container.contains(popup)).toBe(false);

			fixture.componentRef.setInput('container', container);
			await settle(fixture);
			expect(container.contains(get('popup'))).toBe(true);
			expect(get('popup')).toBe(popup);

			fixture.componentRef.setInput('container', undefined);
			await settle(fixture);
			expect(get('popup').isConnected).toBe(true);
			expect(container.contains(get('popup'))).toBe(false);
			expect(get('popup')).toBe(popup);
		});

		it('keeps the popup where it is, with a warning, when the new container sits in another shadow root', async () => {
			const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
			const fixture = TestBed.createComponent(ContainerHost);
			fixtures.push(fixture);
			fixture.componentRef.setInput('container', container);
			await settle(fixture);
			const shadowHost = document.body.appendChild(document.createElement('div'));
			const inShadow = shadowHost.attachShadow({ mode: 'open' }).appendChild(document.createElement('div'));

			fixture.componentRef.setInput('container', inShadow);
			await settle(fixture);
			expect(container.contains(get('popup'))).toBe(true);
			expect(warn).toHaveBeenCalledWith(expect.stringContaining('another shadow root'));
			warn.mockRestore();
			shadowHost.remove();
		});

		it('mounts into the default container when the container it is given has left the document', async () => {
			container.remove();
			await renderInto(container);

			expect(get('popup').isConnected).toBe(true);
			expect(container.contains(get('popup'))).toBe(false);
		});

		it.each([
			{ name: 'an ancestor', ancestor: true },
			{ name: 'a later sibling', ancestor: false },
		])(
			'renders the popup inside the element of a template reference on $name [portal-conformance-2]',
			async ({ ancestor }) => {
				const fixture = TestBed.createComponent(TemplateRefHost, {
					bindings: [inputBinding('ancestor', () => ancestor)],
				});
				fixtures.push(fixture);
				await settle(fixture);

				expect(get('container').contains(get('popup'))).toBe(true);
			},
		);

		it.each([
			{ name: 'an ancestor', ancestor: true },
			{ name: 'a later sibling', ancestor: false },
		])(
			'mounts only inside the template reference of $name created in the same pass [portal-conformance-5]',
			async ({ ancestor }) => {
				const parents = new Set<Node | null>();
				const record = (records: MutationRecord[]) => {
					for (const { target, addedNodes } of records) {
						for (const node of Array.from(addedNodes)) {
							if (node instanceof Element && node.localName === 'brn-popover-positioner') parents.add(target);
						}
					}
				};
				const observer = new MutationObserver(record);
				observer.observe(document.body, { childList: true, subtree: true });
				const fixture = TestBed.createComponent(TemplateRefHost, {
					bindings: [inputBinding('ancestor', () => ancestor)],
				});
				fixtures.push(fixture);
				await settle(fixture);
				record(observer.takeRecords());
				observer.disconnect();

				expect(get('container').contains(get('popup'))).toBe(true);
				expect(parents).toEqual(new Set([get('container')]));
			},
		);
	});

	describe('event propagation', () => {
		it('dispatches a bubbling event from the popup to the portal element once [portal-conformance-8]', async () => {
			await renderInto(null);
			const clicks: Event[] = [];
			portalElement().addEventListener('click', (event) => clicks.push(event));

			await userEvent.click(get('popup'));

			expect(clicks).toHaveLength(1);
		});
	});
});
