import { ApplicationRef, ChangeDetectionStrategy, ChangeDetectorRef, Component, inject, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnSelectImports } from '../index';
import { find, get, hover, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [value]="value()" [open]="true">
			<button brnSelectTrigger data-testid="trigger">Pick</button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectItem value="a">
					a
					<ng-template brnSelectItemIndicatorPresence [brnSelectItemIndicatorPresenceKeepMounted]="keepMounted()">
						<span brnSelectItemIndicator data-testid="indicator"></span>
					</ng-template>
				</div>
				<div brnSelectItem value="b">b</div>
			</div>
		</div>
	`,
})
class Controlled {
	public readonly value = signal('b');
	public readonly keepMounted = signal(false);
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect multiple defaultOpen [defaultValue]="['a']">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectItem value="a" data-testid="option-a">
					a
					<ng-template brnSelectItemIndicatorPresence brnSelectItemIndicatorPresenceKeepMounted>
						<span brnSelectItemIndicator data-testid="indicator"></span>
					</ng-template>
				</div>
				<div brnSelectItem value="b">b</div>
			</div>
		</div>
	`,
})
class Multiple {}

interface Fruit {
	readonly id: string;
	readonly family: string;
}

const APPLE: Fruit = { id: 'apple', family: 'pome' };
const PEAR: Fruit = { id: 'pear', family: 'pome' };

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [value]="apple" [open]="true" [isItemEqualToValue]="equal()">
			<button brnSelectTrigger>Pick</button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectItem [value]="apple">apple</div>
				<div brnSelectItem [value]="pear" data-testid="pear">
					pear
					<ng-template brnSelectItemIndicatorPresence>
						<span brnSelectItemIndicator data-testid="mounted-indicator"></span>
					</ng-template>
					<span brnSelectItemIndicator data-testid="kept-indicator"></span>
				</div>
			</div>
		</div>
	`,
})
class Compared {
	public readonly apple = APPLE;
	public readonly pear = PEAR;
	public readonly equal = signal<(item: Fruit, value: Fruit) => boolean>((item, value) => item.id === value.id);
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect multiple defaultOpen [value]="value()" (itemHighlighted)="selectAndReveal()">
			<button brnSelectTrigger>Pick</button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectItem value="a" data-testid="option-a">
					a
					@if (revealed()) {
						<span brnSelectItemIndicator data-testid="late-indicator"></span>
					}
				</div>
			</div>
		</div>
	`,
})
class Revealed {
	private readonly _changes = inject(ChangeDetectorRef);
	private readonly _application = inject(ApplicationRef);
	public readonly value = signal<readonly string[]>([]);
	public readonly revealed = signal(false);

	public selectAndReveal(): void {
		if (this.revealed()) return;
		this.value.set(['a']);
		this._render();
		this.revealed.set(true);
		this._render();
	}

	private _render(): void {
		this._changes.detectChanges();
		this._application.tick();
	}
}

