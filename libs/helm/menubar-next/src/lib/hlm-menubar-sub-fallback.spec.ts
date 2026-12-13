import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmMenubarImports } from '../index';

const WIDE_SUB_CONTENT = '95vw';
const COLLISION_PADDING = 5;
const SUB_ALIGN_OFFSET = -4;
const POSITION_TIMEOUT_MS = 3000;
const POSITION_INTERVAL_MS = 10;

@Component({
	imports: [HlmMenubarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-menubar style="position: fixed; top: 0; left: 0; width: max-content">
			<ng-container hlmMenubarMenu>
				<button hlmMenubarTrigger data-testid="trigger">File</button>
				<hlm-menubar-content *hlmMenubarPortal style="display: block; width: 120px">
					<ng-container hlmMenubarSub>
						<button hlmMenubarSubTrigger data-testid="sub-trigger">Share</button>
						<hlm-menubar-sub-content
							*hlmMenubarPortal
							data-testid="sub-content"
							style="display: block"
							[style.width]="wide"
						>
							<button hlmMenubarItem>Email</button>
						</hlm-menubar-sub-content>
					</ng-container>
				</hlm-menubar-content>
			</ng-container>
		</hlm-menubar>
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

describe('HlmMenubar sub content that fits on neither inline side', () => {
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
		get('trigger').focus();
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
		expect(content.matches('.spartan-menubar-sub-content[data-side="bottom"]')).toBe(true);
		expect(content.matches('.spartan-menubar-content-logical[data-side="inline-end"]')).toBe(false);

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
