import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { type BrnMenuAutoHighlight, BrnMenuImports } from '../index';
import { press } from './brn-menu-filter-testing.test';
import { find, focused, get, hover, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnMenu
			brnMenuFilterProvider
			[autoHighlight]="autoHighlight()"
			[(open)]="open"
			[modal]="false"
			data-testid="menu"
		>
			<button brnMenuTrigger [openOnHover]="true" [delay]="0" data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				@for (name of inputs(); track name) {
					<input brnMenuInput [attr.aria-label]="name" data-testid="input" />
				}
				<div brnMenuList>
					<div brnMenuItem data-testid="apple">Apple</div>
					<div brnMenuCheckboxItem [defaultChecked]="true" data-testid="checkbox">Details</div>
					<div brnMenuRadioGroup defaultValue="date">
						<div brnMenuRadioItem value="date" data-testid="radio">Date</div>
					</div>
					<a brnMenuItem href="#docs" data-testid="link">Documentation</a>
					<div brnSubmenu brnMenuFilterProvider>
						<div brnSubmenuTrigger data-testid="more">More actions</div>
						<div brnMenuPopup *brnMenuPortal>
							<input brnMenuInput aria-label="Filter more actions" data-testid="more-input" />
							<div brnMenuList><div brnMenuItem data-testid="share">Share</div></div>
						</div>
					</div>
					<div brnSubmenu>
						<div brnSubmenuTrigger data-testid="plain">Plain submenu</div>
						<div brnMenuPopup *brnMenuPortal><div brnMenuItem>Copy</div></div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class WebKitHost {
	public readonly open = signal<boolean | undefined>(true);
	public readonly autoHighlight = signal<BrnMenuAutoHighlight>(false);
	public readonly inputs = signal<readonly string[]>(['first']);
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [defaultOpen]="true" [modal]="false">
			<button brnMenuTrigger>Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup"><div brnMenuItem data-testid="apple">Apple</div></div>
		</div>
	`,
})
class PlainHost {}

const selected = () =>
	[...document.querySelectorAll<HTMLElement>('[aria-selected]')].map((item) => item.dataset['testid']);

describe('a filterable menu in WebKit', () => {
	let fixture: ComponentFixture<WebKitHost>;

	beforeEach(() => {
		const supports = CSS.supports.bind(CSS);
		vi.spyOn(CSS, 'supports').mockImplementation((...asked: readonly string[]) => {
			const [property = '', value] = asked;
			if (property === '-webkit-backdrop-filter') return true;
			return value === undefined ? supports(property) : supports(property, value);
		});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	async function render(setUp: (host: WebKitHost) => void = () => undefined): Promise<void> {
		fixture = TestBed.createComponent(WebKitHost);
		setUp(fixture.componentInstance);
		await settle(fixture);
		await until(fixture, () => expect(focused()).toBe('input'));
	}

	it('marks only the highlighted item, while the input has the focus [menu-339]', async () => {
		await render();
		expect(selected()).toEqual([]);
		await press(fixture, '{ArrowDown}');
		expect(selected()).toEqual(['apple']);
		expect(get('apple').getAttribute('aria-selected')).toBe('true');
		await press(fixture, '{ArrowDown}');
		expect(selected()).toEqual(['checkbox']);
		get('input').blur();
		await settle(fixture);
		expect(selected()).toEqual([]);
		get('input').focus();
		await settle(fixture);
		expect(selected()).toEqual(['checkbox']);
	});

	it('marks the item again once an input that replaced the focused one has the focus [menu-341]', async () => {
		await render();
		await press(fixture, '{ArrowDown}');
		fixture.componentInstance.inputs.set(['second']);
		await settle(fixture);
		get('input').blur();
		await settle(fixture);
		expect(selected()).toEqual([]);
		get('input').focus();
		await settle(fixture);
		expect(selected()).toEqual(['apple']);
		await press(fixture, '{ArrowDown}');
		expect(selected()).toEqual(['checkbox']);
	});

	it('marks nothing while an input that replaced the focused one has no focus [menu-342]', async () => {
		await render();
		await press(fixture, '{ArrowDown}');
		expect(selected()).toEqual(['apple']);
		const input = get('input');
		fixture.componentInstance.inputs.set(['second']);
		await settle(fixture);
		expect(get('input')).not.toBe(input);
		expect(focused()).not.toBe('input');
		expect(selected()).toEqual([]);
	});

	it('marks nothing once the input is gone [menu-343]', async () => {
		await render();
		await press(fixture, '{ArrowDown}');
		expect(selected()).toEqual(['apple']);
		fixture.componentInstance.inputs.set([]);
		await settle(fixture);
		expect(find('input')).toBeNull();
		expect(get('apple').checkVisibility()).toBe(true);
		expect(selected()).toEqual([]);
	});

	it('marks nothing when hover opens it again and the input has no focus [menu-344]', async () => {
		await render((host) => {
			host.autoHighlight.set('always');
		});
		await until(fixture, () => expect(selected()).toEqual(['apple']));
		fixture.componentInstance.open.set(false);
		await until(fixture, () => expect(find('input')).toBeNull());
		get('trigger').blur();
		hover(get('trigger'));
		await until(fixture, () => expect(find('input')).not.toBeNull());
		await settle(fixture);
		expect(focused()).not.toBe('input');
		expect(selected()).toEqual([]);
	});

	it('keeps what a checkbox and a radio item say about being checked [menu-345]', async () => {
		await render();
		await press(fixture, '{ArrowDown}{ArrowDown}');
		expect(selected()).toEqual(['checkbox']);
		expect(get('checkbox').getAttribute('aria-checked')).toBe('true');
		await press(fixture, '{ArrowDown}');
		expect(selected()).toEqual(['radio']);
		expect(get('radio').getAttribute('aria-checked')).toBe('true');
	});

	it('marks links and submenu triggers [menu-346]', async () => {
		await render();
		await press(fixture, '{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');
		for (const name of ['link', 'more', 'plain']) {
			expect(selected()).toEqual([name]);
			expect(get('input').getAttribute('aria-activedescendant')).toBe(get(name).id);
			await press(fixture, '{ArrowDown}');
		}
	});

	it('marks the items of a submenu while its input has the focus [menu-347]', async () => {
		await render();
		await press(fixture, '{ArrowUp}{ArrowUp}{ArrowRight}');
		await until(fixture, () => expect(focused()).toBe('more-input'));
		await until(fixture, () => expect(selected()).toEqual(['share']));
		await press(fixture, '{ArrowUp}');
		expect(selected()).toEqual([]);
		await press(fixture, '{ArrowDown}');
		expect(selected()).toEqual(['share']);
		expect(get('more-input').getAttribute('aria-activedescendant')).toBe(get('share').id);
	});

	it('passes the focus through the popup when an arrow key returns to the input [menu-777]', async () => {
		await render();
		await press(fixture, '{ArrowDown}');
		const passed: (string | undefined)[] = [];
		get('popup').addEventListener(
			'focusin',
			(event) => {
				passed.push(event.target instanceof HTMLElement ? event.target.dataset['testid'] : undefined);
			},
			true,
		);
		await press(fixture, '{ArrowUp}');
		expect(get('input').hasAttribute('aria-activedescendant')).toBe(false);
		expect(passed).toEqual(['popup', 'input']);
		expect(focused()).toBe('input');
	});

	it('leaves the items of a plain menu alone [menu-348]', async () => {
		const plain = TestBed.createComponent(PlainHost);
		await settle(plain);
		await until(plain, () => expect(focused()).toBe('popup'));
		await press(plain, '{ArrowDown}');
		expect(focused()).toBe('apple');
		expect(selected()).toEqual([]);
	});
});

it('says nothing about selection in another engine', async () => {
	const fixture = TestBed.createComponent(WebKitHost);
	await settle(fixture);
	await until(fixture, () => expect(focused()).toBe('input'));
	await press(fixture, '{ArrowDown}');
	expect(get('apple').hasAttribute('data-highlighted')).toBe(true);
	expect(selected()).toEqual([]);
});
