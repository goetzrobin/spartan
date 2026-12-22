import { ChangeDetectionStrategy, Component, type Provider } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideBrnMenuConfig } from '@spartan-ng/brain/menu-next';
import { page, userEvent } from 'vitest/browser';
import { HlmDropdownMenuImports, provideHlmDropdownMenuConfig } from '../index';

@Component({
	imports: [HlmDropdownMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmDropdownMenu [open]="true" [modal]="false">
			<button hlmDropdownMenuTrigger>Open</button>
			<hlm-dropdown-menu-content *hlmDropdownMenuPortal data-testid="menu" [initialFocus]="false" style="width: 200px">
				<ng-container hlmDropdownMenuSub>
					<div hlmDropdownMenuSubTrigger [delay]="0" [closeOnPointerReversal]="reversal" data-testid="sub-trigger">
						More
					</div>
					<hlm-dropdown-menu-sub-content *hlmDropdownMenuPortal data-testid="sub" style="width: 180px; height: 240px">
						<div hlmDropdownMenuItem>Sub item</div>
					</hlm-dropdown-menu-sub-content>
				</ng-container>
				<div hlmDropdownMenuItem data-testid="item" style="height: 40px">Item</div>
			</hlm-dropdown-menu-content>
		</ng-container>
	`,
})
class ReversalHost {
	public reversal: boolean | undefined = undefined;
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function moveTo(x: number, y: number): Promise<void> {
	const target = document.elementFromPoint(x, y) ?? document.body;
	const box = target.getBoundingClientRect();
	await userEvent.hover(target, { position: { x: x - box.left, y: y - box.top }, force: true });
}

describe('HlmDropdownMenuSubTrigger closeOnPointerReversal', () => {
	let fixture: ComponentFixture<ReversalHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function openAfterReversal(reversal: boolean | undefined, providers: Provider[]): Promise<boolean> {
		await page.viewport(1000, 700);
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(ReversalHost);
		fixture.componentInstance.reversal = reversal;
		const open = () => find('sub')?.hasAttribute('data-open') ?? false;
		await vi.waitFor(() => {
			fixture.detectChanges();
			expect(get('menu').getBoundingClientRect().top).toBeGreaterThanOrEqual(0);
		});
		const trigger = get('sub-trigger').getBoundingClientRect();
		await moveTo(trigger.left + 100, trigger.top + trigger.height / 2);
		await vi.waitFor(() => {
			fixture.detectChanges();
			expect(open()).toBe(true);
		});
		const row = get('item').getBoundingClientRect();
		await moveTo(trigger.left + 100, row.top + 2);
		await moveTo(trigger.left + 150, row.top + 10);
		await moveTo(trigger.left + 130, row.top + 10);
		fixture.detectChanges();
		return open();
	}

	const brain = (closeOnPointerReversal: boolean) => provideBrnMenuConfig({ closeOnPointerReversal });
	const helm = (closeOnPointerReversal: boolean) => provideHlmDropdownMenuConfig({ closeOnPointerReversal });

	it.each([
		{ rule: 'stays open by default', reversal: undefined, providers: [], open: true },
		{ rule: 'closes with the brain config', reversal: undefined, providers: [brain(true)], open: false },
		{
			rule: 'puts the helm config over the brain config',
			reversal: undefined,
			providers: [brain(true), helm(false)],
			open: true,
		},
		{ rule: 'puts the input over the helm config', reversal: true, providers: [helm(false)], open: false },
	])('$rule', async ({ reversal, providers, open }) => {
		expect(await openAfterReversal(reversal, providers)).toBe(open);
	});
});
