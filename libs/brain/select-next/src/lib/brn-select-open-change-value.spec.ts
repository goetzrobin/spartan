import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { type BrnSelectItemEquality, type BrnSelectItemToString, BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

type Person = string | { readonly id: string };

function personLabel(item: Person): string {
	return typeof item === 'string' ? item : item.id;
}

const EXIT_STYLE = `
	@keyframes select-exit { to { opacity: 0; } }
	[role="listbox"][data-ending-style] { animation: select-exit 10s linear !important; }
`;

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnSelect
			[value]="value()"
			[isItemEqualToValue]="equal"
			[itemToStringLabel]="label"
			(openChange)="opened($event)"
			(valueChange)="changes.push($event)"
		>
			<button brnSelectTrigger data-testid="trigger"><brn-select-value data-testid="value" /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (id of ids; track id) {
					<div brnSelectItem [value]="toValue(id)" [attr.data-testid]="id">{{ id }}</div>
				}
			</div>
		</div>
	`,
})
class OpenChangeHost {
	public readonly ids = ['alice', 'bob', 'carol'];
	public readonly objects = signal(false);
	public readonly toggles = signal(false);
	public readonly value = signal<Person>('alice');
	public readonly changes: unknown[] = [];
	public readonly equal = ((item: Person, selected: Person) =>
		JSON.stringify(item) === JSON.stringify(selected)) as BrnSelectItemEquality;
	public readonly label = personLabel as BrnSelectItemToString;

	public toValue(id: string): Person {
		return this.objects() ? { id } : id;
	}

	protected opened(open: boolean): void {
		if (!open) return;
		if (!this.toggles()) {
			this.value.set(this.toValue('carol'));
			return;
		}
		this.value.set(personLabel(this.value()) === 'carol' ? 'bob' : 'carol');
	}
}

type Fixture = ComponentFixture<OpenChangeHost>;

async function render(setup: (host: OpenChangeHost) => void): Promise<Fixture> {
	const fixture = TestBed.createComponent(OpenChangeHost);
	setup(fixture.componentInstance);
	fixture.componentInstance.value.set(fixture.componentInstance.toValue('alice'));
	await settle(fixture);
	return fixture;
}

describe('select-next: a value set in openChange while the popup opens', () => {
	it.each([
		{ name: 'string', objects: false },
		{ name: 'object', objects: true },
	])('opens on the $name value that onOpenChange sets as the popup opens [sel-566]', async ({ objects }) => {
		const fixture = await render((host) => host.objects.set(objects));
		expect(get('value').textContent?.trim()).toBe('alice');

		get('trigger').focus();
		await userEvent.keyboard('{ArrowDown}');

		await until(fixture, () => {
			expect(document.activeElement).toBe(get('carol'));
		});
		expect(get('carol').hasAttribute('data-highlighted')).toBe(true);
		expect(get('value').textContent?.trim()).toBe('carol');

		await userEvent.keyboard('{Enter}');
		await until(fixture, () => {
			expect(fixture.componentInstance.changes[0]).toEqual(fixture.componentInstance.toValue('carol'));
		});
	});

	describe('with an exit animation', () => {
		const animations = document.createElement('style');
		animations.textContent = EXIT_STYLE;

		beforeEach(() => {
			document.head.append(animations);
		});

		afterEach(() => {
			animations.remove();
		});

		it('opens on the value that onOpenChange sets when reopened during the exit animation [sel-567]', async () => {
			const fixture = await render((host) => host.toggles.set(true));
			const trigger = get('trigger');
			trigger.focus();
			await userEvent.keyboard('{ArrowDown}');
			await until(fixture, () => {
				expect(document.activeElement).toBe(get('carol'));
			});

			await userEvent.keyboard('{Escape}');
			await until(fixture, () => {
				expect(document.querySelector('[role="listbox"]')?.hasAttribute('data-ending-style')).toBe(true);
			});
			trigger.focus();
			await userEvent.keyboard('{ArrowDown}');

			await until(fixture, () => {
				expect(document.activeElement).toBe(get('bob'));
			});
			expect(get('bob').hasAttribute('data-highlighted')).toBe(true);
			expect(get('value').textContent?.trim()).toBe('bob');

			await userEvent.keyboard('{Enter}');
			await until(fixture, () => {
				expect(fixture.componentInstance.changes[0]).toBe('bob');
			});
		});
	});
});
