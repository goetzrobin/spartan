import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span #other data-testid="other" style="display: block; width: 90px; margin-left: 200px">Other</span>
		<div brnCombobox align="start" style="margin-left: 60px" [anchor]="given() ? other : undefined">
			@switch (layout()) {
				@case ('group') {
					<div brnComboboxInputGroup data-testid="group" style="display: flex; width: 300px; padding-left: 40px">
						<input brnComboboxInput style="width: 120px" />
						<button brnComboboxTrigger data-testid="trigger">Open</button>
					</div>
				}
				@case ('plain') {
					<input brnComboboxInput data-testid="input" style="width: 120px" />
					<button brnComboboxTrigger data-testid="trigger" style="width: 60px">Open</button>
				}
				@case ('popup') {
					<button brnComboboxTrigger>First</button>
					<button brnComboboxTrigger data-testid="trigger" style="width: 60px">Open</button>
				}
			}
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup" style="width: 80px">
				@if (layout() === 'popup') {
					<input brnComboboxInput style="width: 40px" />
				}
				<div brnComboboxList><div brnComboboxItem value="One">One</div></div>
			</div>
		</div>
	`,
})
class DefaultAnchorHost {
	public readonly layout = signal<'group' | 'plain' | 'popup'>('plain');
	public readonly given = signal(false);
}

describe('ComboboxPositioner.test.tsx default anchor on the rewrite', () => {
	let fixture: ComponentFixture<DefaultAnchorHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function pressed(setup: (host: DefaultAnchorHost) => void): Promise<void> {
		fixture = TestBed.createComponent(DefaultAnchorHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		await userEvent.click(get('trigger'));
	}

	async function anchoredTo(id: string): Promise<void> {
		await until(fixture, () => {
			const anchor = get(id).getBoundingClientRect();
			expect(get('popup').getBoundingClientRect().left).toBeCloseTo(anchor.left, 0);
			const width = get('popup').parentElement?.style.getPropertyValue('--anchor-width') ?? '';
			expect(Number.parseFloat(width)).toBeCloseTo(anchor.width, 0);
		});
	}

	it('uses the input group when present [cbx-270]', async () => {
		await pressed((host) => {
			host.layout.set('group');
		});
		await anchoredTo('group');
	});

	it('uses the input when the trigger beside it opened the popup', async () => {
		await pressed(() => undefined);
		await anchoredTo('input');
	});

	it('uses the pressed trigger when the input is inside the popup', async () => {
		await pressed((host) => {
			host.layout.set('popup');
		});
		await anchoredTo('trigger');
	});

	it('uses the anchor it is given before the input', async () => {
		await pressed((host) => {
			host.given.set(true);
		});
		await anchoredTo('other');
	});
});
