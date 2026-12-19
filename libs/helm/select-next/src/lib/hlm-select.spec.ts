import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { HlmSelectImports } from '../index';

@Component({
	imports: [HlmSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 120px">
			<label for="fruit">Fruit</label>
			<hlm-select [items]="items" [multiple]="multiple()" [alignItemWithTrigger]="align()" [(value)]="value">
				<button hlmSelectTrigger id="fruit" class="w-48" data-testid="trigger" [size]="size()">
					<hlm-select-value placeholder="Pick a fruit" data-testid="value" />
					<hlm-select-trigger-icon />
				</button>
				<hlm-select-content *hlmSelectPortal class="custom-content" data-testid="content">
					<hlm-select-group data-testid="group">
						<hlm-select-label data-testid="label">Fruits</hlm-select-label>
						<hlm-select-item value="apple" data-testid="apple">Apple</hlm-select-item>
						<hlm-select-item value="banana" data-testid="banana">Banana</hlm-select-item>
						<hlm-select-item value="cherry" disabled data-testid="cherry">Cherry</hlm-select-item>
					</hlm-select-group>
					<hlm-select-separator data-testid="separator" />
					<hlm-select-group>
						<hlm-select-item value="carrot" data-testid="carrot">Carrot</hlm-select-item>
					</hlm-select-group>
				</hlm-select-content>
			</hlm-select>
		</div>
	`,
})
class SelectHost {
	public readonly items = { apple: 'Apple', banana: 'Banana', cherry: 'Cherry', carrot: 'Carrot' };
	public readonly value = signal<unknown>(null);
	public readonly multiple = signal(false);
	public readonly align = signal(true);
	public readonly size = signal<'default' | 'sm'>('default');
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function shown(id: string): boolean {
	return find(id)?.checkVisibility() ?? false;
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

function indicator(id: string): HTMLElement {
	return part(get(id), 'select-item-indicator');
}

function part(root: HTMLElement, slot: string): HTMLElement {
	const element = root.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
	if (element === null) throw new Error(`no element with data-slot="${slot}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
	fixture.detectChanges();
}

async function until(fixture: ComponentFixture<unknown>, check: () => void): Promise<void> {
	await expect
		.poll(async () => {
			await settle(fixture);
			check();
			return true;
		})
		.toBe(true);
}

async function render(setup: (host: SelectHost) => void = () => undefined): Promise<ComponentFixture<SelectHost>> {
	const fixture = TestBed.createComponent(SelectHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

async function open(fixture: ComponentFixture<SelectHost>): Promise<void> {
	await userEvent.click(get('trigger'));
	await settle(fixture);
	await until(fixture, () => {
		expect(shown('content')).toBe(true);
	});
}

describe('HlmSelect', () => {
	it('styles the trigger, shows the placeholder and takes its name from the label', async () => {
		const fixture = await render();
		const trigger = get('trigger');
		expect(trigger).toHaveAttribute('data-slot', 'select-trigger');
		expect(trigger).toHaveAttribute('data-size', 'default');
		expect(trigger).toHaveAttribute('role', 'combobox');
		expect(trigger).toHaveAttribute('id', 'fruit');
		expect(trigger).toHaveAttribute('data-placeholder', '');
		expect(trigger).toHaveAccessibleName('Fruit');
		expect(trigger).toHaveClass('spartan-select-trigger', 'flex', 'w-48', 'justify-between');
		expect(trigger).not.toHaveClass('w-fit');
		const icon = trigger.querySelector('ng-icon');
		expect(icon).toHaveClass('spartan-select-trigger-icon', 'pointer-events-none');
		const value = get('value');
		expect(value).toHaveAttribute('data-slot', 'select-value');
		expect(value).toHaveClass('flex', 'flex-1', 'text-start');
		expect(value).toHaveTextContent('Pick a fruit');

		fixture.componentInstance.size.set('sm');
		await settle(fixture);
		expect(trigger).toHaveAttribute('data-size', 'sm');
		fixture.destroy();
	});

	it('styles the popup, its scroll buttons, groups, labels, items and separators', async () => {
		const fixture = await render();
		await open(fixture);
		const content = get('content');
		expect(content).toHaveAttribute('data-slot', 'select-content');
		expect(content).toHaveAttribute('role', 'presentation');
		expect(content).toHaveClass(
			'spartan-select-content',
			'spartan-select-content-logical',
			'relative',
			'isolate',
			'z-50',
			'max-h-(--available-height)',
			'w-(--anchor-width)',
			'origin-(--transform-origin)',
			'overflow-x-hidden',
			'overflow-y-auto',
			'data-[align-trigger=true]:animate-none',
			'custom-content',
		);
		expect(content.parentElement).toHaveClass('isolate', 'z-50', 'data-anchor-hidden:invisible');

		const up = part(content, 'select-scroll-up-button');
		const down = part(content, 'select-scroll-down-button');
		expect(up).toHaveClass('spartan-select-scroll-up-button', 'top-0', 'w-full');
		expect(down).toHaveClass('spartan-select-scroll-down-button', 'bottom-0', 'w-full');
		expect(up).toHaveAttribute('data-direction', 'up');
		expect(down).toHaveAttribute('data-direction', 'down');
		expect(up).toHaveAttribute('hidden', '');
		expect(content.firstElementChild).toBe(up);
		expect(content.lastElementChild).toBe(down);

		const group = get('group');
		expect(group).toHaveAttribute('data-slot', 'select-group');
		expect(group).toHaveAttribute('role', 'group');
		expect(group).toHaveClass('spartan-select-group');
		const label = get('label');
		expect(label).toHaveAttribute('data-slot', 'select-label');
		expect(label).toHaveClass('spartan-select-label');
		expect(group).toHaveAttribute('aria-labelledby', label.id);
		const separator = get('separator');
		expect(separator).toHaveAttribute('data-slot', 'select-separator');
		expect(separator).toHaveAttribute('role', 'presentation');
		expect(separator).not.toHaveAttribute('aria-orientation');
		expect(separator).toHaveClass('spartan-select-separator', 'pointer-events-none');

		const apple = get('apple');
		expect(apple).toHaveAttribute('data-slot', 'select-item');
		expect(apple).toHaveAttribute('role', 'option');
		expect(apple).toHaveClass('spartan-select-item', 'relative', 'flex', 'w-full', 'select-none');
		const text = apple.querySelector('span');
		expect(text).toHaveClass('flex', 'flex-1', 'shrink-0', 'gap-2', 'whitespace-nowrap');
		expect(text).toHaveTextContent('Apple');
		expect(get('cherry')).toHaveAttribute('data-disabled', '');
		expect(get('cherry')).toHaveAttribute('aria-disabled', 'true');
		fixture.destroy();
	});

	it('composes the popup as shadcn does: the scroll up button, the list with the items, the scroll down button', async () => {
		const fixture = await render();
		await open(fixture);
		const content = get('content');
		const [up, list, down] = Array.from(content.children);

		expect(content.children.length).toBe(3);
		expect(up).toHaveAttribute('data-slot', 'select-scroll-up-button');
		expect(down).toHaveAttribute('data-slot', 'select-scroll-down-button');
		expect(list).toHaveAttribute('role', 'listbox');
		expect(list).not.toHaveAttribute('class');
		expect(list).toContainElement(get('group'));
		expect(list).toContainElement(get('separator'));
		expect(document.querySelectorAll('[role="listbox"]').length).toBe(1);
		expect(get('trigger')).toHaveAttribute('aria-controls', list?.id);
		fixture.destroy();
	});

	it('marks the popup with data-align-trigger, which is true unless alignItemWithTrigger is turned off', async () => {
		const fixture = await render();
		await open(fixture);
		expect(get('content')).toHaveAttribute('data-align-trigger', 'true');
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(get('trigger')).toHaveAttribute('aria-expanded', 'false');
		});

		fixture.componentInstance.align.set(false);
		await open(fixture);

		expect(get('content')).toHaveAttribute('data-align-trigger', 'false');
		expect(get('content').parentElement).not.toHaveAttribute('data-side', 'none');
		fixture.destroy();
	});

	it('opens over the trigger with the selected item on the value when there is room', async () => {
		const fixture = await render((host) => host.value.set('banana'));
		await open(fixture);

		await until(fixture, () => {
			expect(get('content').parentElement).toHaveAttribute('data-side', 'none');
			const value = get('value').getBoundingClientRect();
			const text = get('banana').querySelector('span')?.getBoundingClientRect();
			expect(Math.abs(value.top + value.height / 2 - ((text?.top ?? 0) + (text?.height ?? 0) / 2))).toBeLessThan(1);
		});
		fixture.destroy();
	});

	it('selects an item on click, shows its label in the trigger and its indicator in the list', async () => {
		const fixture = await render();
		await open(fixture);
		expect(indicator('apple')).toHaveClass('spartan-select-item-indicator', 'pointer-events-none');
		expect(indicator('apple')).toHaveAttribute('aria-hidden', 'true');
		expect(indicator('apple')).toHaveAttribute('hidden', '');
		expect(indicator('apple').querySelector('ng-icon')).toHaveClass('pointer-events-none');
		await userEvent.click(get('banana'));
		await settle(fixture);
		expect(fixture.componentInstance.value()).toBe('banana');
		expect(get('value')).toHaveTextContent('Banana');
		expect(get('trigger')).not.toHaveAttribute('data-placeholder');
		await until(fixture, () => {
			expect(shown('content')).toBe(false);
		});
		expect(get('trigger')).toHaveAttribute('aria-expanded', 'false');

		await open(fixture);
		expect(get('banana')).toHaveAttribute('aria-selected', 'true');
		expect(indicator('banana')).not.toHaveAttribute('hidden');
		expect(indicator('banana')).toHaveAttribute('data-selected', '');
		expect(indicator('apple')).toHaveAttribute('hidden', '');
		fixture.destroy();
	});

	it('keeps the popup open in multiple mode and shows an indicator for every selected item', async () => {
		const fixture = await render((host) => {
			host.multiple.set(true);
			host.value.set([]);
		});
		await open(fixture);
		await userEvent.click(get('apple'));
		await settle(fixture);
		await userEvent.click(get('carrot'));
		await settle(fixture);
		expect(fixture.componentInstance.value()).toEqual(['apple', 'carrot']);
		expect(shown('content')).toBe(true);
		expect(get('value')).toHaveTextContent('Apple, Carrot');
		expect(indicator('apple')).not.toHaveAttribute('hidden');
		expect(indicator('carrot')).not.toHaveAttribute('hidden');
		expect(indicator('banana')).toHaveAttribute('hidden', '');

		await userEvent.click(get('apple'));
		await settle(fixture);
		expect(fixture.componentInstance.value()).toEqual(['carrot']);
		expect(indicator('apple')).toHaveAttribute('hidden', '');
		fixture.destroy();
	});

	it('settles the indicator out of its transition state after the item is deselected [sel-87]', async () => {
		const fixture = await render((host) => {
			host.multiple.set(true);
			host.value.set(['apple']);
		});
		await open(fixture);
		const mark = indicator('apple');
		expect(mark).toHaveAttribute('data-selected', '');
		expect(mark).not.toHaveAttribute('hidden');

		get('apple').click();
		fixture.detectChanges();

		expect(mark).not.toHaveAttribute('data-selected');
		expect(mark).toHaveAttribute('data-ending-style', '');
		expect(mark).not.toHaveAttribute('hidden');
		await until(fixture, () => {
			expect(mark).not.toHaveAttribute('data-ending-style');
			expect(mark).toHaveAttribute('hidden', '');
		});
		expect(indicator('apple')).toBe(mark);
		fixture.destroy();
	});

	it('does not select a disabled item', async () => {
		const fixture = await render();
		await open(fixture);
		get('cherry').click();
		await settle(fixture);
		expect(fixture.componentInstance.value()).toBe(null);
		expect(shown('content')).toBe(true);
		fixture.destroy();
	});
});
