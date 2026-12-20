import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { find, get, settle, until } from './brn-select-testing.test';

function positioner(): HTMLElement {
	const element = get('popup').closest<HTMLElement>('[data-brn-popover-positioner]');
	if (element === null) throw new Error('Select align spec: the popup has no positioner.');
	return element;
}

function centreY(element: Element): number {
	const rect = element.getBoundingClientRect();
	return rect.top + rect.height / 2;
}

async function aligned(fixture: ComponentFixture<unknown>): Promise<void> {
	await until(fixture, () => {
		expect(positioner().getAttribute('data-side')).toBe('none');
	});
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [attr.dir]="dir()" style="margin-left: 100px; min-height: 600px; padding-top: 96px" [style.width]="width()">
			<div brnSelect [open]="true" [defaultValue]="initial()">
				<button
					brnSelectTrigger
					data-testid="trigger"
					style="width: 160px; display: flex"
					[style.justify-content]="dir() === 'rtl' ? 'flex-end' : 'flex-start'"
					[style.padding-inline-start]="dir() === 'rtl' ? '28px' : '12px'"
					[style.padding-inline-end]="dir() === 'rtl' ? '12px' : '28px'"
				>
					<brn-select-value data-testid="value" placeholder="Pick one" />
				</button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup" [style]="popupStyle()">
					<div brnSelectItem value="with-longer-label">
						@if (itemText()) {
							<span
								brnSelectItemText
								data-testid="item-text"
								[style.padding-inline-start]="dir() === 'rtl' ? '8px' : '24px'"
								[style.padding-inline-end]="dir() === 'rtl' ? '24px' : '8px'"
							>
								with-longer-label
							</span>
						} @else {
							with-longer-label
						}
					</div>
					<div brnSelectItem value="other">Other option</div>
				</div>
			</div>
		</div>
	`,
})
class InlineHost {
	public readonly dir = signal<'ltr' | 'rtl'>('ltr');
	public readonly width = signal<string | null>(null);
	public readonly initial = signal<string | null>('with-longer-label');
	public readonly itemText = signal(true);
	public readonly popupStyle = signal('width: 180px; max-height: none');
}

async function inline(setup: (host: InlineHost) => void = () => undefined): Promise<ComponentFixture<InlineHost>> {
	const fixture = TestBed.createComponent(InlineHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	await aligned(fixture);
	return fixture;
}

describe('<Select.Popup /> aligned with the trigger', () => {
	it('aligns the selected item with the trigger inline start in ltr [sel-131]', async () => {
		const fixture = await inline();

		await until(fixture, () => {
			const [value, text] = [get('value'), get('item-text')].map((element) => element.getBoundingClientRect());
			expect(Math.abs((value?.left ?? 0) - (text?.left ?? 0))).toBeLessThan(1);
		});
	});

	it('aligns the selected item with the trigger inline start in ltr when popup padding shifts the item text [sel-132]', async () => {
		const fixture = await inline((host) =>
			host.popupStyle.set(
				'width: 220px; max-height: none; box-sizing: border-box; border: 4px solid transparent; ' +
					'padding-inline-start: 20px; padding-inline-end: 12px',
			),
		);

		await until(fixture, () => {
			const [value, text] = [get('value'), get('item-text')].map((element) => element.getBoundingClientRect());
			expect(Math.abs((value?.left ?? 0) - (text?.left ?? 0))).toBeLessThan(1);
		});
	});

	it('aligns the selected item with the trigger inline end in rtl [sel-133]', async () => {
		const fixture = await inline((host) => host.dir.set('rtl'));

		await until(fixture, () => {
			const [value, text] = [get('value'), get('item-text')].map((element) => element.getBoundingClientRect());
			expect(Math.abs((value?.right ?? 0) - (text?.right ?? 0))).toBeLessThan(1);
		});
	});

	it('aligns the popup with the trigger inline end in rtl when no selected item text is available [sel-134]', async () => {
		const fixture = await inline((host) => {
			host.dir.set('rtl');
			host.width.set('280px');
			host.initial.set(null);
			host.itemText.set(false);
		});

		await until(fixture, () => {
			const [trigger, placed] = [get('trigger'), positioner()].map((element) => element.getBoundingClientRect());
			expect(Math.abs((trigger?.right ?? 0) - (placed?.right ?? 0))).toBeLessThan(1);
		});
	});
});

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin-left: 100px; min-height: 600px; padding-top: 96px">
			<div brnSelect>
				<button
					brnSelectTrigger
					data-testid="trigger"
					style="box-sizing: border-box; width: 176px; height: 40px; display: flex; align-items: center; justify-content: flex-start; padding-inline-start: 14px"
				>
					<brn-select-value data-testid="value" placeholder="Select produce" />
				</button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup" style="width: 220px; max-height: none">
					<div brnSelectList style="padding-block: 4px; overflow-y: auto">
						<div brnSelectGroup>
							<div brnSelectGroupLabel style="padding: 8px 16px 4px 30px; font-size: 11px; line-height: 16px">
								Fruits
							</div>
							<div brnSelectItem value="apple" style="padding: 8px 16px 8px 10px; font-size: 14px; line-height: 16px">
								<span brnSelectItemText data-testid="first-item-text">Apple</span>
							</div>
							<div brnSelectItem value="banana" style="padding: 8px 16px 8px 10px; font-size: 14px; line-height: 16px">
								<span brnSelectItemText data-testid="selected-item-text">Banana</span>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class ReopenHost {}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding-top: 200px; padding-left: 10px">
			<div brnSelect [open]="open()" [defaultValue]="initial()">
				<button brnSelectTrigger data-testid="trigger" style="width: 120px; height: 30px">
					<brn-select-value data-testid="value" placeholder="Pick one" />
				</button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup" [class]="popupClass()" [style]="popupStyle()">
					@for (item of items; track item) {
						<div brnSelectItem [value]="item" style="height: 40px">
							<span brnSelectItemText [attr.data-testid]="'item-text-' + item">{{ item }}</span>
						</div>
					}
				</div>
			</div>
		</div>
	`,
})
class PlainHost {
	public readonly items = ['a', 'b', 'c', 'd'];
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly initial = signal<string | null>(null);
	public readonly popupClass = signal('');
	public readonly popupStyle = signal('max-height: none');
}

