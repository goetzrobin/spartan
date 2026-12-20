import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnSelectImports } from '../index';
import { accessible, get, settle, until, wait } from './brn-select-testing.test';

const CLOSE_ANIMATION =
	'@keyframes select-scroll-lock-close { to { opacity: 0; } } ' +
	'.select-scroll-lock-animated[data-ending-style] { animation: select-scroll-lock-close 100ms linear; }';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin-left: 100px; min-height: 600px" [style.padding-top]="top()">
			<div brnSelect defaultValue="b" [modal]="modal()" [alignItemWithTrigger]="align()">
				<button brnSelectTrigger data-testid="trigger" style="width: 160px">
					<brn-select-value data-testid="value" />
				</button>
				<div
					brnSelectPopup
					*brnSelectPortal
					data-testid="popup"
					[class.select-scroll-lock-animated]="animated()"
					[style.width]="width()"
				>
					<div brnSelectItem value="a" data-testid="a"><span brnSelectItemText>a</span></div>
					<div brnSelectItem value="b" data-testid="b"><span brnSelectItemText>b</span></div>
					<div brnSelectItem value="c" data-testid="c"><span brnSelectItemText>c</span></div>
				</div>
			</div>
		</div>
	`,
})
class ScrollLockHost {
	public readonly modal = signal(false);
	public readonly align = signal(true);
	public readonly top = signal('196px');
	public readonly width = signal('180px');
	public readonly animated = signal(false);
}

function isScrollLocked(): boolean {
	return document.documentElement.style.overflow === 'hidden' || document.body.style.overflow === 'hidden';
}

function pressWith(pointerType: 'mouse' | 'touch'): void {
	const trigger = get('trigger');
	trigger.dispatchEvent(new PointerEvent('pointerdown', { pointerType, bubbles: true, button: 0 }));
	trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
}

function positioner(): HTMLElement {
	const element = get('popup').closest<HTMLElement>('[data-brn-popover-positioner]');
	if (element === null) throw new Error('Select scroll lock spec: the popup has no positioner.');
	return element;
}

async function render(
	setup: (host: ScrollLockHost) => void = () => undefined,
): Promise<ComponentFixture<ScrollLockHost>> {
	const fixture = TestBed.createComponent(ScrollLockHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

async function listboxShown(fixture: ComponentFixture<unknown>): Promise<void> {
	await until(fixture, () => {
		expect(accessible('listbox')).not.toBe(null);
	});
}

describe('<Select.Positioner /> scroll lock while the popup is aligned with its trigger', () => {
	let animations: HTMLStyleElement;

	beforeEach(() => {
		animations = document.createElement('style');
		animations.textContent = CLOSE_ANIMATION;
		document.head.append(animations);
	});

	afterEach(() => {
		animations.remove();
	});

	it('locks page scroll for a non-modal select while its popup is aligned, and unlocks when it closes', async () => {
		const fixture = await render();
		expect(isScrollLocked()).toBe(false);
		pressWith('mouse');
		await until(fixture, () => {
			expect(positioner().getAttribute('data-side')).toBe('none');
		});
		expect(isScrollLocked()).toBe(true);

		get('popup').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await until(fixture, () => {
			expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
			expect(isScrollLocked()).toBe(false);
		});
	});

	it('unlocks page scroll when the aligned frame is refused and the popup falls back beside its trigger', async () => {
		const fixture = await render((host) => host.top.set('4px'));
		pressWith('mouse');
		await until(fixture, () => {
			expect(positioner().getAttribute('data-side')).toBe('bottom');
		});
		await settle(fixture);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		expect(isScrollLocked()).toBe(false);
	});

	it('leaves page scroll alone for a non-modal select that does not align its popup', async () => {
		const fixture = await render((host) => host.align.set(false));
		pressWith('mouse');
		await listboxShown(fixture);
		await settle(fixture);
		expect(isScrollLocked()).toBe(false);
	});

	it('leaves page scroll alone for a non-modal select opened by touch, which never aligns', async () => {
		const fixture = await render();
		pressWith('touch');
		await listboxShown(fixture);
		await settle(fixture);
		expect(positioner().getAttribute('data-side')).toBe('bottom');
		expect(isScrollLocked()).toBe(false);
	});

	it('keeps page scroll locked for a modal select whose aligned frame is refused', async () => {
		const fixture = await render((host) => {
			host.top.set('4px');
			host.modal.set(true);
		});
		pressWith('mouse');
		await until(fixture, () => {
			expect(positioner().getAttribute('data-side')).toBe('bottom');
		});
		await settle(fixture);
		expect(isScrollLocked()).toBe(true);
	});
});

describe('<Select.Root /> scroll locking', () => {
	let animations: HTMLStyleElement;

	beforeEach(() => {
		animations = document.createElement('style');
		animations.textContent = CLOSE_ANIMATION;
		document.head.append(animations);
	});

	afterEach(() => {
		animations.remove();
	});

	describe('interaction type tracking (openMethod)', () => {
		it('keeps touch interaction type when reopening quickly after close [sel-223]', async () => {
			const fixture = await render((host) => {
				host.modal.set(true);
				host.animated.set(true);
			});

			pressWith('touch');
			await listboxShown(fixture);

			pressWith('touch');
			await until(fixture, () => {
				expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
			});
			expect(get('popup').hasAttribute('data-ending-style')).toBe(true);

			pressWith('touch');
			await listboxShown(fixture);
			expect(get('trigger').getAttribute('aria-expanded')).toBe('true');

			await wait(30);
			await settle(fixture);

			expect(isScrollLocked()).toBe(false);
		});

		it('keeps touch positioning during the close transition [sel-224]', async () => {
			const fixture = await render((host) => host.animated.set(true));

			pressWith('touch');
			await listboxShown(fixture);
			await until(fixture, () => {
				expect(positioner().getAttribute('data-side')).toBe('bottom');
			});
			const anchored = positioner().style.transform;
			expect(anchored).toContain('translate(');
			expect(get('popup').style.height).toBe('');

			pressWith('touch');
			await until(fixture, () => {
				expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
			});

			expect(positioner().getAttribute('data-side')).toBe('bottom');
			expect(positioner().style.transform).toBe(anchored);
			expect(get('popup').style.height).toBe('');
		});

		it('keeps the selected item highlighted when reopening after a touch-driven mouseleave [sel-225]', async () => {
			const fixture = await render();

			pressWith('touch');
			await listboxShown(fixture);

			const optionB = get('b');
			optionB.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true }));
			optionB.dispatchEvent(new MouseEvent('click', { bubbles: true }));
			optionB.dispatchEvent(new MouseEvent('mouseleave', { clientX: -1, clientY: -1 }));

			await until(fixture, () => {
				expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
			});

			pressWith('touch');

			await until(fixture, () => {
				expect(get('b').hasAttribute('data-highlighted')).toBe(true);
			});
		});
	});

	describe('touch scroll lock', () => {
		it('applies scroll lock when a touch-opened popup covers the viewport width [sel-227]', async () => {
			const fixture = await render((host) => {
				host.modal.set(true);
				host.width.set('calc(100vw - 10px)');
			});

			pressWith('touch');
			await listboxShown(fixture);

			await until(fixture, () => {
				expect(isScrollLocked()).toBe(true);
			});
		});

		it('does not apply scroll lock when a touch-opened popup is narrower than the viewport [sel-228]', async () => {
			const fixture = await render((host) => {
				host.modal.set(true);
				host.width.set('240px');
			});

			pressWith('touch');
			await listboxShown(fixture);
			await settle(fixture);

			expect(isScrollLocked()).toBe(false);
		});
	});
});
