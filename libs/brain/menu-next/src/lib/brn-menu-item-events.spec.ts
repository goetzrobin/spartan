import { ChangeDetectionStrategy, Component, input, signal, viewChild } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import {
	BrnMenuRadioGroup,
	type BrnMenuCheckedChangeDetails,
	type BrnMenuRadioValueChangeDetails,
} from './brn-menu-checks';
import type { BrnMenuItemActivateDetails } from './brn-menu-item';
import { find, focused, get, settle } from './brn-menu-testing';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<div
					brnMenuCheckboxItem
					data-testid="checkbox"
					(checkedChangeDetails)="checkedDetails($event)"
					(checkedChange)="checks.push($event)"
				>
					Item
				</div>
				<div
					brnMenuRadioGroup
					[defaultValue]="0"
					(valueChangeDetails)="valueDetails($event)"
					(valueChange)="values.push($event)"
				>
					<div brnMenuRadioItem [value]="0" data-testid="zero">Zero</div>
					<div brnMenuRadioItem [value]="1" data-testid="one">One</div>
				</div>
			</div>
		</div>
	`,
})
class CancelHost {
	public readonly group = viewChild.required<BrnMenuRadioGroup<number>>(BrnMenuRadioGroup);
	public readonly cancels = signal(true);
	public readonly checks: boolean[] = [];
	public readonly values: number[] = [];
	public readonly details: string[] = [];

	public checkedDetails(details: BrnMenuCheckedChangeDetails): void {
		this.details.push(`checked:${details.checked}:${details.reason}:${details.event.type}`);
		if (this.cancels()) details.cancel();
	}

	public valueDetails(details: BrnMenuRadioValueChangeDetails<number>): void {
		this.details.push(`value:${details.value}:${details.reason}:${details.event.type}`);
		if (this.cancels()) details.cancel();
	}
}

describe('BrnMenu change details', () => {
	let fixture: ComponentFixture<CancelHost>;
	let host: CancelHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(CancelHost);
		host = fixture.componentInstance;
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('does not toggle when `onCheckedChange` cancels the event [menu-141]', async () => {
		const item = get('checkbox');
		await userEvent.click(item);
		await settle(fixture);
		expect(item.getAttribute('aria-checked')).toBe('false');
		expect(item.hasAttribute('data-checked')).toBe(false);
		expect(host.details).toEqual(['checked:true:item-press:click']);
		expect(host.checks).toEqual([]);
	});

	it('toggles and reports the change when the details are not cancelled', async () => {
		host.cancels.set(false);
		const item = get('checkbox');
		await userEvent.click(item);
		await settle(fixture);
		expect(item.getAttribute('aria-checked')).toBe('true');
		expect(host.details).toEqual(['checked:true:item-press:click']);
		expect(host.checks).toEqual([true]);
	});

	it('does not select when `onValueChange` cancels the event [menu-497]', async () => {
		await userEvent.click(get('one'));
		await settle(fixture);
		expect(get('one').getAttribute('aria-checked')).toBe('false');
		expect(get('zero').getAttribute('aria-checked')).toBe('true');
		expect(host.details).toEqual(['value:1:item-press:click']);
		expect(host.values).toEqual([]);
	});

	it('selects from code without change details', async () => {
		host.group().select(1);
		await settle(fixture);
		expect(get('one').getAttribute('aria-checked')).toBe('true');
		expect(host.details).toEqual([]);
		expect(host.values).toEqual([1]);
	});

	it('selects and reports the change when the details are not cancelled', async () => {
		host.cancels.set(false);
		await userEvent.click(get('one'));
		await settle(fixture);
		expect(get('one').getAttribute('aria-checked')).toBe('true');
		expect(host.values).toEqual([1]);
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" [open]="true" [highlightItemOnHover]="false">
			<button brnMenuTrigger>Open</button>
			<div brnMenuContent *brnMenuPortal>
				<input aria-label="Start" data-testid="start" />
				<div
					brnMenuItem
					[closeOnClick]="false"
					data-testid="div-item"
					(mouseup)="atMouseUp.push(focusedId())"
					(click)="atClick.push(focusedId())"
				>
					Item
				</div>
				<button
					brnMenuItem
					type="button"
					[closeOnClick]="false"
					data-testid="button-item"
					(mouseup)="atMouseUp.push(focusedId())"
					(click)="atClick.push(focusedId())"
				>
					Button item
				</button>
			</div>
		</div>
	`,
})
class NativePressHost {
	public readonly atMouseUp: (string | null)[] = [];
	public readonly atClick: (string | null)[] = [];

	public focusedId(): string | null {
		return focused();
	}
}

