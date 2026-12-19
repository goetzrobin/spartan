import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { find, get, settle, until } from './brn-select-testing.test';

const ITEMS = Array.from({ length: 10 }, (_, index) => `Item ${index + 1}`);

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect multiple>
			<button brnSelectTrigger data-testid="trigger">Trigger</button>
			<div
				brnSelectPopup
				*brnSelectPortal
				data-testid="popup"
				style="position: relative; height: 120px; overflow: hidden"
			>
				<div brnSelectScrollUpArrow keepMounted data-testid="up" style="top: 0; height: 10px">up</div>
				@if (withList()) {
					<div brnSelectList data-testid="list" [id]="listId()" style="height: 100%; overflow-y: auto">
						@for (item of items; track item) {
							<div brnSelectItem style="height: 40px" [value]="item">{{ item }}</div>
						}
					</div>
				} @else {
					Popup
				}
				<div brnSelectScrollDownArrow keepMounted data-testid="down" style="bottom: 0; height: 10px">down</div>
			</div>
		</div>
	`,
})
class ListHost {
	public readonly items = ITEMS;
	public readonly withList = signal(true);
	public readonly listId = signal<string | undefined>(undefined);
}

type Fixture = ComponentFixture<ListHost>;

async function render(setup: (host: ListHost) => void = () => undefined): Promise<Fixture> {
	const fixture = TestBed.createComponent(ListHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

async function open(fixture: Fixture): Promise<void> {
	await userEvent.click(get('trigger'));
	await until(fixture, () => {
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		expect(get('popup').checkVisibility()).toBe(true);
	});
	await settle(fixture);
}

function listboxes(): HTMLElement[] {
	return Array.from(document.querySelectorAll<HTMLElement>('[role="listbox"]'));
}

describe('<Select.List />', () => {
	it('has aria attributes when no Select.List is present [sel-127]', async () => {
		const fixture = await render((host) => host.withList.set(false));
		const trigger = get('trigger');

		expect(trigger.hasAttribute('aria-controls')).toBe(false);
		expect(trigger.getAttribute('aria-expanded')).toBe('false');

		await open(fixture);
		const popup = get('popup');

		expect(listboxes()).toEqual([popup]);
		expect(popup.id).not.toBe('');
		expect(popup.getAttribute('aria-multiselectable')).toBe('true');
		expect(trigger.getAttribute('aria-controls')).toBe(popup.id);
		expect(trigger.getAttribute('aria-expanded')).toBe('true');
		expect(trigger.getAttribute('aria-haspopup')).toBe('listbox');
	});

	it('places aria attributes on Select.List instead if it is present [sel-128]', async () => {
		const fixture = await render();
		const trigger = get('trigger');

		expect(trigger.hasAttribute('aria-controls')).toBe(false);
		expect(trigger.getAttribute('aria-expanded')).toBe('false');
		expect(trigger.getAttribute('aria-haspopup')).toBe('listbox');

		await open(fixture);
		const popup = get('popup');
		const list = get('list');

		expect(listboxes()).toEqual([list]);
		expect(list.hasAttribute('aria-multiselectable')).toBe(true);
		expect(popup.getAttribute('role')).toBe('presentation');
		expect(popup.hasAttribute('aria-multiselectable')).toBe(false);
		expect(list.id).not.toBe('');
		expect(trigger.getAttribute('aria-controls')).toBe(list.id);
		expect(trigger.getAttribute('aria-controls')).not.toBe(popup.id);
		expect(trigger.getAttribute('aria-expanded')).toBe('true');
		expect(trigger.getAttribute('aria-haspopup')).toBe('listbox');
	});

	it('points the trigger at the id given to the list, and at the popup again once the list is gone', async () => {
		const fixture = await render((host) => host.listId.set('fonts'));
		await open(fixture);
		expect(get('list').id).toBe('fonts');
		expect(get('trigger').getAttribute('aria-controls')).toBe('fonts');

		fixture.componentInstance.listId.set('families');
		await until(fixture, () => {
			expect(get('trigger').getAttribute('aria-controls')).toBe('families');
		});

		fixture.componentInstance.withList.set(false);
		await until(fixture, () => {
			expect(find('list')).toBe(null);
			expect(get('popup').getAttribute('role')).toBe('listbox');
			expect(get('trigger').getAttribute('aria-controls')).toBe(get('popup').id);
		});
	});

	it('measures the popup again once its list is gone, so no arrow of the list is left showing', async () => {
		const fixture = await render();
		await open(fixture);
		const list = get('list');
		list.scrollTop = list.scrollHeight - list.clientHeight;
		await until(fixture, () => {
			expect(get('up').getAttribute('data-visible')).toBe('');
			expect(get('down').hasAttribute('data-visible')).toBe(false);
		});

		fixture.componentInstance.withList.set(false);

		await until(fixture, () => {
			const popup = get('popup');
			expect(find('list')).toBe(null);
			expect(popup.scrollTop).toBe(0);
			expect(get('up').hasAttribute('data-visible')).toBe(false);
			expect(get('down').hasAttribute('data-visible')).toBe(popup.scrollHeight > popup.clientHeight);
		});
	});

	it('measures a list added while the popup is open once its items have rendered', async () => {
		const fixture = await render((host) => host.withList.set(false));
		await open(fixture);

		fixture.componentInstance.withList.set(true);

		await until(fixture, () => {
			const list = get('list');
			expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
			expect(get('down').getAttribute('data-visible')).toBe('');
			expect(get('up').hasAttribute('data-visible')).toBe(false);
		});
	});

	it('scrolls the list and not the popup from an arrow, and keeps both arrows at the edges of the popup', async () => {
		const fixture = await render();
		await open(fixture);
		const [popup, list, up, down] = [get('popup'), get('list'), get('up'), get('down')];
		await until(fixture, () => {
			expect(down.getAttribute('data-visible')).toBe('');
			expect(up.hasAttribute('data-visible')).toBe(false);
		});

		down.dispatchEvent(new MouseEvent('mousemove', { movementX: 0, movementY: 1, bubbles: true }));
		await until(fixture, () => {
			expect(list.scrollTop).toBeGreaterThan(0);
		});
		down.dispatchEvent(new MouseEvent('mouseleave'));

		expect(popup.scrollTop).toBe(0);
		await until(fixture, () => {
			expect(up.getAttribute('data-visible')).toBe('');
		});
		const [box, upBox, downBox] = [popup, up, down].map((element) => element.getBoundingClientRect());
		expect(Math.abs((upBox?.top ?? 0) - (box?.top ?? 0))).toBeLessThanOrEqual(1);
		expect(Math.abs((downBox?.bottom ?? 0) - (box?.bottom ?? 0))).toBeLessThanOrEqual(1);
	});

	it('hides the down arrow once the list itself is scrolled to its end', async () => {
		const fixture = await render();
		await open(fixture);
		const [list, down] = [get('list'), get('down')];
		await until(fixture, () => {
			expect(down.getAttribute('data-visible')).toBe('');
		});

		list.scrollTop = list.scrollHeight - list.clientHeight;

		await until(fixture, () => {
			expect(down.hasAttribute('data-visible')).toBe(false);
			expect(get('up').getAttribute('data-visible')).toBe('');
		});
	});
});

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect>
			<button brnSelectTrigger data-testid="trigger">Trigger</button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				<div brnSelectList data-testid="first" id="first-list">
					<div brnSelectItem value="a">a</div>
				</div>
				@if (second()) {
					<div brnSelectList data-testid="second" id="second-list"></div>
				}
			</div>
		</div>
	`,
})
class TwoListsHost {
	public readonly second = signal(true);
}

describe('a second <Select.List />', () => {
	it('is ignored with an error in dev mode, and the first list stays the listbox when the second leaves', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		const fixture = TestBed.createComponent(TwoListsHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(get('trigger').getAttribute('aria-controls')).toBe('first-list');
		});
		expect(error).toHaveBeenCalledWith(
			'BrnSelectList: a second list was ignored. A select popup has one list, and the first one stays. ' +
				'Fix: remove the second `brnSelectList` from the popup.',
			get('first'),
			get('second'),
		);

		fixture.componentInstance.second.set(false);

		await until(fixture, () => {
			expect(find('second')).toBe(null);
			expect(get('trigger').getAttribute('aria-controls')).toBe('first-list');
			expect(get('popup').getAttribute('role')).toBe('presentation');
		});
		error.mockRestore();
	});
});
