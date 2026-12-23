import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type BrnMenuAutoHighlight, BrnMenuImports } from '../index';
import { activeItem, field, press, shownItems } from './brn-menu-filter-testing.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

const EXIT = `
	@keyframes brn-menu-filter-conformance-exit { to { opacity: 0; } }
	.exits[data-ending-style] { animation: brn-menu-filter-conformance-exit 10s linear forwards !important; }
`;

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form #box data-testid="form" (submit)="submitted($event)">
			<div
				brnMenu
				brnMenuFilterProvider
				[open]="open()"
				[modal]="false"
				[autoHighlight]="autoHighlight()"
				[defaultValue]="defaultValue()"
				(valueChangeDetails)="changed($event.value, $event.reason)"
				(openChange)="opened($event)"
			>
				<button type="button" brnMenuTrigger data-testid="trigger">Actions</button>
				<div brnMenuPopup *brnMenuPortal="let ctx; container: box" data-testid="popup" [class.exits]="exits()">
					<input brnMenuInput aria-label="Filter" data-testid="input" (focus)="inputFocused()" />
					<div brnMenuList data-testid="list">
						<div brnMenuItem data-testid="alpha" (click)="alphaClicked()">Alpha</div>
						<div brnMenuItem data-testid="beta">Beta</div>
						<div brnMenuItem data-testid="gamma">Gamma</div>
					</div>
				</div>
			</div>
			<button type="submit">Submit</button>
		</form>
	`,
})
class ConformanceHost {
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly autoHighlight = signal<BrnMenuAutoHighlight>(false);
	public readonly defaultValue = signal('');
	public readonly exits = signal(false);
	public readonly changed = vi.fn<(value: string, reason: string) => void>();
	public readonly opened = vi.fn<(open: boolean) => void>();
	public readonly inputFocused = vi.fn<() => void>();
	public readonly alphaClicked = vi.fn<() => void>();
	public readonly submitted = vi.fn<(event: Event) => void>((event) => {
		event.preventDefault();
	});
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu brnMenuFilterProvider [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal aria-label="Explicit popup" data-testid="popup">
				<input brnMenuInput aria-label="Filter" data-testid="input" />
				<div brnMenuList aria-label="Explicit list" data-testid="list"><div brnMenuItem>Alpha</div></div>
			</div>
		</div>
	`,
})
class LabelledHost {}

const FINGER = { width: 20, height: 20, pressure: 0.5 };
const SCREEN_READER = { width: 0.333, height: 0.333, pressure: 0 };

function openWithPointer(init: PointerEventInit): void {
	const trigger = get('trigger');
	trigger.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, ...init }));
	trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, detail: 1 }));
	trigger.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, ...init }));
	trigger.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, detail: 1 }));
	trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
}

