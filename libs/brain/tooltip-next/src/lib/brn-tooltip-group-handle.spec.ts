import { ChangeDetectionStrategy, Component, Directive, input, inputBinding } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnTooltipImports, createBrnTooltipHandle, provideBrnTooltipConfig } from '../index';

@Directive({ selector: '[brnTestLongGroup]', providers: [provideBrnTooltipConfig({ timeout: 30_000 })] })
class LongGroup {}

@Directive({ selector: '[brnTestGroup]', providers: [provideBrnTooltipConfig({})] })
class DefaultGroup {}

@Component({
	imports: [BrnTooltipImports, LongGroup, DefaultGroup],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 150px; display: flex; gap: 32px">
			@if (reopen()) {
				<span brnTestLongGroup>
					<button brnTooltipTrigger [handle]="handle" data-testid="first">First</button>
					<span brnTooltip>
						<button brnTooltipTrigger [delay]="0" data-testid="other">Other</button>
						<span brnTooltipPopup *brnTooltipPortal>Other content</span>
					</span>
				</span>
			} @else {
				<button brnTooltipTrigger [handle]="handle" data-testid="first">First</button>
				<span brnTooltip>
					<button brnTooltipTrigger [delay]="0" data-testid="other">Other</button>
					<span brnTooltipPopup *brnTooltipPortal>Other content</span>
				</span>
			}
			<span brnTestGroup>
				<button brnTooltipTrigger [handle]="handle" data-testid="second">Second</button>
			</span>
			<span brnTooltip [handle]="handle">
				<span brnTooltipPopup *brnTooltipPortal>Shared content</span>
			</span>
		</div>
	`,
})
class SharedHost {
	public readonly reopen = input.required<boolean>();
	public readonly handle = createBrnTooltipHandle();
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>, ms = 0): Promise<void> {
	if (ms > 0) await new Promise((resolve) => setTimeout(resolve, ms));
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

const popupOpen = (id: string) => get(id).hasAttribute('data-popup-open');

describe('BrnTooltip groups with a shared handle', () => {
	it.each([
		{ name: 'moves from a standalone trigger', reopen: false },
		{ name: 'reopens during the previous group timeout', reopen: true },
	])('keeps the new group independent when a shared tooltip $name [tt-201]', async ({ reopen }) => {
		const fixture = TestBed.createComponent(SharedHost, { bindings: [inputBinding('reopen', () => reopen)] });
		const { handle } = fixture.componentInstance;
		await settle(fixture);

		get('first').focus();
		await settle(fixture);
		expect(popupOpen('first')).toBe(true);
		if (reopen) {
			handle.close();
			await settle(fixture);
		}
		expect(handle.isOpen()).toBe(!reopen);

		get('second').focus();
		await settle(fixture);
		expect(popupOpen('first')).toBe(false);
		expect(popupOpen('second')).toBe(true);

		get('other').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		get('other').dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
		await settle(fixture, 20);
		expect(popupOpen('other')).toBe(true);
		expect(popupOpen('second')).toBe(true);
		fixture.destroy();
	});
});
