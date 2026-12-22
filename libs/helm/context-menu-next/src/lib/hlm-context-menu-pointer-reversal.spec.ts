import { ChangeDetectionStrategy, Component, type Provider } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideBrnMenuConfig } from '@spartan-ng/brain/menu-next';
import { page, userEvent } from 'vitest/browser';
import { HlmContextMenuImports, provideHlmContextMenuConfig } from '../index';

@Component({
	imports: [HlmContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmContextMenu [open]="true">
			<div hlmContextMenuTrigger>Area</div>
			<hlm-context-menu-content *hlmContextMenuPortal data-testid="menu" [initialFocus]="false" style="width: 200px">
				<ng-container hlmContextMenuSub>
					<div hlmContextMenuSubTrigger [delay]="0" [closeOnPointerReversal]="reversal" data-testid="sub-trigger">
						More
					</div>
					<hlm-context-menu-sub-content *hlmContextMenuPortal data-testid="sub" style="width: 180px; height: 240px">
						<div hlmContextMenuItem>Sub item</div>
					</hlm-context-menu-sub-content>
				</ng-container>
				<div hlmContextMenuItem data-testid="item" style="height: 40px">Item</div>
			</hlm-context-menu-content>
		</ng-container>
	`,
})
class ReversalHost {
	public reversal: boolean | undefined = undefined;
}

const REST_MS = 100;

interface OpenAfter {
	readonly atOnce: boolean;
	readonly beforeRest: boolean;
	readonly afterRest: boolean;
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

describe('HlmContextMenuSubTrigger closeOnPointerReversal', () => {
	let fixture: ComponentFixture<ReversalHost>;

	afterEach(() => {
		vi.useRealTimers();
		fixture.destroy();
	});

	async function openAfterReversal(reversal: boolean | undefined, providers: Provider[]): Promise<OpenAfter> {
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
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		const openAfter = (ms: number) => {
			vi.advanceTimersByTime(ms);
			fixture.detectChanges();
			return open();
		};
		const row = get('item').getBoundingClientRect();
		await moveTo(trigger.left + 100, row.top + 2);
		await moveTo(trigger.left + 150, row.top + 10);
		expect(openAfter(0)).toBe(true);
		await moveTo(trigger.left + 130, row.top + 10);
		return { atOnce: openAfter(0), beforeRest: openAfter(REST_MS - 1), afterRest: openAfter(1) };
	}

	const brain = (closeOnPointerReversal: boolean) => provideBrnMenuConfig({ closeOnPointerReversal });
	const helm = (closeOnPointerReversal: boolean) => provideHlmContextMenuConfig({ closeOnPointerReversal });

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
		expect(await openAfterReversal(reversal, providers)).toEqual({ atOnce: open, beforeRest: open, afterRest: false });
	});
});