async function plain(setup: (host: PlainHost) => void = () => undefined): Promise<ComponentFixture<PlainHost>> {
	const fixture = TestBed.createComponent(PlainHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

describe('<Select.Popup /> aligned placement', () => {
	it('keeps item text aligned with the trigger after reopening [sel-135]', async () => {
		const fixture = TestBed.createComponent(ReopenHost);
		await settle(fixture);
		const trigger = get('trigger');
		const itemAligned = async (id: string): Promise<void> => {
			await aligned(fixture);
			await until(fixture, () => {
				expect(Math.abs(centreY(get('value')) - centreY(get(id)))).toBeLessThan(1);
			});
		};
		const closed = () =>
			until(fixture, () => {
				expect(trigger.getAttribute('aria-expanded')).toBe('false');
			});

		await userEvent.click(trigger);
		await itemAligned('first-item-text');

		await userEvent.keyboard('{Escape}');
		await closed();

		await userEvent.click(trigger);
		await itemAligned('first-item-text');

		await userEvent.click(get('selected-item-text'));
		await closed();

		await userEvent.click(trigger);
		await itemAligned('selected-item-text');
	});

	it('restores transform-related inline styles after measurement [sel-129]', async () => {
		const fixture = await plain((host) => {
			host.open.set(true);
			host.popupStyle.set('max-height: none; transform: translateX(10px); scale: 0.8; translate: 1px 2px');
		});
		await aligned(fixture);

		const popup = get('popup');
		expect(popup.style.getPropertyValue('transform')).toBe('translateX(10px)');
		expect(popup.style.getPropertyValue('scale')).toBe('0.8');
		expect(popup.style.getPropertyValue('translate')).toBe('1px 2px');
	});

	it('keeps alignItemWithTrigger active at browser zoom [sel-130]', async () => {
		const root = document.documentElement;
		const zoom = root.style.zoom;
		try {
			root.style.zoom = '0.9';
			const fixture = await plain((host) => {
				host.open.set(true);
				host.initial.set('a');
			});

			await aligned(fixture);
		} finally {
			root.style.zoom = zoom;
		}
	});

	it('paints the popup aligned with the trigger from its first frame when nothing is selected [sel-555]', async () => {
		const fixture = await plain();
		const sides: (string | null)[] = [];
		const frames = { count: 0 };
		const sample = (): void => {
			const popup = find('popup');
			if (popup !== null) sides.push(positioner().getAttribute('data-side'));
			frames.count += 1;
			if (frames.count < 10) requestAnimationFrame(sample);
		};

		await userEvent.click(get('trigger'));
		requestAnimationFrame(sample);

		await until(fixture, () => {
			expect(frames.count).toBe(10);
		});
		expect(sides.length).toBeGreaterThan(0);
		expect(sides.filter((side) => side !== 'none')).toEqual([]);
	});

	it('aligns the selected item with the trigger while a transform animation runs on the popup [sel-556]', async () => {
		const style = document.createElement('style');
		style.textContent =
			'@keyframes select-popup-scale { from, to { transform: scale(0.5); } } ' +
			'.scaled-popup { animation: select-popup-scale 10s !important; }';
		document.head.append(style);
		try {
			const fixture = await plain((host) => {
				host.open.set(true);
				host.initial.set('c');
				host.popupClass.set('scaled-popup');
			});
			await aligned(fixture);
			expect(get('popup').getAnimations().length).toBeGreaterThan(0);

			for (const animation of get('popup').getAnimations()) animation.cancel();

			expect(Math.abs(centreY(get('value')) - centreY(get('item-text-c')))).toBeLessThan(1);
		} finally {
			style.remove();
		}
	});

	it('highlights the first item after opening when alignItemWithTrigger is active and no value is selected [sel-345]', async () => {
		const fixture = await plain();
		const trigger = get('trigger');

		trigger.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true }));
		trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));

		await until(fixture, () => {
			expect(get('item-text-a').parentElement?.hasAttribute('data-highlighted')).toBe(true);
		});
	});
});

