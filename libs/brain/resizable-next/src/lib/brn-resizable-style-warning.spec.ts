import { ChangeDetectionStrategy, Component, signal, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from 'vitest';
import { BrnResizableImports } from '../index';
import { settle } from './brn-resizable-testing.test';

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group id="plain" style="width: 400px; height: 200px; margin: 4px; color: red">
			<brn-resizable-panel id="plain-left" style="flex: 1; margin: 3px; width: 50px; color: red; overflow: auto" />
			<brn-resizable-handle />
			<brn-resizable-panel id="plain-right" class="extra" style="padding-top: 6px; height: 20px" />
		</brn-resizable-group>
	`,
})
class HarmlessStyles {}

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group id="blocky" style="display: block; width: 400px; height: 200px">
			<brn-resizable-panel id="blocky-left" />
			<brn-resizable-panel id="blocky-right" />
		</brn-resizable-group>
	`,
})
class BlockGroup {}

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group id="columns" orientation="vertical" style="flex-direction: row; width: 400px; height: 200px">
			<brn-resizable-panel id="columns-top" />
			<brn-resizable-panel id="columns-bottom" />
		</brn-resizable-group>
	`,
})
class WrongDirection {}

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group id="padded" style="width: 400px; height: 200px">
			<brn-resizable-panel id="padded-left" style="padding-left: 12px" />
			<brn-resizable-panel id="padded-right" style="flex-basis: 10%" [style.flex-grow]="grow()" />
		</brn-resizable-group>
	`,
})
class BreakingPanels {
	public readonly grow = signal('1');
}

const GROUP_ADVICE =
	'A style on the element overrides the layout style the group sets. ' +
	'Fix: remove it, or put it on a wrapper element around the `brnResizableGroup`.';
const PANEL_ADVICE =
	'A style on the element overrides the sizing style the panel sets. ' +
	'Fix: move it to an element inside the `brnResizablePanel`.';

function warnings(spy: MockInstance<typeof console.warn>): string[] {
	return spy.mock.calls.map((call) => String(call[0]));
}

describe('dev-mode style warnings [rrp-65] [rrp-92]', () => {
	let spy: MockInstance<typeof console.warn>;

	beforeEach(() => {
		spy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
	});

	afterEach(() => {
		spy.mockRestore();
	});

	async function create<T>(type: Type<T>) {
		const fixture = TestBed.createComponent(type);
		await settle(fixture);
		return fixture;
	}

	test('a group and panels with harmless styles do not warn', async () => {
		await create(HarmlessStyles);
		expect(warnings(spy)).toEqual([]);
	});

	test('display: block on the group warns once', async () => {
		const fixture = await create(BlockGroup);
		await settle(fixture);
		expect(warnings(spy)).toEqual([
			'BrnResizableGroup: <brn-resizable-group id="blocky"> has display: block (needs flex). ' + GROUP_ADVICE,
		]);
	});

	test('a flex-direction across the orientation warns', async () => {
		await create(WrongDirection);
		expect(warnings(spy)).toEqual([
			'BrnResizableGroup: <brn-resizable-group id="columns"> has flex-direction: row (needs column). ' + GROUP_ADVICE,
		]);
	});

	test('panel styles that break sizing warn once per panel, also after the binding changes', async () => {
		const fixture = await create(BreakingPanels);
		fixture.componentInstance.grow.set('2');
		await settle(fixture);
		expect(warnings(spy)).toEqual([
			'BrnResizablePanel: <brn-resizable-panel id="padded-left"> has padding-left: 12px (needs 0px). ' + PANEL_ADVICE,
			'BrnResizablePanel: <brn-resizable-panel id="padded-right"> has flex-grow: 1 (needs its size, 100) and ' +
				'flex-basis: 10% (needs 0px). ' +
				PANEL_ADVICE,
		]);
	});
});
