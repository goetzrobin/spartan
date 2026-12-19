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

		it('moves the popup when the container changes [dlg-275]', async () => {
			const fixture = TestBed.createComponent(ContainerHost);
			fixtures.push(fixture);
			await settle(fixture);
			expect(container.contains(get('popup'))).toBe(false);

			fixture.componentRef.setInput('container', container);
			await settle(fixture);
			expect(container.contains(get('popup'))).toBe(true);

			fixture.componentRef.setInput('container', null);
			await settle(fixture);
			expect(get('popup').isConnected).toBe(true);
			expect(container.contains(get('popup'))).toBe(false);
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
