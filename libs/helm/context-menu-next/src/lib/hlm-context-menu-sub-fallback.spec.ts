import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmContextMenuImports } from '../index';

const WIDE_SUB_CONTENT = '95vw';
const COLLISION_PADDING = 5;
const SUB_ALIGN_OFFSET = -4;
const POSITION_TIMEOUT_MS = 3000;
const POSITION_INTERVAL_MS = 10;

@Component({
	imports: [HlmContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmContextMenu>
			<div
				hlmContextMenuTrigger
				data-testid="area"
				style="position: fixed; top: 0; left: 0; width: 100px; height: 40px"
			>
				Area
			</div>
			<hlm-context-menu-content *hlmContextMenuPortal style="display: block; width: 120px">
				<ng-container hlmContextMenuSub>
					<button hlmContextMenuSubTrigger data-testid="sub-trigger">More</button>
					<hlm-context-menu-sub-content
						*hlmContextMenuPortal
						data-testid="sub-content"
						style="display: block"
						[style.width]="wide"
					>
						<button hlmContextMenuItem>Sub item</button>
					</hlm-context-menu-sub-content>
				</ng-container>
			</hlm-context-menu-content>
		</ng-container>
	`,
})
class WideSubHost {
	public readonly wide = WIDE_SUB_CONTENT;
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

function press(key: string): void {
	document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}

async function until(fixture: ComponentFixture<unknown>, check: () => void): Promise<void> {
	await vi.waitFor(
		async () => {
			fixture.detectChanges();
			await fixture.whenStable();
			check();
		},
		{ timeout: POSITION_TIMEOUT_MS, interval: POSITION_INTERVAL_MS },
	);
}

describe('HlmContextMenu sub content that fits on neither inline side', () => {
	let fixture: ComponentFixture<WideSubHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(WideSubHost);
		fixture.detectChanges();
		await fixture.whenStable();
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('opens below its trigger with the slide-in rule of the bottom side', async () => {
		get('area').dispatchEvent(
			new MouseEvent('contextmenu', { clientX: 10, clientY: 10, button: 2, bubbles: true, cancelable: true }),
		);
		await until(fixture, () => {
			expect(document.activeElement?.getAttribute('role')).toBe('menu');
		});
		press('ArrowDown');
		await until(fixture, () => {
			expect(document.activeElement).toBe(get('sub-trigger'));
		});
		press('ArrowRight');
		await until(fixture, () => {
			expect(get('sub-content').getAttribute('data-side')).toBe('bottom');
		});

		const content = get('sub-content');
		expect(content.hasAttribute('data-open')).toBe(true);
		expect(content.matches('.spartan-context-menu-sub-content[data-side="bottom"]')).toBe(true);
		expect(content.matches('.spartan-context-menu-content-logical[data-side="inline-end"]')).toBe(false);

		const trigger = get('sub-trigger').getBoundingClientRect();
		const box = (content.parentElement ?? content).getBoundingClientRect();
		const left = Math.min(
			Math.max(trigger.left + SUB_ALIGN_OFFSET, COLLISION_PADDING),
			document.documentElement.clientWidth - COLLISION_PADDING - box.width,
		);
		expect(box.top).toBeCloseTo(trigger.bottom, 0);
		expect(box.left).toBeCloseTo(left, 0);
	});
});
