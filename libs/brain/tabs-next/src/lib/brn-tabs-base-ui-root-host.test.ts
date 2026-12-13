import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { type BrnTabsChangeDetails, BrnTabsImports } from '../index';
import { mount } from './brn-tabs-testing.test';

export interface RootTab {
	readonly key: string;
	readonly value: unknown;
	readonly disabled: boolean;
	readonly id: string | null;
	readonly label: string;
}

export interface RootPanel {
	readonly key: string;
	readonly value: unknown;
	readonly keepMounted: boolean;
	readonly label: string;
}

export function tab(value: unknown, options: Partial<Omit<RootTab, 'value'>> = {}): RootTab {
	return { key: `tab-${String(value)}`, value, disabled: false, id: null, label: '', ...options };
}

export function panel(value: unknown, options: Partial<Omit<RootPanel, 'value'>> = {}): RootPanel {
	return { key: `panel-${String(value)}`, value, keepMounted: false, label: '', ...options };
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" data-testid="before">Before</button>
		<div
			data-testid="root"
			brnTabs
			[value]="value()"
			[defaultValue]="defaultValue()"
			(valueChange)="changes.push($event)"
			(valueChangeDetails)="record($event)"
		>
			@for (key of [listKey()]; track key) {
				<div brnTabsList [activateOnFocus]="activateOnFocus()">
					@for (tab of tabs(); track tab.key) {
						<button
							brnTabsTrigger
							[value]="tab.value"
							[disabled]="tab.disabled"
							[id]="tab.id"
							(pointerdown)="pointerDowns.push(tab.value)"
						>
							{{ tab.label }}
						</button>
					}
				</div>
			}
			@for (panel of panels(); track panel.key) {
				@if (panel.keepMounted) {
					<div brnTabsContent [value]="panel.value">{{ panel.label }}</div>
				} @else {
					<ng-template [brnTabsPresence]="panel.value">
						<div brnTabsContent>{{ panel.label }}</div>
					</ng-template>
				}
			}
		</div>
	`,
})
export class RootHost {
	public readonly value = signal<unknown>(undefined);
	public readonly defaultValue = signal<unknown>(undefined);
	public readonly activateOnFocus = signal<boolean | null>(null);
	public readonly listKey = signal('populated');
	public readonly tabs = signal<readonly RootTab[]>([]);
	public readonly panels = signal<readonly RootPanel[]>([]);

	public readonly changes: unknown[] = [];
	public readonly details: BrnTabsChangeDetails[] = [];
	public readonly pointerDowns: unknown[] = [];
	public readonly cancels = signal<(details: BrnTabsChangeDetails) => boolean>(() => false);

	public record(details: BrnTabsChangeDetails): void {
		this.details.push(details);
		if (this.cancels()(details)) details.cancel();
	}
}

export interface RootSetup {
	readonly value?: unknown;
	readonly defaultValue?: unknown;
	readonly activateOnFocus?: boolean | null;
	readonly tabs?: readonly RootTab[];
	readonly panels?: readonly RootPanel[];
	readonly cancels?: (details: BrnTabsChangeDetails) => boolean;
}

export function mountRoot(setup: RootSetup): Promise<ComponentFixture<RootHost>> {
	return mount(RootHost, (host) => {
		if ('value' in setup) host.value.set(setup.value);
		if ('defaultValue' in setup) host.defaultValue.set(setup.defaultValue);
		if (setup.activateOnFocus !== undefined) host.activateOnFocus.set(setup.activateOnFocus);
		if (setup.tabs !== undefined) host.tabs.set(setup.tabs);
		if (setup.panels !== undefined) host.panels.set(setup.panels);
		if (setup.cancels !== undefined) host.cancels.set(setup.cancels);
	});
}

export function ariaSelected(): (string | null)[] {
	return Array.from(document.querySelectorAll('[role="tab"]')).map((element) => element.getAttribute('aria-selected'));
}

export function allPanels(): HTMLElement[] {
	return Array.from(document.querySelectorAll<HTMLElement>('[role="tabpanel"]'));
}

export function at<T>(items: readonly T[], index: number): T {
	const item = items[index];
	if (item === undefined) throw new Error(`nothing at index ${index}`);
	return item;
}