describe('filterable popup conformance', () => {
	let fixture: ComponentFixture<ConformanceHost>;
	let host: ConformanceHost;

	async function render(setUp: (host: ConformanceHost) => void = () => undefined): Promise<void> {
		fixture = TestBed.createComponent(ConformanceHost);
		host = fixture.componentInstance;
		setUp(host);
		await settle(fixture);
		get('trigger').focus();
	}

	async function open(): Promise<void> {
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(focused()).toBe('input'));
	}

	describe('input focus on open', () => {
		for (const [pointerType, focuses] of [
			['mouse', true],
			['touch', false],
			['pen', false],
		] as const) {
			it(`${focuses ? 'focuses' : 'does not focus'} the input for a ${pointerType} open [menu-680]`, async () => {
				await render();
				openWithPointer({ pointerType, ...FINGER });
				await until(fixture, () => expect(find('input')).not.toBeNull());
				await settle(fixture, 50);
				expect(focused() === 'input').toBe(focuses);
				expect(host.inputFocused.mock.calls.length > 0).toBe(focuses);
				expect(field().hasAttribute('aria-activedescendant')).toBe(false);
			});
		}

		it('focuses the input when a screen reader touch press opens [menu-681]', async () => {
			await render();
			openWithPointer({ pointerType: 'touch', ...SCREEN_READER });
			await until(fixture, () => expect(focused()).toBe('input'));
		});
	});

	it('uses an explicit label from the popup and from the list [menu-682]', async () => {
		const labelled = TestBed.createComponent(LabelledHost);
		await settle(labelled);
		await userEvent.click(get('trigger'));
		await until(labelled, () => expect(focused()).toBe('input'));
		for (const [part, label] of [
			['popup', 'Explicit popup'],
			['list', 'Explicit list'],
		] as const) {
			expect(get(part).getAttribute('aria-label')).toBe(label);
			expect(get(part).hasAttribute('aria-labelledby')).toBe(false);
		}
	});

	describe('a controlled open', () => {
		it('does not highlight an item after a keyboard open [menu-683]', async () => {
			await render((created) => {
				created.opened.mockImplementation((next) => {
					created.open.set(next);
				});
				created.open.set(false);
			});
			await press(fixture, '{ArrowDown}');
			await until(fixture, () => expect(activeItem()).toBe('Alpha'));

			host.open.set(false);
			await until(fixture, () => expect(find('input')).toBeNull());
			host.open.set(true);

			await until(fixture, () => expect(find('input')).not.toBeNull());
			await settle(fixture);
			expect(activeItem()).toBeNull();
		});

		it('does not highlight an item after a keyboard open the app ignored [menu-690]', async () => {
			await render((created) => {
				created.open.set(false);
			});
			await press(fixture, '{ArrowDown}');
			expect(host.opened).toHaveBeenCalledWith(true);
			expect(find('popup')).toBeNull();

			host.open.set(true);

			await until(fixture, () => expect(find('input')).not.toBeNull());
			await settle(fixture);
			expect(activeItem()).toBeNull();
		});
	});

	describe('in a form', () => {
		it('does not submit it with Enter while nothing is highlighted [menu-684]', async () => {
			await render();
			await open();
			expect(field().closest('form')).toBe(get('form'));
			await press(fixture, 'zz');
			expect(activeItem()).toBeNull();
			const prevented = vi.fn<(prevented: boolean) => void>();
			field().addEventListener('keydown', (event) => {
				prevented(event.defaultPrevented);
			});
			await press(fixture, '{Enter}');
			expect(prevented).toHaveBeenCalledExactlyOnceWith(true);
			expect(host.submitted).not.toHaveBeenCalled();
		});

		it('names the input "search" and leaves it out of the form [menu-685]', async () => {
			await render();
			await open();
			await press(fixture, 'zz');
			expect(field().value).toBe('zz');
			expect(field().name).toBe('search');
			expect(field().form).toBeNull();
			const form = get('form');
			if (!(form instanceof HTMLFormElement)) throw new Error('the form is no form');
			expect([...new FormData(form).values()]).not.toContain('zz');
		});
	});

	it('keeps the automatic highlight when typing moves it out from under the pointer [menu-686]', async () => {
		await render((created) => {
			created.autoHighlight.set(true);
		});
		await open();
		await press(fixture, 'a');
		const gamma = get('gamma');
		await userEvent.hover(gamma);
		await until(fixture, () => expect(activeItem()).toBe('Gamma'));

		await press(fixture, 'm');
		expect(shownItems()).toEqual(['Gamma']);
		gamma.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
		await settle(fixture);

		expect(activeItem()).toBe('Gamma');
	});

	describe('Space in the input', () => {
		it('activates the highlighted item while the input is empty [menu-687]', async () => {
			await render();
			await open();
			await press(fixture, '{ArrowDown}');
			expect(activeItem()).toBe('Alpha');
			const input = field();
			await press(fixture, ' ');
			expect(host.alphaClicked).toHaveBeenCalledOnce();
			expect(input.value).toBe('');
			await until(fixture, () => expect(find('popup')).toBeNull());
		});

		it('does nothing while the input is empty and no item is highlighted [menu-688]', async () => {
			await render();
			await open();
			expect(activeItem()).toBeNull();
			await press(fixture, ' ');
			expect(field().value).toBe('');
			expect(host.alphaClicked).not.toHaveBeenCalled();
			expect(get('popup').checkVisibility()).toBe(true);
		});

		it('types into a non-empty input with a highlighted item [menu-689]', async () => {
			await render();
			await open();
			await press(fixture, 'al{ArrowDown}');
			expect(activeItem()).toBe('Alpha');
			await press(fixture, ' ');
			expect(field().value).toBe('al ');
			expect(host.alphaClicked).not.toHaveBeenCalled();
		});
	});

	describe('while the popup animates out, with the focus put back in the input: ours returns it when the close starts', () => {
		const style = document.createElement('style');

		beforeEach(() => {
			style.textContent = EXIT;
			document.head.append(style);
		});

		afterEach(() => {
			style.remove();
		});

		async function openWithKeyboardAndClose(query = ''): Promise<void> {
			await render((created) => {
				created.exits.set(true);
				created.defaultValue.set(query);
			});
			await press(fixture, '{ArrowDown}');
			await until(fixture, () => expect(focused()).toBe('input'));
			await until(fixture, () => expect(activeItem()).toBe('Alpha'));
			await press(fixture, '{Escape}');
			expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
			field().focus();
		}

		it('highlights nothing when a press on the trigger closes it [menu-215]', async () => {
			await render((created) => {
				created.exits.set(true);
			});
			await open();
			get('trigger').focus();
			await settle(fixture);
			expect(activeItem()).toBeNull();
			await userEvent.click(get('trigger'));
			await until(fixture, () => expect(get('popup').hasAttribute('data-ending-style')).toBe(true));
			expect(activeItem()).toBeNull();
			await settle(fixture, 50);
			expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
			expect(activeItem()).toBeNull();
		});

		for (const key of ['ArrowDown', 'ArrowUp', 'Enter', 'End']) {
			it(`ignores ${key} in the input [menu-695]`, async () => {
				await openWithKeyboardAndClose();
				const active = field().getAttribute('aria-activedescendant');
				await press(fixture, `{${key}}`);
				expect(host.opened.mock.calls).toEqual([[true], [false]]);
				expect(host.alphaClicked).not.toHaveBeenCalled();
				expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
				expect(field().getAttribute('aria-activedescendant')).toBe(active);
			});
		}

		for (const [name, query, matches] of [
			['an empty query', '', 3],
			['a query', 'al', 1],
		] as const) {
			it(`ignores text typed in the input with ${name} [menu-696]`, async () => {
				await openWithKeyboardAndClose(query);
				expect(field().value).toBe(query);
				expect(shownItems()).toHaveLength(matches);
				const before = [...host.changed.mock.calls];
				await press(fixture, 'm');
				expect(host.changed.mock.calls).toEqual(before);
				expect(field().value).toBe(query);
				expect(shownItems()).toHaveLength(matches);
			});
		}
	});
});
