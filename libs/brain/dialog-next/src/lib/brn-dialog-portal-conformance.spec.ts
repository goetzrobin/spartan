import {
	ChangeDetectionStrategy,
	Component,
	Directive,
	ElementRef,
	type OnInit,
	afterNextRender,
	inject,
	input,
	inputBinding,
	signal,
	viewChild,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverContainer } from '@spartan-ng/brain/popover-next';
import { BrnDialogImports } from '../index';
import { brnDialogChangeDetectionModes, get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog [defaultOpen]="true">
			<div brnDialogPopup *brnDialogPortal="let ctx; container: container()" data-testid="popup">Popup</div>
		</div>
	`,
})
class ContainerHost {
	public readonly container = input<BrnPopoverContainer>(null);
}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (ancestor()) {
			<div #box data-testid="container">
				<div brnDialog [defaultOpen]="true">
					<div brnDialogPopup *brnDialogPortal="let ctx; container: box" data-testid="popup">Popup</div>
				</div>
			</div>
		} @else {
			<div brnDialog [defaultOpen]="true">
				<div brnDialogPopup *brnDialogPortal="let ctx; container: box" data-testid="popup">Popup</div>
			</div>
			<div #box data-testid="container"></div>
		}
	`,
})
class TemplateRefHost {
	public readonly ancestor = input.required<boolean>();
}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (_shown()) {
			<div #box data-testid="container"></div>
		}
		<div brnDialog [defaultOpen]="true">
			<div brnDialogPopup *brnDialogPortal="let ctx; container: _box()?.nativeElement ?? null" data-testid="popup">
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

const parentsAtInit: (Node | null)[] = [];

@Directive({ selector: '[brnParentRecorder]' })
class ParentRecorder implements OnInit {
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef);

	ngOnInit(): void {
		parentsAtInit.push(this._element.nativeElement.parentNode);
	}
}

@Component({
	imports: [BrnDialogImports, ParentRecorder],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (ancestor()) {
			<div #box data-testid="container">
				<div brnDialog [defaultOpen]="true">
					<div brnDialogPopup brnParentRecorder *brnDialogPortal="let ctx; container: box" data-testid="popup">
						Popup
					</div>
				</div>
			</div>
		} @else {
			<div brnDialog [defaultOpen]="true">
				<div brnDialogPopup brnParentRecorder *brnDialogPortal="let ctx; container: box" data-testid="popup">Popup</div>
			</div>
			<div #box data-testid="container"></div>
		}
	`,
})
class RecordedRefHost {
	public readonly ancestor = input.required<boolean>();
}

function portalElement(): HTMLElement {
	const portal = get('popup').parentElement;
	if (portal === null) throw new Error('the popup has no portal element');
	return portal;
}

describe.each(brnDialogChangeDetectionModes)('BrnDialog portal conformance (%s)', (_mode, providers) => {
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
		it('renders the popup inside an element [dlg-272]', async () => {
			await renderInto(container);

			expect(container.contains(get('popup'))).toBe(true);
		});

		it('renders the popup inside a container that is set after the first render [dlg-274]', async () => {
			const fixture = TestBed.createComponent(LateContainerHost);
			fixtures.push(fixture);
			await settle(fixture);

			expect(get('container').contains(get('popup'))).toBe(true);
		});

		it.each([
			{ name: 'an ancestor', ancestor: true },
			{ name: 'a later sibling', ancestor: false },
		])('renders the popup inside the element of a template reference on $name [dlg-273]', async ({ ancestor }) => {
			const fixture = TestBed.createComponent(TemplateRefHost, {
				bindings: [inputBinding('ancestor', () => ancestor)],
			});
			fixtures.push(fixture);
			await settle(fixture);

			expect(get('container').contains(get('popup'))).toBe(true);
		});
	});

	describe('prop: container, as it changes', () => {
		it('moves the popup when the container changes [dlg-275]', async () => {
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

		it.each([
			{ name: 'an ancestor', ancestor: true },
			{ name: 'a later sibling', ancestor: false },
		])(
			'mounts only inside the template reference of $name created in the same pass [dlg-276]',
			async ({ ancestor }) => {
				const inBody: Node[] = [];
				const observer = new MutationObserver((records) => {
					for (const { target, addedNodes } of records) {
						if (target === document.body) inBody.push(...Array.from(addedNodes));
					}
				});
				observer.observe(document.body, { childList: true });
				parentsAtInit.length = 0;
				const fixture = TestBed.createComponent(RecordedRefHost, {
					bindings: [inputBinding('ancestor', () => ancestor)],
				});
				fixtures.push(fixture);
				await settle(fixture);
				inBody.push(...observer.takeRecords().flatMap((record) => Array.from(record.addedNodes)));
				observer.disconnect();

				expect(get('container').contains(get('popup'))).toBe(true);
				expect(parentsAtInit).toEqual([get('container')]);
				expect(
					inBody.filter(
						(node) => node instanceof Element && node.contains(get('popup')) && !node.contains(get('container')),
					),
				).toEqual([]);
			},
		);
	});

	describe('event propagation', () => {
		it('dispatches a bubbling event from the popup to the portal element once [dlg-279]', async () => {
			await renderInto(null);
			const clicks: Event[] = [];
			portalElement().addEventListener('click', (event) => clicks.push(event));

			get('popup').click();

			expect(clicks).toHaveLength(1);
		});
	});
});
