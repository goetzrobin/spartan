import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenubarImports } from '@spartan-ng/brain/menubar-next';
import { userEvent } from 'vitest/browser';
import { find, get } from './brn-menu-testing.test';

const EXIT_HELD = `
	@keyframes brn-menu-cooldown-exit { from { opacity: 1; } to { opacity: 0.01; } }
	[data-testid^='cooldown-menu-'][data-ending-style] { animation: brn-menu-cooldown-exit 100s linear forwards !important; }
`;

const MENU = 'display: block; width: 140px; height: 80px; background: white';

@Component({
	imports: [BrnMenubarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenubar orientation="vertical" style="display: flex; flex-direction: column; gap: 4px; width: 120px">
			<div brnMenubarMenu side="right" align="start">
				<button brnMenubarTrigger [cooldown]="cooldown()" data-testid="cooldown-trigger-a" style="height: 32px">
					Trigger A
				</button>
				<div brnMenuPopup *brnMenuPortal data-testid="cooldown-menu-a" style="${MENU}">
					<div brnMenuItem>A Item 1</div>
				</div>
			</div>
			<div brnMenubarMenu side="right" align="start">
				<button brnMenubarTrigger [cooldown]="cooldown()" data-testid="cooldown-trigger-b" style="height: 32px">
					Trigger B
				</button>
				<div brnMenuPopup *brnMenuPortal data-testid="cooldown-menu-b" style="${MENU}">
					<div brnMenuItem>B Item 1</div>
				</div>
			</div>
		</div>
	`,
})
class CooldownGroupHost {
	public readonly cooldown = signal(300);
}

function recordAnimationStates(element: HTMLElement): string[] {
	const snapshot = () =>
		['data-open', 'data-ending-style', 'data-instant'].filter((name) => element.hasAttribute(name)).join(' ');
	const states = [snapshot()];
	new MutationObserver(() => {
		const current = snapshot();
		if (current !== states.at(-1)) states.push(current);
	}).observe(element, { attributes: true });
	return states;
}

const frame = () =>
	new Promise<void>((resolve) => {
		requestAnimationFrame(() => {
			resolve();
		});
	});

const FRAMES = 300;

describe('BrnMenubar trigger group cooldown', () => {
	let fixture: ComponentFixture<CooldownGroupHost>;

	async function settle(): Promise<void> {
		for (let pass = 0; pass < 3; pass++) {
			fixture.detectChanges();
			await fixture.whenStable();
			await frame();
		}
	}

	async function until(check: () => void): Promise<void> {
		for (let left = FRAMES; ; left--) {
			fixture.detectChanges();
			await fixture.whenStable();
			try {
				check();
				return;
			} catch (error) {
				if (left === 0) throw error;
			}
			await frame();
		}
	}

	const style = document.createElement('style');
	style.textContent = EXIT_HELD;

	beforeEach(() => {
		document.head.append(style);
	});

	async function render(cooldown: number): Promise<void> {
		fixture = TestBed.createComponent(CooldownGroupHost);
		fixture.componentInstance.cooldown.set(cooldown);
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		await settle();
	}

	async function pressFarPoint(): Promise<void> {
		const backdrop = [...document.querySelectorAll<HTMLElement>('[data-brn-popover-backdrop]')].at(-1);
		if (backdrop === undefined) throw new Error('no backdrop to press');
		await userEvent.click(backdrop, { position: { x: 5, y: 400 } });
	}

	async function openThenExitMenuA(): Promise<void> {
		await userEvent.click(get('cooldown-trigger-a'));
		await until(() => expect(find('cooldown-menu-a')).not.toBe(null));
		await pressFarPoint();
		await until(() => expect(get('cooldown-menu-a').hasAttribute('data-ending-style')).toBe(true));
	}

	async function openMenuB(by: 'hover' | 'press'): Promise<void> {
		if (by === 'hover') await userEvent.hover(get('cooldown-trigger-b'));
		else await userEvent.click(get('cooldown-trigger-b'));
		await until(() => expect(find('cooldown-menu-b')).not.toBe(null));
	}

	afterEach(() => {
		vi.useRealTimers();
		fixture.destroy();
		style.remove();
	});

	it('drops the exiting menu when its replacement opens within the cooldown [ngmenu-1]', async () => {
		await render(300);
		await openThenExitMenuA();
		await openMenuB('hover');
		await settle();
		expect(find('cooldown-menu-a')).toBe(null);
	});

	it('marks the incoming menu as an instant transition [ngmenu-2]', async () => {
		await render(300);
		await openThenExitMenuA();
		await openMenuB('hover');
		expect(get('cooldown-menu-b').hasAttribute('data-instant')).toBe(true);
	});

	it('keeps an instantly-shown menu instant until it is actually exiting [ngmenu-3]', async () => {
		await render(300);
		await openThenExitMenuA();
		await openMenuB('hover');
		const menuB = get('cooldown-menu-b');
		expect(menuB.hasAttribute('data-instant')).toBe(true);
		const states = recordAnimationStates(menuB);
		await pressFarPoint();
		await until(() => expect(menuB.hasAttribute('data-ending-style')).toBe(true));
		expect(states.filter((state) => state.includes('data-open') && !state.includes('data-instant'))).toEqual([]);
	});

	it('leaves the exiting menu to finish when no cooldown is configured [ngmenu-4]', async () => {
		await render(0);
		await openThenExitMenuA();
		await openMenuB('press');
		await settle();
		expect(find('cooldown-menu-a')).not.toBe(null);
	});
});
