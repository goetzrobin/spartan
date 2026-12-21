import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { HlmSelectImports } from '../index';

const GROUPS = ['Fruits', 'Vegetables', 'Grains', 'Nuts'].map((name) => ({
	name,
	items: Array.from({ length: 8 }, (_, index) => `${name} ${index + 1}`),
}));

@Component({
	imports: [HlmSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<style>
			hlm-select-content {
				display: block;
				max-height: var(--available-height);
			}
			hlm-select-label,
			hlm-select-item {
				display: block;
				height: 32px;
			}
		</style>
		<div style="margin: 300px">
			<hlm-select>
				<button hlmSelectTrigger class="w-48" data-testid="trigger">
					<hlm-select-value placeholder="Pick one" />
					<hlm-select-trigger-icon />
				</button>
				<hlm-select-content *hlmSelectPortal data-testid="content">
					@for (group of groups; track group.name) {
						<hlm-select-group>
							<hlm-select-label>{{ group.name }}</hlm-select-label>
							@for (item of group.items; track item) {
								<hlm-select-item [value]="item">{{ item }}</hlm-select-item>
							}
						</hlm-select-group>
					}
				</hlm-select-content>
			</hlm-select>
		</div>
	`,
})
class ScrollableHost {
	public readonly groups = GROUPS;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
	fixture.detectChanges();
}

async function until(fixture: ComponentFixture<unknown>, check: () => void): Promise<void> {
	await expect
		.poll(async () => {
			await settle(fixture);
			check();
			return true;
		})
		.toBe(true);
}

function get(selector: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(selector);
	if (element === null) throw new Error(`no element matches ${selector}`);
	return element;
}

function arrowShown(slot: 'up' | 'down'): boolean {
	return document.querySelector(`[data-slot="select-scroll-${slot}-button"]`)?.checkVisibility() ?? false;
}

function scroller(): HTMLElement {
	return get('[data-testid="content"] [role="listbox"]');
}

async function wheel(fixture: ComponentFixture<unknown>, deltaY: number): Promise<void> {
	const list = scroller();
	list.scrollTop = Math.max(0, list.scrollTop + deltaY);
	list.dispatchEvent(new Event('scroll'));
	await settle(fixture);
}

describe('HlmSelect scrolling', () => {
	it('should be scrollable [old-sel-39]', async () => {
		const fixture = TestBed.createComponent(ScrollableHost);
		await settle(fixture);

		await userEvent.click(get('[data-testid="trigger"]'));
		await until(fixture, () => {
			expect(get('[data-testid="content"]').checkVisibility()).toBe(true);
		});
		const list = scroller();
		expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
		expect(arrowShown('up')).toBe(false);

		await wheel(fixture, 200);
		await until(fixture, () => {
			expect(arrowShown('up')).toBe(true);
			expect(arrowShown('down')).toBe(true);
		});

		await wheel(fixture, 2000);
		await until(fixture, () => {
			expect(arrowShown('up')).toBe(true);
			expect(arrowShown('down')).toBe(false);
		});

		await wheel(fixture, -200);
		await until(fixture, () => {
			expect(arrowShown('up')).toBe(true);
			expect(arrowShown('down')).toBe(true);
		});
	});
});
