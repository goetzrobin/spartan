import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { clickMouse } from './brn-select-dismiss-testing.test';
import { get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" data-testid="set-1" (click)="value.set('1')">1</button>
		<button type="button" data-testid="set-2" (click)="value.set('2')">2</button>
		<button type="button" data-testid="set-null" (click)="value.set(null)">null</button>
		<div brnSelect [(value)]="value">
			<button brnSelectTrigger data-testid="trigger">
				<brn-select-value data-testid="value" placeholder="initial" />
			</button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				<div brnSelectItem value="1">1</div>
				<div brnSelectItem value="2">2</div>
			</div>
		</div>
	`,
})
class NullResetHost {
	public readonly value = signal<unknown>(null);
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" data-testid="set" (click)="withItems.set('b'); withoutItems.set('b')">set</button>
		<div brnSelect [items]="items" [(value)]="withItems">
			<button brnSelectTrigger><brn-select-value data-testid="items-value" /></button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectItem value="a">Apple</div>
				<div brnSelectItem value="b">Banana</div>
			</div>
		</div>
		<div brnSelect [(value)]="withoutItems">
			<button brnSelectTrigger><brn-select-value data-testid="plain-value" /></button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectItem value="a">a</div>
				<div brnSelectItem value="b">b</div>
			</div>
		</div>
	`,
})
class ProgrammaticHost {
	public readonly items = { a: 'Apple', b: 'Banana' };
	public readonly withItems = signal<unknown>(null);
	public readonly withoutItems = signal<unknown>(null);
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect (openChange)="filtered.set($event)">
			<button brnSelectTrigger data-testid="trigger">Toggle</button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				<div brnSelectItem>Add to Library</div>
				@if (!filtered()) {
					<div brnSelectItem>Add to Playlist</div>
					<div brnSelectItem>Play Next</div>
					<div brnSelectItem>Play Last</div>
				}
				<div brnSelectItem>Favorite</div>
				<div brnSelectItem>Share</div>
			</div>
		</div>
	`,
})
class DynamicHost {
	public readonly filtered = signal(false);
}

@Component({
	imports: [BrnSelectImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<div brnSelect multiple defaultOpen [defaultValue]="['a', 'b']">
				<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
				<div brnSelectPopup *brnSelectPortal>
					<div brnSelectItem value="a">a</div>
					<div brnSelectItem value="b">b</div>
				</div>
			</div>
		</div>
	`,
})
class DirtyOrderHost {}

async function render<Host>(host: new () => Host): Promise<ComponentFixture<Host>> {
	const fixture = TestBed.createComponent(host);
	await settle(fixture);
	return fixture;
}

function option(name: string): HTMLElement | null {
	return (
		Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(
			(element) => element.textContent?.trim() === name,
		) ?? null
	);
}

async function click(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	await userEvent.click(get(id));
	await settle(fixture);
}

async function press(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	clickMouse(get(id));
	await settle(fixture);
}

describe('SelectRoot.test.tsx value changes from outside on the rewrite', () => {
	it('resets selected index when value is set to null without a null item [sel-256]', async () => {
		const fixture = await render(NullResetHost);

		await click(fixture, 'trigger');
		await until(fixture, () => {
			expect(get('popup').checkVisibility()).toBe(true);
		});
		await press(fixture, 'set-1');
		expect(get('value').textContent?.trim()).toBe('1');
		await press(fixture, 'set-2');
		expect(get('value').textContent?.trim()).toBe('2');
		await press(fixture, 'set-null');
		expect(get('value').textContent?.trim()).toBe('initial');

		await click(fixture, 'trigger');
		await until(fixture, () => {
			expect(get('popup').checkVisibility()).toBe(true);
			expect(option('2')?.hasAttribute('data-selected')).toBe(false);
		});
	});

	it('does not force-mount the popup on a programmatic value change [sel-257]', async () => {
		const fixture = await render(ProgrammaticHost);
		expect(document.querySelectorAll('[role="listbox"]')).toHaveLength(0);

		await click(fixture, 'set');

		expect(document.querySelectorAll('[role="listbox"]')).toHaveLength(0);
		expect(get('items-value').textContent?.trim()).toBe('Banana');
		expect(get('plain-value').textContent?.trim()).toBe('b');
	});

	it('skips null items when navigating [sel-291]', async () => {
		const fixture = await render(DynamicHost);
		get('trigger').focus();

		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(get('popup').checkVisibility()).toBe(true);
			expect(option('Add to Playlist')).toBe(null);
		});

		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);

		expect(document.activeElement).toBe(option('Share'));
	});

	it('keeps [data-dirty] in multiple mode when the same values return in a different order [sel-218]', async () => {
		const fixture = await render(DirtyOrderHost);
		await until(fixture, () => {
			expect(option('a')).not.toBe(null);
		});
		expect(get('trigger').hasAttribute('data-dirty')).toBe(false);

		await userEvent.click(option('a') ?? get('trigger'));
		await settle(fixture);
		await userEvent.click(option('a') ?? get('trigger'));

		await until(fixture, () => {
			expect(get('trigger').getAttribute('data-dirty')).toBe('');
		});
	});
});
