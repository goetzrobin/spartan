import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmDropdownMenuImports } from '../index';

const WIDE_SUB_CONTENT = '95vw';
const POSITION_TIMEOUT_MS = 3000;
const POSITION_INTERVAL_MS = 10;

@Component({
	imports: [HlmDropdownMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmDropdownMenu [open]="true" [modal]="false">
			<button hlmDropdownMenuTrigger style="position: fixed; top: 0; left: 0">Open</button>
			<hlm-dropdown-menu-content *hlmDropdownMenuPortal style="display: block; width: 120px">
				<ng-container hlmDropdownMenuSub [open]="true">
					<button hlmDropdownMenuSubTrigger data-testid="sub-trigger">More</button>
					<hlm-dropdown-menu-sub-content
						*hlmDropdownMenuPortal
						data-testid="sub-content"
						style="display: block"
						[style.width]="wide"
					>
						<button hlmDropdownMenuItem>Sub item</button>
					</hlm-dropdown-menu-sub-content>
				</ng-container>
			</hlm-dropdown-menu-content>
		</ng-container>
	`,
})
class WideSubHost {
	public readonly wide = WIDE_SUB_CONTENT;
}

const subContent = () => document.querySelector<HTMLElement>('[data-testid="sub-content"]');

describe('HlmDropdownMenu sub content that fits on neither inline side', () => {
	let fixture: ComponentFixture<WideSubHost>;

	beforeEach(() => {
		fixture = TestBed.createComponent(WideSubHost);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('opens below its trigger with the side its slide-in classes key on', async () => {
		await vi.waitFor(
			async () => {
				fixture.detectChanges();
				await fixture.whenStable();
				expect(subContent()?.getAttribute('data-side')).toBe('bottom');
			},
			{ timeout: POSITION_TIMEOUT_MS, interval: POSITION_INTERVAL_MS },
		);
		const content = subContent();
		const trigger = document.querySelector<HTMLElement>('[data-testid="sub-trigger"]');
		expect(content?.classList.contains('spartan-dropdown-menu-sub-content')).toBe(true);
		expect(content?.hasAttribute('data-open')).toBe(true);
		const top = content?.parentElement?.getBoundingClientRect().top ?? 0;
		expect(top).toBeGreaterThanOrEqual(trigger?.getBoundingClientRect().bottom ?? Number.POSITIVE_INFINITY);
	});
});
