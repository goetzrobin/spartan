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
				@case ('anchor') {
					<div brnComboboxInputGroup style="width: 200px">
						<div brnComboboxAnchor style="width: 400px">
							<div brnComboboxAnchor data-testid="anchor" style="width: 300px; margin-left: 30px">
								<input brnComboboxInput style="width: 120px" />
							</div>
						</div>
						<button brnComboboxTrigger data-testid="trigger">Open</button>
					</div>
				}
				@case ('popup') {
					<button brnComboboxTrigger>First</button>
					<button brnComboboxTrigger data-testid="trigger" style="width: 60px">Open</button>
				}
			}
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup" style="width: 80px">
				@if (layout() === 'popup') {
					<div brnComboboxAnchor><input brnComboboxInput style="width: 40px" /></div>
				}
				<div brnComboboxList><div brnComboboxItem value="One">One</div></div>
			</div>
		</div>
	`,
})
class DefaultAnchorHost {
	public readonly layout = signal<'group' | 'plain' | 'popup' | 'anchor'>('plain');
	public readonly given = signal(false);
}

@Component({
	selector: 'brn-wrapped-field',
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnComboboxInputGroup data-testid="group" style="display: flex; width: 300px; padding-left: 40px">
			<input brnComboboxInput style="width: 120px" />
			<button brnComboboxTrigger data-testid="trigger">Open</button>
		</div>
	`,
})
class WrappedField {}

@Component({
	imports: [BrnComboboxImports, WrappedField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox align="start" style="margin-left: 60px">
			@if (nested()) {
				<input brnComboboxInput data-testid="input" style="width: 120px" />
				<button brnComboboxTrigger data-testid="outer">Open</button>
				<div brnCombobox>
					<div brnComboboxInputGroup style="width: 300px"><input brnComboboxInput /></div>
				</div>
			} @else {
				<brn-wrapped-field />
			}
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup" style="width: 80px">
				<div brnComboboxList><div brnComboboxItem value="One">One</div></div>
			</div>
		</div>
	`,
})
class RegisteredGroupHost {
	public readonly nested = signal(false);
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [open]="true">
			<button brnComboboxTrigger>Outer</button>
			<div brnComboboxPopup *brnComboboxPortal style="width: 400px; padding-left: 60px">
				<input brnComboboxInput />
				<div brnCombobox align="start">
					<input brnComboboxInput data-testid="input" style="width: 120px" />
					<button brnComboboxTrigger data-testid="trigger" style="width: 60px">Open</button>
					<div brnComboboxPopup *brnComboboxPortal data-testid="popup" style="width: 80px">
						<div brnComboboxList><div brnComboboxItem value="One">One</div></div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class ComboboxInPopupHost {}

describe('ComboboxPositioner.test.tsx default anchor on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function pressed(setup: (host: DefaultAnchorHost) => void): Promise<void> {
		const created = TestBed.createComponent(DefaultAnchorHost);
		fixture = created;
		setup(created.componentInstance);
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

	it('uses the input when input group is absent and the trigger beside it opened the popup [cbx-269]', async () => {
		await pressed(() => undefined);
		await anchoredTo('input');
	});

	it('uses the pressed trigger when the input is inside the popup', async () => {
		await pressed((host) => {
			host.layout.set('popup');
		});
		await anchoredTo('trigger');
	});

	it('uses the last created one of two anchor parts, before the input group around them', async () => {
		await pressed((host) => {
			host.layout.set('anchor');
		});
		await anchoredTo('anchor');
	});

	it('uses the anchor it is given before the input', async () => {
		await pressed((host) => {
			host.given.set(true);
		});
		await anchoredTo('other');
	});

	it('uses the given anchor before the input group and before the trigger of a popup input', async () => {
		for (const layout of ['group', 'anchor', 'popup'] as const) {
			await pressed((host) => {
				host.layout.set(layout);
				host.given.set(true);
			});
			await anchoredTo('other');
			if (layout !== 'popup') fixture.destroy();
		}
	});

	it('uses an input group that sits inside a wrapping component', async () => {
		fixture = TestBed.createComponent(RegisteredGroupHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await anchoredTo('group');
	});

	it('leaves the input group of a nested combobox to that combobox', async () => {
		const created = TestBed.createComponent(RegisteredGroupHost);
		fixture = created;
		created.componentInstance.nested.set(true);
		await settle(fixture);
		await userEvent.click(get('outer'));
		await anchoredTo('input');
	});

	it('uses the own input of a combobox that sits in the popup of another combobox', async () => {
		fixture = TestBed.createComponent(ComboboxInPopupHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await anchoredTo('input');
	});
});