async function render<Host>(host: new () => Host, setup: (instance: Host) => void = () => undefined) {
	const fixture: ComponentFixture<Host> = TestBed.createComponent(host);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

async function select(fixture: ComponentFixture<Controlled>, value: string): Promise<void> {
	fixture.componentInstance.value.set(value);
	fixture.detectChanges();
	await fixture.whenStable();
}

describe('<Select.ItemIndicator />', () => {
	it('settles out of its transition state after the item is deselected [sel-87]', async () => {
		const fixture = await render(Multiple);
		const indicator = get('indicator');
		expect(indicator.hasAttribute('data-selected')).toBe(true);

		get('option-a').click();

		await until(fixture, () => {
			expect(indicator.hasAttribute('data-selected')).toBe(false);
		});
		await until(fixture, () => {
			expect(indicator.hasAttribute('data-ending-style')).toBe(false);
		});
		expect(get('indicator')).toBe(indicator);
	});

	it('mounts only while selected when keepMounted is false [sel-88]', async () => {
		const fixture = await render(Controlled);

		expect(find('indicator')).toBe(null);

		await select(fixture, 'a');

		const indicator = get('indicator');
		expect(indicator.hasAttribute('data-selected')).toBe(true);
		expect(indicator.getAttribute('aria-hidden')).toBe('true');
		expect(indicator.hasAttribute('selected')).toBe(false);

		await select(fixture, 'b');
		await until(fixture, () => {
			expect(find('indicator')).toBe(null);
		});

		await select(fixture, 'a');

		expect(get('indicator').hasAttribute('data-selected')).toBe(true);
	});

	it('preserves the kept-mounted element across selection changes [sel-89]', async () => {
		const fixture = await render(Controlled, (host) => {
			host.keepMounted.set(true);
		});
		const indicator = get('indicator');

		expect(indicator.hasAttribute('data-selected')).toBe(false);
		expect(indicator.hasAttribute('hidden')).toBe(false);

		await select(fixture, 'a');

		expect(get('indicator')).toBe(indicator);
		expect(indicator.hasAttribute('data-selected')).toBe(true);

		await select(fixture, 'b');

		expect(get('indicator')).toBe(indicator);
		expect(indicator.hasAttribute('data-selected')).toBe(false);
		await until(fixture, () => {
			expect(indicator.hasAttribute('data-ending-style')).toBe(false);
		});

		await select(fixture, 'a');

		expect(get('indicator')).toBe(indicator);
		expect(indicator.hasAttribute('data-selected')).toBe(true);
	});

	it('an indicator without a presence stays in the item and is hidden while the item is not selected', async () => {
		TestBed.overrideComponent(Controlled, {
			set: {
				template: `
					<div brnSelect [value]="value()" [open]="true">
						<button brnSelectTrigger>Pick</button>
						<div brnSelectPopup *brnSelectPortal>
							<div brnSelectItem value="a">a<span brnSelectItemIndicator data-testid="indicator"></span></div>
						</div>
					</div>
				`,
			},
		});
		const fixture = await render(Controlled);
		const indicator = get('indicator');
		expect(indicator.hasAttribute('hidden')).toBe(true);

		await select(fixture, 'a');

		expect(get('indicator')).toBe(indicator);
		expect(indicator.hasAttribute('hidden')).toBe(false);
		expect(indicator.hasAttribute('data-selected')).toBe(true);
	});

	it('follows the selection when isItemEqualToValue changes while the popup is open', async () => {
		const fixture = await render(Compared);
		expect(get('pear').getAttribute('aria-selected')).toBe('false');
		expect(find('mounted-indicator')).toBe(null);
		expect(get('kept-indicator').hasAttribute('hidden')).toBe(true);

		fixture.componentInstance.equal.set((item, value) => item.family === value.family);
		await until(fixture, () => {
			expect(get('pear').getAttribute('aria-selected')).toBe('true');
		});

		await until(fixture, () => {
			expect(get('mounted-indicator').hasAttribute('data-selected')).toBe(true);
			expect(get('mounted-indicator').hasAttribute('data-starting-style')).toBe(false);
		});
		expect(get('kept-indicator').hasAttribute('hidden')).toBe(false);

		fixture.componentInstance.equal.set((item, value) => item.id === value.id);

		await until(fixture, () => {
			expect(find('mounted-indicator')).toBe(null);
			expect(get('kept-indicator').hasAttribute('hidden')).toBe(true);
		});
	});

	it('an indicator rendered while a value change waits behind the event in flight shows the new selection', async () => {
		const fixture = await render(Revealed);

		hover(get('option-a'));

		expect(get('late-indicator').parentElement).toBe(get('option-a'));
		await until(fixture, () => {
			expect(get('option-a').getAttribute('aria-selected')).toBe('true');
			expect(get('late-indicator').hasAttribute('hidden')).toBe(false);
		});
	});
});