describe('BrnMenu item press', () => {
	it.each(['div-item', 'button-item'])(
		'native press focuses a %s before mouseup and click without hover focus [menu-399]',
		async (id) => {
			const fixture = TestBed.createComponent(NativePressHost);
			await settle(fixture);
			await userEvent.click(get('start'));
			expect(focused()).toBe('start');
			await userEvent.click(get(id));
			await settle(fixture);
			expect(fixture.componentInstance.atMouseUp).toEqual([id]);
			expect(fixture.componentInstance.atClick).toEqual([id]);
			fixture.destroy();
		},
	);
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" [finalFocus]="false">
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="item" (click)="editor.focus()">Focus editor</div>
			</div>
		</div>
		<textarea #editor aria-label="Editor" data-testid="editor"></textarea>
	`,
})
class FocusMoveHost {}

describe('BrnMenu item that moves focus', () => {
	it.each(['mouse', 'Enter'])('preserves focus moved by onClick after %s activation [menu-400]', async (press) => {
		const fixture = TestBed.createComponent(FocusMoveHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(focused()).not.toBe('editor');
		if (press === 'Enter') {
			get('item').focus();
			await userEvent.keyboard('{Enter}');
		} else {
			await userEvent.click(get('item'));
		}
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(focused()).toBe('editor');
		fixture.destroy();
	});
});

type PerfKind = 'item' | 'checkbox' | 'radio';

@Component({
	selector: 'brn-menu-perf-row',
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		{{ rendered() }}
		@switch (kind()) {
			@case ('item') {
				<div brnMenuItem [attr.data-testid]="'row-' + index()">Item {{ index() }}</div>
			}
			@case ('checkbox') {
				<div brnMenuCheckboxItem [attr.data-testid]="'row-' + index()">Item {{ index() }}</div>
			}
			@case ('radio') {
				<div brnMenuRadioItem [value]="index()" [attr.data-testid]="'row-' + index()">Item {{ index() }}</div>
			}
		}
	`,
})
class PerfRow {
	public readonly kind = input.required<PerfKind>();
	public readonly index = input.required<number>();
	public readonly renders = input.required<number[]>();

	public rendered(): string {
		const renders = this.renders();
		renders[this.index()] = (renders[this.index()] ?? 0) + 1;
		return '';
	}
}

@Component({
	imports: [BrnMenuImports, PerfRow],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" [open]="true">
			<button brnMenuTrigger>Open</button>
			<div brnMenuContent *brnMenuPortal>
				<div brnMenuRadioGroup [defaultValue]="-1">
					@for (index of indexes; track index) {
						<brn-menu-perf-row [kind]="kind()" [index]="index" [renders]="renders" />
					}
				</div>
			</div>
		</div>
	`,
})
class PerfHost {
	public readonly kind = signal<PerfKind>('item');
	public readonly indexes = [0, 1, 2, 3];
	public readonly renders = [0, 0, 0, 0];
}

async function rendersWhenHighlightMoves(kind: PerfKind): Promise<number[]> {
	const fixture = TestBed.createComponent(PerfHost);
	const host = fixture.componentInstance;
	host.kind.set(kind);
	await settle(fixture);
	get('row-0').focus();
	await settle(fixture);
	host.renders.fill(0);
	await userEvent.keyboard('{ArrowDown}');
	await settle(fixture);
	expect(focused()).toBe('row-1');
	const renders = [...host.renders];
	fixture.destroy();
	return renders;
}

describe('BrnMenu item rendering', () => {
	it('perf: does not rerender menu items unnecessarily [menu-403]', async () => {
		const [first, second, third, fourth] = await rendersWhenHighlightMoves('item');
		expect(first).toBeGreaterThan(0);
		expect(second).toBeGreaterThan(0);
		expect([third, fourth]).toEqual([0, 0]);
	});

	it('perf: does not rerender menu items unnecessarily [menu-133]', async () => {
		const [first, second, third, fourth] = await rendersWhenHighlightMoves('checkbox');
		expect(first).toBeGreaterThan(0);
		expect(second).toBeGreaterThan(0);
		expect([third, fourth]).toEqual([0, 0]);
	});

	it('perf: does not rerender menu items unnecessarily [menu-492]', async () => {
		const [first, second, third, fourth] = await rendersWhenHighlightMoves('radio');
		expect(first).toBeGreaterThan(0);
		expect(second).toBeGreaterThan(0);
		expect([third, fourth]).toEqual([0, 0]);
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<input aria-label="Name" data-testid="name" [value]="name()" (input)="name.set(field.value)" #field />
				<div brnMenuItem data-testid="save" (activateDetails)="save($event)" (click)="clicks.push('save')">Save</div>
			</div>
		</div>
	`,
})
class ActivateHost {
	public readonly name = signal('');
	public readonly clicks: string[] = [];
	public readonly reasons: string[] = [];

	public save(details: BrnMenuItemActivateDetails): void {
		this.reasons.push(`${details.reason}:${details.event.type}`);
		if (this.name().trim() === '') details.cancel();
	}
}

describe('BrnMenu item activation details', () => {
	let fixture: ComponentFixture<ActivateHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ActivateHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('does not close the menu when onClick prevents Base UI handler [menu-401]', async () => {
		await userEvent.click(get('save'));
		await settle(fixture);
		expect(fixture.componentInstance.clicks).toEqual(['save']);
		expect(fixture.componentInstance.reasons).toEqual(['item-press:click']);
		expect(find('menu')).not.toBeNull();
	});

	it('closes the menu when the activation is not cancelled', async () => {
		await userEvent.fill(get('name'), 'Notes');
		await settle(fixture);
		get('save').focus();
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(fixture.componentInstance.reasons).toEqual(['item-press:click']);
		expect(find('menu')).toBeNull();
	});
});
