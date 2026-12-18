import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnSelectImports } from '../index';
import { find, get, settle, until } from './brn-select-testing.test';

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
});
