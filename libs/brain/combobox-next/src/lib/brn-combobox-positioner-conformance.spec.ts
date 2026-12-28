import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { get, settle, until } from './brn-combobox-testing.test';

const ANCHOR_WIDTH = 72;
const ANCHOR_HEIGHT = 36;
const POPUP_WIDTH = 52;
const OFFSET = 7;
const BASELINE_X = (ANCHOR_WIDTH - POPUP_WIDTH) / 2;

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="scroller" [style]="frame()">
			<div [style.height]="scrolledHeight()">
				<div brnCombobox [open]="true" align="center" [sideOffset]="sideOffset()" [alignOffset]="alignOffset()">
					<input
						brnComboboxInput
						style="display: block; box-sizing: border-box; width: 72px; height: 36px; margin: 0; padding: 0; border: 0"
					/>
					<div
						brnComboboxPopup
						*brnComboboxPortal
						data-testid="popup"
						style="box-sizing: border-box; width: 52px; height: 24px; overflow: hidden"
					>
						Popup
					</div>
				</div>
			</div>
		</div>
	`,
})
class PositionerHost {
	public readonly frame = signal('position: fixed; top: 0; left: 0');
	public readonly scrolledHeight = signal('auto');
	public readonly sideOffset = signal(0);
	public readonly alignOffset = signal(0);
}

function positioner(): HTMLElement {
	const parent = get('popup').parentElement;
	if (parent === null) throw new Error('the popup has no positioner');
	return parent;
}

describe('ComboboxPositioner.test.tsx › positionerConformanceTests on the rewrite', () => {
	let fixture: ComponentFixture<PositionerHost>;
	let host: PositionerHost;

	beforeEach(() => {
		fixture = TestBed.createComponent(PositionerHost);
		host = fixture.componentInstance;
	});

	afterEach(() => {
		fixture.destroy();
	});

	it.each([
		{ prop: 'sideOffset', x: BASELINE_X, y: ANCHOR_HEIGHT + OFFSET },
		{ prop: 'alignOffset', x: BASELINE_X + OFFSET, y: ANCHOR_HEIGHT },
	] as const)('$prop offsets the positioner when a number is specified [cbx-835]', async ({ prop, x, y }) => {
		host[prop].set(OFFSET);
		await until(fixture, () => {
			expect(positioner().style.transform).toBe(`translate(${x}px, ${y}px)`);
		});
		expect(positioner().getBoundingClientRect()).toMatchObject({ x, y });
	});

	it('places the popup on the default side when it fits [cbx-839]', async () => {
		host.frame.set('position: fixed; top: 200px; left: 200px');
		await settle(fixture);
		expect(positioner().getAttribute('data-side')).toBe('bottom');
	});

	it('marks the anchor hidden while a scrolling ancestor clips it [cbx-863]', async () => {
		host.frame.set('height: 60px; overflow: auto');
		host.scrolledHeight.set('300px');
		await settle(fixture);
		expect(positioner().hasAttribute('data-anchor-hidden')).toBe(false);

		get('scroller').scrollTop = 200;
		await until(fixture, () => {
			expect(positioner().hasAttribute('data-anchor-hidden')).toBe(true);
		});

		get('scroller').scrollTop = 0;
		await until(fixture, () => {
			expect(positioner().hasAttribute('data-anchor-hidden')).toBe(false);
		});
	});
});
