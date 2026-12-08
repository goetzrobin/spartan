import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnAlertDialogImports } from '@spartan-ng/brain/alert-dialog-next';
import type { BrnPopoverContainer } from '@spartan-ng/brain/popover-next';
import { BrnDialogImports } from '../index';
import { settle } from './brn-dialog-testing';

type Place = 'shadow root' | 'body' | 'default';
type NestedKind = 'modal dialog' | 'non-modal dialog' | 'alert dialog';

const NESTED_COLOR = 'rgb(1, 2, 3)';

@Component({
	selector: 'brn-shadow-nested',
	imports: [BrnDialogImports, BrnAlertDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@switch (kind()) {
			@case ('modal dialog') {
				<div brnDialog>
					<button brnDialogTrigger data-testid="open-nested">Open nested</button>
					@if (container(); as given) {
						<div brnDialogContent *brnDialogPortal="let ctx; container: given.at" data-testid="nested">
							<button brnDialogClose data-testid="close-nested">Close</button>
						</div>
					} @else {
						<div brnDialogContent *brnDialogPortal data-testid="nested">
							<button brnDialogClose data-testid="close-nested">Close</button>
						</div>
					}
				</div>
			}
			@case ('non-modal dialog') {
				<div brnDialog [modal]="false">
					<button brnDialogTrigger data-testid="open-nested">Open nested</button>
					@if (container(); as given) {
						<div brnDialogContent *brnDialogPortal="let ctx; container: given.at" data-testid="nested">
							<button brnDialogClose data-testid="close-nested">Close</button>
						</div>
					} @else {
						<div brnDialogContent *brnDialogPortal data-testid="nested">
							<button brnDialogClose data-testid="close-nested">Close</button>
						</div>
					}
				</div>
			}
			@case ('alert dialog') {
				<div brnAlertDialog>
					<button brnAlertDialogTrigger data-testid="open-nested">Open nested</button>
					@if (container(); as given) {
						<div brnAlertDialogContent *brnAlertDialogPortal="let ctx; container: given.at" data-testid="nested">
							<button brnAlertDialogClose data-testid="close-nested">Close</button>
						</div>
					} @else {
						<div brnAlertDialogContent *brnAlertDialogPortal data-testid="nested">
							<button brnAlertDialogClose data-testid="close-nested">Close</button>
						</div>
					}
				</div>
			}
		}
	`,
})
class ShadowNested {
	public readonly kind = input.required<NestedKind>();
	public readonly container = input.required<{ at: BrnPopoverContainer } | null>();
}

@Component({
	selector: 'brn-shadow-test',
	imports: [BrnDialogImports, ShadowNested],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="outside" tabindex="0">Outside</div>
		<div
			brnDialog
			defaultOpen
			[modal]="outerModal()"
			(openChangeDetails)="changes.push($event.reason)"
			[disablePointerDismissal]="false"
		>
			@if (resolve(outer()); as given) {
				<div brnDialogContent *brnDialogPortal="let ctx; container: given.at" data-testid="outer">
					<button data-testid="first-inside">First</button>
					<button data-testid="second-inside">Second</button>
					@if (nested(); as kind) {
						<brn-shadow-nested [kind]="kind" [container]="resolve(inner())" />
					}
				</div>
			} @else {
				<div brnDialogContent *brnDialogPortal data-testid="outer">
					<button data-testid="first-inside">First</button>
					<button data-testid="second-inside">Second</button>
					@if (nested(); as kind) {
						<brn-shadow-nested [kind]="kind" [container]="resolve(inner())" />
					}
				</div>
			}
		</div>
	`,
})
class ShadowHost {
	public readonly shadow = input.required<ShadowRoot>();
	public readonly outer = input<Place>('default');
	public readonly inner = input<Place>('default');
	public readonly outerModal = input(true);
	public readonly nested = input<NestedKind | null>(null);
	public readonly changes: string[] = [];

	protected resolve(place: Place): { at: BrnPopoverContainer } | null {
		switch (place) {
			case 'shadow root':
				return { at: this.shadow() };
			case 'body':
				return { at: document.body };
			case 'default':
				return null;
		}
	}
}

describe('BrnDialog in a shadow root', () => {
	let host: HTMLElement;
	let fixture: ComponentFixture<ShadowHost> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
		host.remove();
	});

	function find(shadow: ShadowRoot, id: string): HTMLElement | null {
		const selector = `[data-testid="${id}"]`;
		return shadow.querySelector<HTMLElement>(selector) ?? document.querySelector<HTMLElement>(selector);
	}

	function get(shadow: ShadowRoot, id: string): HTMLElement {
		const element = find(shadow, id);
		if (element === null) throw new Error(`no element with data-testid="${id}"`);
		return element;
	}

	async function render(
		mode: ShadowRootMode,
		inputs: Partial<Record<'outer' | 'inner', Place>> & {
			outerModal?: boolean;
			nested?: NestedKind;
		},
	): Promise<ShadowRoot> {
		host = document.body.appendChild(document.createElement('div'));
		const shadow = host.attachShadow({ mode });
		const style = shadow.appendChild(document.createElement('style'));
		style.textContent = `[data-testid="nested"] { color: ${NESTED_COLOR}; }`;
		const mount = shadow.appendChild(document.createElement('div'));
		fixture = TestBed.createComponent(ShadowHost);
		mount.appendChild(fixture.nativeElement);
		fixture.componentRef.setInput('shadow', shadow);
		for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
		await settle(fixture);
		return shadow;
	}

	it('closes on a press on its backdrop when it is portaled into an open shadow root [dlg-16]', async () => {
		const shadow = await render('open', { outer: 'shadow root' });
		const backdrop = shadow.querySelector<HTMLElement>('[data-brn-popover-backdrop]');
		expect(backdrop).not.toBeNull();
		expect(shadow.contains(get(shadow, 'outer'))).toBe(true);
		expect(get(shadow, 'outer').closest('[inert]')).toBeNull();
		expect(host.hasAttribute('inert')).toBe(false);

		backdrop?.click();
		await settle(fixture ?? undefined);
		expect(find(shadow, 'outer')).toBeNull();
		expect(fixture?.componentInstance.changes).toEqual(['outside-press']);
	});

	const kinds: NestedKind[] = ['modal dialog', 'non-modal dialog', 'alert dialog'];
	const setups: { outer: Place; inner: Place }[] = [
		{ outer: 'shadow root', inner: 'default' },
		{ outer: 'shadow root', inner: 'shadow root' },
		{ outer: 'shadow root', inner: 'body' },
		{ outer: 'default', inner: 'default' },
		{ outer: 'default', inner: 'shadow root' },
	];
	const cases = kinds.flatMap((nested) => setups.map((setup) => ({ nested, ...setup })));

	it.each(cases)(
		'keeps the parent open when the nested $nested closes in a closed shadow root (outer: $outer, nested: $inner) [dlg-40]',
		async ({ nested, outer, inner }) => {
			const shadow = await render('closed', { nested, outer, inner, outerModal: nested !== 'non-modal dialog' });
			get(shadow, 'open-nested').click();
			await settle(fixture ?? undefined);
			const inShadow = inner === 'shadow root' || (inner === 'default' && outer === 'shadow root');
			expect(getComputedStyle(get(shadow, 'nested')).color === NESTED_COLOR).toBe(inShadow);

			get(shadow, 'close-nested').click();
			await settle(fixture ?? undefined);

			expect(find(shadow, 'outer')).not.toBeNull();
			expect(find(shadow, 'nested')).toBeNull();
			expect(fixture?.componentInstance.changes).toEqual([]);
		},
	);

	it('keeps a non-modal dialog in an open shadow root open while focus moves inside it', async () => {
		const shadow = await render('open', { outer: 'shadow root', outerModal: false });
		get(shadow, 'first-inside').focus();
		get(shadow, 'second-inside').focus();
		await settle(fixture ?? undefined);
		expect(fixture?.componentInstance.changes).toEqual([]);

		get(shadow, 'outside').focus();
		await settle(fixture ?? undefined);
		expect(fixture?.componentInstance.changes).toEqual(['focus-out']);
	});

	it.each<ShadowRootMode>(['closed', 'open'])(
		'closes only a nested dialog in a %s shadow root on Escape, not the dialog below it',
		async (mode) => {
			const shadow = await render(mode, { nested: 'modal dialog', outer: 'default', inner: 'shadow root' });
			get(shadow, 'open-nested').click();
			await settle(fixture ?? undefined);
			get(shadow, 'close-nested').dispatchEvent(
				new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true }),
			);
			await settle(fixture ?? undefined);

			expect(find(shadow, 'nested')).toBeNull();
			expect(find(shadow, 'outer')).not.toBeNull();
			expect(fixture?.componentInstance.changes).toEqual([]);
		},
	);

	it('still dismisses on a press outside the popup in a closed shadow root [dlg-41]', async () => {
		const shadow = await render('closed', { outer: 'shadow root', outerModal: false });
		expect(find(shadow, 'outer')).not.toBeNull();

		get(shadow, 'outside').click();
		await settle(fixture ?? undefined);

		expect(find(shadow, 'outer')).toBeNull();
		expect(fixture?.componentInstance.changes).toEqual(['outside-press']);
	});
});