function idOf(item: unknown): string {
	if (typeof item === 'object' && item !== null && 'id' in item && typeof item.id === 'string') return item.id;
	return String(item);
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding-top: 120px; padding-left: 32px">
			<div
				brnSelect
				multiple
				[value]="value()"
				[isItemEqualToValue]="equal"
				[itemToStringLabel]="label"
				(valueChange)="changed($event)"
			>
				<button brnSelectTrigger data-testid="trigger" style="width: 160px; height: 36px">
					<brn-select-value />
				</button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup" style="max-height: none; min-height: 100px">
					@for (id of options; track id) {
						<div brnSelectItem [value]="values().get(id)">
							<span brnSelectItemText>{{ id }}</span>
						</div>
					}
				</div>
			</div>
		</div>
	`,
})
class LongHost {
	public readonly options = Array.from({ length: 60 }, (_, index) => `opt-${index}`);
	public readonly objects = signal(true);
	public readonly value = signal<unknown>([{ id: 'opt-30' }]);
	public readonly revision = signal(0);
	public readonly values = computed(() => {
		this.revision();
		return new Map<string, unknown>(this.options.map((id) => [id, this.objects() ? { id } : id]));
	});
	public readonly equal = (item: unknown, selected: unknown): boolean => idOf(item) === idOf(selected);
	public readonly label = (item: unknown): string => idOf(item);

	public changed(value: unknown): void {
		this.value.set(value);
		this.revision.update((revision) => revision + 1);
	}
}

function optionNamed(name: string): HTMLElement {
	const found = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(
		(candidate) => (candidate.textContent ?? '').trim() === name,
	);
	if (found === undefined) throw new Error(`Select align spec: no option named "${name}".`);
	return found;
}

describe('<Select.Root /> aligned with the trigger', () => {
	it('keeps the aligned layout when a re-render recreates the item values [sel-557]', async () => {
		const fixture = TestBed.createComponent(LongHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await aligned(fixture);
		await until(fixture, () => {
			expect(positioner().style.height).not.toBe('');
		});
		const height = positioner().style.height;
		const option = optionNamed('opt-30');
		await until(fixture, () => {
			expect(document.activeElement).toBe(option);
		});

		await userEvent.keyboard('{Enter}');

		await until(fixture, () => {
			expect(option.getAttribute('aria-selected')).toBe('false');
		});
		expect(positioner().style.height).toBe(height);
	});

	it('aligns the first selected item with the trigger when alignItemWithTrigger is active [sel-324]', async () => {
		const fixture = TestBed.createComponent(LongHost);
		fixture.componentInstance.objects.set(false);
		fixture.componentInstance.value.set(['opt-10', 'opt-30']);
		await settle(fixture);
		const trigger = get('trigger');

		await userEvent.click(trigger);

		const anchor = optionNamed('opt-10');
		await until(fixture, () => {
			expect(anchor.hasAttribute('data-highlighted')).toBe(true);
		});
		await until(fixture, () => {
			expect(get('popup').getAttribute('data-side')).toBe('none');
		});
		await until(fixture, () => {
			expect(Math.abs(centreY(anchor) - centreY(trigger))).toBeLessThanOrEqual(1);
		});
	});
});
