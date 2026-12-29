import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { activeItem, field, press } from './brn-menu-filter-testing.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnMenu
			brnMenuFilterProvider
			[(open)]="open"
			[modal]="false"
			[keepMounted]="true"
			[disabled]="disabled()"
			[skipDisabled]="skipDisabled()"
			[autoHighlight]="autoHighlight()"
			[value]="value()"
			(valueChange)="changed($event)"
		>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<input brnMenuInput aria-label="Filter" data-testid="input" />
				<button brnMenuClear data-testid="clear">x</button>
				<div brnMenuList>
					<div brnMenuItem>Rename</div>
					<div brnMenuItem [style.display]="styled()" (click)="ran()">Secret</div>
					<div [style.display]="wrapped()"><div brnMenuItem (click)="ran()">Internal</div></div>
					<button brnMenuItem [disabled]="locked()" [focusableWhenDisabled]="false" (click)="ran()">Locked</button>
					<div brnMenuItem [style.visibility]="'hidden'" (click)="ran()">Unseen</div>
					<div brnMenuItem [attr.hidden]="attribute()" (click)="ran()">Archive</div>
					<div brnMenuItem>Delete</div>
				</div>
			</div>
		</div>
	`,
})
class UnreachableHost {
	public readonly open = signal(true);
	public readonly disabled = signal(false);
	public readonly skipDisabled = signal(false);
	public readonly styled = signal('none');
	public readonly wrapped = signal('none');
	public readonly locked = signal(true);
	public readonly attribute = signal<string | null>(null);
	public readonly autoHighlight = signal(false);
	public readonly value = signal<string | undefined>(undefined);
	public readonly ran = vi.fn<() => void>();
	public readonly changed = vi.fn<(value: string) => void>();
}

const IME_KEY_CODE = 229;

function composingKey(key: string): KeyboardEvent {
	return new KeyboardEvent('keydown', { key, keyCode: IME_KEY_CODE, bubbles: true, cancelable: true });
}

function edit(value: string): void {
	field().value = value;
	field().dispatchEvent(new InputEvent('input', { bubbles: true }));
}

describe('what the keys of the filter input reach', () => {
	let fixture: ComponentFixture<UnreachableHost>;
	let host: UnreachableHost;

	async function render(setUp: (host: UnreachableHost) => void = () => undefined): Promise<void> {
		fixture = TestBed.createComponent(UnreachableHost);
		host = fixture.componentInstance;
		setUp(host);
		await settle(fixture);
	}

	async function renderFocused(setUp?: (host: UnreachableHost) => void): Promise<void> {
		await render(setUp);
		await until(fixture, () => expect(focused()).toBe('input'));
	}

	it('steps over items hidden with CSS, on themselves or around them, and natively disabled ones', async () => {
		await renderFocused();
		host.attribute.set('');
		await settle(fixture);
		await press(fixture, '{ArrowDown}');
		expect(activeItem()).toBe('Rename');
		await press(fixture, '{ArrowDown}');
		expect(activeItem()).toBe('Delete');
		await press(fixture, '{ArrowUp}');
		expect(activeItem()).toBe('Rename');
	});

	it('highlights nothing, and Enter runs nothing, when a query leaves only an item hidden with CSS', async () => {
		await renderFocused();
		await press(fixture, 'secret{ArrowDown}');
		expect(activeItem()).toBeNull();
		await press(fixture, '{Enter}');
		expect(host.ran).not.toHaveBeenCalled();
	});

	it('reaches such an item as soon as its style shows it, without any other change', async () => {
		await renderFocused();
		host.styled.set('block');
		host.wrapped.set('block');
		host.locked.set(false);
		await settle(fixture);
		await press(fixture, '{ArrowDown}{ArrowDown}');
		expect(activeItem()).toBe('Secret');
		await press(fixture, '{ArrowDown}');
		expect(activeItem()).toBe('Internal');
		await press(fixture, '{ArrowDown}');
		expect(activeItem()).toBe('Locked');
	});

	it('does not run a highlighted item with Enter once the page no longer shows it', async () => {
		await renderFocused((created) => created.styled.set('block'));
		await press(fixture, '{ArrowDown}{ArrowDown}');
		expect(activeItem()).toBe('Secret');
		host.styled.set('none');
		await settle(fixture);
		await press(fixture, '{Enter}');
		expect(host.ran).not.toHaveBeenCalled();
		expect(host.open()).toBe(true);
	});

	it('does not run the first match with Enter when autoHighlight highlighted one the page does not show', async () => {
		await renderFocused((created) => created.autoHighlight.set(true));
		await press(fixture, 'secret');
		expect(activeItem()).toBe('Secret');
		await press(fixture, '{Enter}');
		expect(host.ran).not.toHaveBeenCalled();
	});

	it.each([
		['typed', () => edit('ren')],
		['cleared', () => get('clear').click()],
	])('reaches an item a query just %s shows, before the page has rendered it', async (_, change) => {
		await renderFocused();
		await press(fixture, 'del');
		change();
		field().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
		await settle(fixture);
		expect(activeItem()).toBe('Rename');
	});

	it('reaches the items once a disabled menu that stays mounted is enabled', async () => {
		await render((created) => {
			created.open.set(false);
			created.disabled.set(true);
			created.skipDisabled.set(true);
		});
		host.disabled.set(false);
		await settle(fixture);
		host.open.set(true);
		await until(fixture, () => expect(focused()).toBe('input'));
		await press(fixture, '{ArrowDown}');
		expect(activeItem()).toBe('Rename');
	});

	it.each(['ArrowDown', 'ArrowUp', 'Home', 'End', 'Tab'])('leaves %s to the IME while it composes', async (key) => {
		await renderFocused();
		await press(fixture, '{ArrowDown}');
		const event = composingKey(key);
		field().dispatchEvent(event);
		await settle(fixture);
		expect(event.defaultPrevented).toBe(false);
		expect(activeItem()).toBe('Rename');
		expect(host.open()).toBe(true);
		expect(find('popup')).not.toBeNull();
	});

	it('reports a composed text once when the browser sends its input event after the composition', async () => {
		await renderFocused();
		field().value = '名';
		field().dispatchEvent(new CompositionEvent('compositionend', { data: '名', bubbles: true }));
		edit('名');
		await settle(fixture);
		expect(host.changed.mock.calls).toEqual([['名']]);
	});

	it('reports the composed text again when it is pasted after the query was cleared', async () => {
		await renderFocused();
		field().value = '名';
		field().dispatchEvent(new CompositionEvent('compositionend', { data: '名', bubbles: true }));
		await settle(fixture);
		get('clear').click();
		await settle(fixture);
		edit('名');
		await settle(fixture);
		expect(host.changed.mock.calls).toEqual([['名'], [''], ['名']]);
		expect(field().value).toBe('名');
	});

	it('reports the composed text again when it is pasted after the app emptied the query', async () => {
		await renderFocused((created) => created.value.set(''));
		field().value = '名';
		field().dispatchEvent(new CompositionEvent('compositionend', { data: '名', bubbles: true }));
		host.value.set('名');
		await settle(fixture);
		host.value.set('');
		await settle(fixture);
		edit('名');
		expect(host.changed.mock.calls).toEqual([['名'], ['名']]);
	});

	it('reports a composition that ends empty once when the browser sends its input event after it', async () => {
		await renderFocused();
		edit('a');
		await settle(fixture);
		field().value = '';
		field().dispatchEvent(new CompositionEvent('compositionend', { data: '', bubbles: true }));
		edit('');
		await settle(fixture);
		expect(host.changed.mock.calls).toEqual([['a'], ['']]);
	});

	it('reports nothing more when the app empties the query before the browser repeats the text', async () => {
		await renderFocused((created) => created.value.set(''));
		field().value = 'tag';
		field().dispatchEvent(new CompositionEvent('compositionend', { data: 'tag', bubbles: true }));
		host.value.set('tag');
		fixture.detectChanges();
		host.value.set('');
		fixture.detectChanges();
		expect(field().value).toBe('');
		edit('');
		await settle(fixture);
		expect(host.changed.mock.calls).toEqual([['tag']]);
		expect(field().value).toBe('');
	});

	it('reports an emptied input after a press in it, once the app emptied and filled the query', async () => {
		await renderFocused((created) => created.value.set(''));
		field().value = 'tag';
		field().dispatchEvent(new CompositionEvent('compositionend', { data: 'tag', bubbles: true }));
		for (const value of ['tag', '', 'ren']) {
			host.value.set(value);
			await settle(fixture);
		}
		await userEvent.click(field());
		edit('');
		await settle(fixture);
		expect(host.changed.mock.calls).toEqual([['tag'], ['']]);
	});

	it('reports a composed text once when the app rewrites it before the browser repeats it', async () => {
		await renderFocused((created) => created.value.set(''));
		field().value = 'NAME';
		field().dispatchEvent(new CompositionEvent('compositionend', { data: 'NAME', bubbles: true }));
		host.value.set('name');
		fixture.detectChanges();
		edit('NAME');
		await settle(fixture);
		expect(host.changed.mock.calls).toEqual([['NAME']]);
		expect(field().value).toBe('name');
	});

	it('reports it once, too, when the app that controls the query rejects it', async () => {
		await renderFocused((created) => created.value.set(''));
		field().value = '名';
		field().dispatchEvent(new CompositionEvent('compositionend', { data: '名', bubbles: true }));
		edit('名');
		await settle(fixture);
		expect(host.changed.mock.calls).toEqual([['名']]);
		expect(field().value).toBe('');
	});

	it('reports each of two edits that arrive before the app has answered the first', async () => {
		await renderFocused((created) => created.value.set(''));
		edit('a');
		edit('');
		await settle(fixture);
		expect(host.changed.mock.calls).toEqual([['a'], ['']]);
	});
});
