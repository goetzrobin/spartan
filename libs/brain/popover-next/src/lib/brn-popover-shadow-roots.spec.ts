import { ChangeDetectionStrategy, Component, input, inputBinding, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

const EXIT_MS = 300;

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="beside">Beside</button>
		<div brnPopover [defaultOpen]="true" (openChangeDetails)="refuse($event)">
			<div brnPopoverContent *brnPopoverPortal data-testid="page-popup">On the page</div>
		</div>
		@if (showFirst()) {
			<div brnPopover [open]="firstOpen()" [keepMounted]="true">
				<div brnPopoverContent *brnPopoverPortal="let ctx; container: root()" class="panel" data-testid="first">
					<button data-testid="first-inside">Inside</button>
				</div>
			</div>
		}
		@if (showThird()) {
			<div brnPopover [defaultOpen]="true" (openChange)="thirdChanges.push($event)">
				<div brnPopoverContent *brnPopoverPortal="let ctx; container: root()" data-testid="third">
					<button data-testid="third-inside">Inside</button>
				</div>
			</div>
		}
		<div brnPopover [open]="secondOpen()" [keepMounted]="true" (openChange)="secondChanges.push($event)">
			<div brnPopoverContent *brnPopoverPortal="let ctx; container: root()" data-testid="second">
				<button data-testid="second-a">A</button>
				<button data-testid="second-b">B</button>
			</div>
		</div>
	`,
})
class ShadowHost {
	public readonly root = input.required<ShadowRoot>();
	public readonly showFirst = signal(true);
	public readonly firstOpen = signal(false);
	public readonly secondOpen = signal(false);
	public readonly refused: string[] = [];
	public readonly secondChanges: boolean[] = [];
	public readonly showThird = signal(false);
	public readonly thirdChanges: boolean[] = [];

	protected refuse(details: BrnPopoverChangeDetails): void {
		this.refused.push(details.reason);
		details.cancel();
	}
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function press(target: Element | null): void {
	target?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
	target?.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, composed: true }));
	target?.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, detail: 1 }));
}

const css = `
	.panel { transition: opacity ${EXIT_MS}ms !important; }
	.panel[data-ending-style] { opacity: 0; }
`;

describe.each(brnChangeDetectionModes)('BrnPopover in shadow roots (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	const hosts: HTMLElement[] = [];

	afterEach(() => {
		for (const host of hosts.splice(0)) host.remove();
	});

	function shadowIn(parent: Node, mode: ShadowRootMode): ShadowRoot {
		const host = parent.appendChild(document.createElement('div'));
		if (parent === document.body) hosts.push(host);
		const root = host.attachShadow({ mode });
		const style = root.appendChild(document.createElement('style'));
		style.textContent = css;
		return root;
	}

	async function render(root: ShadowRoot): Promise<ComponentFixture<ShadowHost>> {
		const fixture = TestBed.createComponent(ShadowHost, { bindings: [inputBinding('root', () => root)] });
		root.appendChild(fixture.nativeElement);
		await settle(fixture);
		return fixture;
	}

	const find = (root: ShadowRoot, id: string) => root.querySelector<HTMLElement>(`[data-testid="${id}"]`);

	it('reports one outside press while a popup in a closed root plays its exit', async () => {
		const root = shadowIn(document.body, 'closed');
		const fixture = await render(root);
		fixture.componentInstance.firstOpen.set(true);
		await settle(fixture);
		fixture.componentInstance.firstOpen.set(false);
		fixture.detectChanges();

		press(find(root, 'beside'));
		expect(fixture.componentInstance.refused).toEqual(['outside-press']);
		fixture.destroy();
	});

	it('listens on a closed root again when a kept-mounted popup in it reopens after another left', async () => {
		const root = shadowIn(document.body, 'closed');
		const fixture = await render(root);
		const host = fixture.componentInstance;
		for (const open of [host.firstOpen, host.secondOpen]) {
			open.set(true);
			await settle(fixture);
			open.set(false);
			await settle(fixture);
		}
		host.showFirst.set(false);
		await settle(fixture);
		host.secondOpen.set(true);
		await settle(fixture);

		press(find(root, 'second-a'));
		find(root, 'second-b')?.focus();
		await settle(fixture);
		expect(fixture.componentInstance.secondChanges).toEqual([]);
		press(find(root, 'beside'));
		await settle(fixture);
		expect(fixture.componentInstance.secondChanges).toEqual([false]);
		fixture.destroy();
	});

	it('counts presses and focus inside a closed root nested in a closed root as inside', async () => {
		const outer = shadowIn(document.body, 'closed');
		const inner = shadowIn(outer, 'closed');
		const fixture = await render(inner);
		fixture.componentInstance.secondOpen.set(true);
		await settle(fixture);

		press(find(inner, 'second-a'));
		find(inner, 'second-b')?.focus();
		await settle(fixture);
		expect(fixture.componentInstance.secondChanges).toEqual([]);
		fixture.destroy();
	});

	it('keeps a popup in an open root open while focus moves inside it', async () => {
		const root = shadowIn(document.body, 'open');
		const fixture = await render(root);
		fixture.componentInstance.secondOpen.set(true);
		await settle(fixture);

		find(root, 'second-a')?.focus();
		find(root, 'second-b')?.focus();
		await settle(fixture);
		expect(fixture.componentInstance.secondChanges).toEqual([]);
		find(root, 'beside')?.focus();
		await settle(fixture);
		expect(fixture.componentInstance.secondChanges).toEqual([false]);
		fixture.destroy();
	});

	describe.each<ShadowRootMode>(['closed', 'open'])(
		'with an uncontrolled popup in a %s root over a page popup',
		(mode) => {
			async function openThird(): Promise<{ fixture: ComponentFixture<ShadowHost>; root: ShadowRoot }> {
				const root = shadowIn(document.body, mode);
				const fixture = await render(root);
				fixture.componentInstance.showThird.set(true);
				await settle(fixture);
				return { fixture, root };
			}

			it('closes only the root popup on Escape inside it', async () => {
				const { fixture, root } = await openThird();
				find(root, 'third-inside')?.dispatchEvent(
					new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true }),
				);
				await settle(fixture);
				expect(fixture.componentInstance.thirdChanges).toEqual([false]);
				expect(fixture.componentInstance.refused).toEqual([]);
				fixture.destroy();
			});

			it('tells the page popup once when focus moves from the root popup to beside it', async () => {
				const { fixture, root } = await openThird();
				find(root, 'third-inside')?.focus();
				await settle(fixture);
				find(root, 'beside')?.focus();
				await settle(fixture);
				expect(fixture.componentInstance.thirdChanges).toEqual([false]);
				expect(fixture.componentInstance.refused).toEqual(['focus-out']);
				fixture.destroy();
			});
		},
	);
});
