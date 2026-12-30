import {
	ChangeDetectionStrategy,
	Component,
	type ElementRef,
	type EnvironmentProviders,
	type Provider,
	afterNextRender,
	input,
	inputBinding,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
	signal,
	viewChild,
} from '@angular/core';
import { type ComponentFixture, ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import type { BrnPopoverContainer } from '@spartan-ng/brain/popover-next';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { get, settle } from './brn-combobox-testing.test';

const brnChangeDetectionModes: [string, (Provider | EnvironmentProviders)[]][] = [
	['zone', [provideZoneChangeDetection(), { provide: ComponentFixtureAutoDetect, useValue: true }]],
	['zoneless', [provideZonelessChangeDetection()]],
];

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [defaultOpen]="true">
			<div brnComboboxPopup *brnComboboxPortal="let ctx; container: container()" data-testid="popup">
				<div brnComboboxList><div brnComboboxItem value="item">Item</div></div>
			</div>
		</div>
	`,
})
class ContainerHost {
	public readonly container = input<BrnPopoverContainer>(null);
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (ancestor()) {
			<div #box data-testid="container">
				<div brnCombobox [defaultOpen]="true">
					<div brnComboboxPopup *brnComboboxPortal="let ctx; container: box" data-testid="popup">
						<div brnComboboxList><div brnComboboxItem value="item">Item</div></div>
					</div>
				</div>
			</div>
		} @else {
			<div brnCombobox [defaultOpen]="true">
				<div brnComboboxPopup *brnComboboxPortal="let ctx; container: box" data-testid="popup">
					<div brnComboboxList><div brnComboboxItem value="item">Item</div></div>
				</div>
			</div>
			<div #box data-testid="container"></div>
		}
	`,
})
class TemplateRefHost {
	public readonly ancestor = input.required<boolean>();
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (_shown()) {
			<div #box data-testid="container"></div>
		}
		<div brnCombobox [defaultOpen]="true">
			<div brnComboboxPopup *brnComboboxPortal="let ctx; container: _box()?.nativeElement ?? null" data-testid="popup">
				<div brnComboboxList><div brnComboboxItem value="item">Item</div></div>
			</div>
		</div>
	`,
})
class LateContainerHost {
	protected readonly _shown = signal(false);
	protected readonly _box = viewChild<ElementRef<HTMLElement>>('box');

	constructor() {
		afterNextRender(() => this._shown.set(true));
	}
}

describe.each(brnChangeDetectionModes)(
	'ComboboxPortal.test.tsx › portalConformanceTests on the rewrite (%s)',
	(_mode, providers) => {
		const fixtures: ComponentFixture<unknown>[] = [];
		let container: HTMLElement;

		beforeEach(() => {
			TestBed.configureTestingModule({ providers });
			container = document.body.appendChild(document.createElement('div'));
		});

		afterEach(() => {
			for (const fixture of fixtures.splice(0)) fixture.destroy();
			container.remove();
		});

		async function renderInto(value: BrnPopoverContainer): Promise<void> {
			const fixture = TestBed.createComponent(ContainerHost);
			fixtures.push(fixture);
			fixture.componentRef.setInput('container', value);
			await settle(fixture);
		}

		describe('prop: container', () => {
			it('renders the popup inside an element [cbx-912]', async () => {
				await renderInto(container);

				expect(container.contains(get('popup'))).toBe(true);
			});

			it('moves the popup when the container changes [cbx-915]', async () => {
				const fixture = TestBed.createComponent(ContainerHost);
				fixtures.push(fixture);
				await settle(fixture);
				expect(container.contains(get('popup'))).toBe(false);

				fixture.componentRef.setInput('container', container);
				await settle(fixture);
				expect(container.contains(get('popup'))).toBe(true);

				fixture.componentRef.setInput('container', null);
				await settle(fixture);
				expect(get('popup').isConnected).toBe(true);
				expect(container.contains(get('popup'))).toBe(false);
			});

			it('renders the popup inside a container that is set after the first render [cbx-914]', async () => {
				const fixture = TestBed.createComponent(LateContainerHost);
				fixtures.push(fixture);
				await settle(fixture);

				expect(get('container').contains(get('popup'))).toBe(true);
			});

			it.each([
				{ name: 'an ancestor', ancestor: true },
				{ name: 'a later sibling', ancestor: false },
			])('renders the popup inside the element of a template reference on $name [cbx-913]', async ({ ancestor }) => {
				const fixture = TestBed.createComponent(TemplateRefHost, {
					bindings: [inputBinding('ancestor', () => ancestor)],
				});
				fixtures.push(fixture);
				await settle(fixture);

				expect(get('container').contains(get('popup'))).toBe(true);
			});
		});
	},
);
