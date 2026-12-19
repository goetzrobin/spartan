import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { find, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [multiple]="multiple()" [(value)]="value">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value placeholder="Select one" /></button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				@for (item of items(); track item) {
					<div brnSelectItem [value]="item" [disabled]="item === disabledItem()">{{ item }}</div>
				}
			</div>
		</div>
		<button data-testid="after">after</button>
	`,
})
class KeyboardHost {
	public readonly multiple = signal(false);
	public readonly value = signal<unknown>(null);
	public readonly items = signal<readonly string[]>(['apple', 'banana']);
	public readonly disabledItem = signal<string | null>(null);
}

type Fixture = ComponentFixture<KeyboardHost>;

const STATUSES = ['In Bearbeitung', 'In Prüfung'];

function highlighted(): string | null {
	return document.querySelector('[role="option"][data-highlighted]')?.textContent?.trim() ?? null;
}

function expanded(): string | null {
	return get('trigger').getAttribute('aria-expanded');
}

async function render(setup: (host: KeyboardHost) => void = () => undefined): Promise<Fixture> {
	const fixture = TestBed.createComponent(KeyboardHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

async function openWith(fixture: Fixture, key: string, lit: string): Promise<void> {
	get('trigger').focus();
	await userEvent.keyboard(key);
	await until(fixture, () => {
		expect(expanded()).toBe('true');
		expect(highlighted()).toBe(lit);
	});
	await settle(fixture);
}

async function openWithClick(fixture: Fixture, lit: string): Promise<void> {
	await userEvent.click(get('trigger'));
	await until(fixture, () => {
		expect(expanded()).toBe('true');
		expect(highlighted()).toBe(lit);
	});
	await settle(fixture);
}

async function closed(fixture: Fixture): Promise<void> {
	await until(fixture, () => {
		expect(expanded()).toBe('false');
		expect(find('popup')?.checkVisibility() ?? false).toBe(false);
	});
}

describe('1.x hlm-select-keyboard.spec.ts on the rewrite', () => {
	it('opens on ArrowDown [old-sel-8, ngsel-62, ngsel-102, nglb-95]', async () => {
		const fixture = await render();
		get('trigger').focus();
		expect(expanded()).toBe('false');
		expect(find('popup')?.checkVisibility() ?? false).toBe(false);

		await userEvent.keyboard('{ArrowDown}');

		await until(fixture, () => {
			expect(expanded()).toBe('true');
			expect(get('popup').getAttribute('role')).toBe('listbox');
			expect(get('popup').checkVisibility()).toBe(true);
		});
	});

	it('links the trigger to the listbox via aria-controls while expanded [old-sel-9, ngsel-96]', async () => {
		const fixture = await render();

		await openWith(fixture, '{ArrowDown}', 'apple');

		expect(get('popup').id).not.toBe('');
		expect(get('trigger').getAttribute('aria-controls')).toBe(get('popup').id);
	});

	it('omits aria-controls while collapsed [old-sel-10, ngsel-55]', async () => {
		await render();

		expect(get('trigger').getAttribute('role')).toBe('combobox');
		expect(expanded()).toBe('false');
		expect(get('trigger').getAttribute('tabindex')).toBe('0');
		expect(get('trigger').hasAttribute('aria-controls')).toBe(false);
	});

	it('commits the active value and closes on Enter [old-sel-11, ngsel-71, nglb-40]', async () => {
		const fixture = await render();
		await openWith(fixture, '{ArrowDown}', 'apple');
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(highlighted()).toBe('banana');
		});

		await userEvent.keyboard('{Enter}');

		await closed(fixture);
		expect(fixture.componentInstance.value()).toBe('banana');
		expect(get('trigger').textContent).toContain('banana');
	});

	it('commits the active value and closes on Space [old-sel-12, nglb-41]', async () => {
		const fixture = await render();
		await openWith(fixture, '{ArrowDown}', 'apple');

		await userEvent.keyboard(' ');

		await closed(fixture);
		expect(fixture.componentInstance.value()).toBe('apple');
		expect(get('trigger').textContent).toContain('apple');
	});

	it('extends type-ahead with Space so "In P" highlights In Prüfung [old-sel-13]', async () => {
		const fixture = await render((host) => host.items.set(STATUSES));
		await openWith(fixture, '{ArrowDown}', 'In Bearbeitung');

		await userEvent.keyboard('In P');

		await until(fixture, () => {
			expect(highlighted()).toBe('In Prüfung');
		});
		expect(expanded()).toBe('true');
		expect(fixture.componentInstance.value()).toBe(null);
		expect(get('trigger').textContent).toContain('Select one');
	});

	it('commits on Enter while type-ahead is active [old-sel-14]', async () => {
		const fixture = await render((host) => host.items.set(STATUSES));
		await openWith(fixture, '{ArrowDown}', 'In Bearbeitung');
		await userEvent.keyboard('I');
		await settle(fixture);
		const lit = highlighted();

		await userEvent.keyboard('{Enter}');

		await closed(fixture);
		expect(lit).not.toBe(null);
		expect(fixture.componentInstance.value()).toBe(lit);
	});

	it('moves visual focus by letter type-ahead without committing [old-sel-15, nglb-33]', async () => {
		const fixture = await render();
		await openWith(fixture, '{ArrowDown}', 'apple');

		await userEvent.keyboard('b');

		await until(fixture, () => {
			expect(highlighted()).toBe('banana');
		});
		expect(expanded()).toBe('true');
		expect(fixture.componentInstance.value()).toBe(null);
		expect(get('trigger').textContent).toContain('Select one');
	});

	it('does not toggle when Space extends type-ahead in a multiple select [old-sel-16]', async () => {
		const fixture = await render((host) => {
			host.items.set(STATUSES);
			host.multiple.set(true);
		});
		await openWith(fixture, '{ArrowDown}', 'In Bearbeitung');

		await userEvent.keyboard('In P');

		await until(fixture, () => {
			expect(highlighted()).toBe('In Prüfung');
		});
		expect(expanded()).toBe('true');
		expect(fixture.componentInstance.value()).toBe(null);
	});

	it('closes without committing on Tab [old-sel-17]', async () => {
		const fixture = await render();
		await openWith(fixture, '{ArrowDown}', 'apple');

		await userEvent.keyboard('{Tab}');

		await closed(fixture);
		expect(fixture.componentInstance.value()).toBe(null);
		expect(get('trigger').textContent).toContain('Select one');
	});

	it('closes on Escape without committing [old-sel-18]', async () => {
		const fixture = await render();
		await openWith(fixture, '{ArrowDown}', 'apple');

		await userEvent.keyboard('{Escape}');

		await closed(fixture);
		expect(fixture.componentInstance.value()).toBe(null);
		expect(get('trigger').textContent).toContain('Select one');
	});

	it('toggles the active value on Space without closing when multiple [old-sel-20]', async () => {
		const fixture = await render((host) => host.multiple.set(true));
		await openWith(fixture, '{ArrowDown}', 'apple');

		await userEvent.keyboard(' ');

		await until(fixture, () => {
			expect(fixture.componentInstance.value()).toEqual(['apple']);
		});
		expect(expanded()).toBe('true');
	});

	it('closes without toggling on Tab when multiple [old-sel-21]', async () => {
		const fixture = await render((host) => host.multiple.set(true));
		await openWith(fixture, '{ArrowDown}', 'apple');

		await userEvent.keyboard('{Tab}');

		await closed(fixture);
		expect(fixture.componentInstance.value()).toBe(null);
	});

	it('does not commit a disabled active option on Enter [old-sel-22]', async () => {
		const fixture = await render((host) => {
			host.items.set(['locked', 'open']);
			host.disabledItem.set('locked');
			host.value.set('locked');
		});
		await openWithClick(fixture, 'locked');

		await userEvent.keyboard('{Enter}');
		await settle(fixture, 50);

		expect(fixture.componentInstance.value()).toBe('locked');
		expect(expanded()).toBe('true');
	});

	it('does not toggle a disabled active option on Enter when multiple [old-sel-23]', async () => {
		const fixture = await render((host) => {
			host.items.set(['anna', 'ben']);
			host.disabledItem.set('anna');
			host.multiple.set(true);
			host.value.set(['anna']);
		});
		await openWithClick(fixture, 'anna');

		await userEvent.keyboard('{Enter}');
		await settle(fixture, 50);

		expect(fixture.componentInstance.value()).toEqual(['anna']);
		expect(expanded()).toBe('true');
	});
});
