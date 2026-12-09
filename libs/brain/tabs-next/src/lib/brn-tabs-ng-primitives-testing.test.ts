import { ChangeDetectionStrategy, Component, signal, type Type, type WritableSignal } from '@angular/core';
import type { BrnOrientation } from '@spartan-ng/brain/core';
import { BrnTabsImports } from '../index';

export interface NgpHost {
	readonly changes: unknown[];
	readonly value: WritableSignal<string | null>;
	readonly orientation: WritableSignal<BrnOrientation>;
	readonly show: WritableSignal<boolean>;
}

export function hostOf(template: string, imports: readonly unknown[] = []): Type<NgpHost> {
	@Component({
		imports: [BrnTabsImports, ...(imports as Type<unknown>[])],
		changeDetection: ChangeDetectionStrategy.OnPush,
		template,
	})
	class Host implements NgpHost {
		public readonly changes: unknown[] = [];
		public readonly value = signal<string | null>('overview');
		public readonly orientation = signal<BrnOrientation>('horizontal');
		public readonly show = signal(false);
	}
	return Host;
}

export function threeTabs(rootAttrs = '', listAttrs = ''): string {
	return `<div brnTabs data-testid="root" ${rootAttrs}>
			<div brnTabsList ${listAttrs}>
				<button brnTabsTrigger="overview">Overview</button>
				<button brnTabsTrigger="features">Features</button>
				<button brnTabsTrigger="docs">Docs</button>
			</div>
			<div brnTabsContent="overview">Overview content</div>
			<div brnTabsContent="features">Features content</div>
			<div brnTabsContent="docs">Docs content</div>
		</div>`;
}

function named(role: string, name: string): HTMLElement {
	const found = Array.from(document.querySelectorAll<HTMLElement>(`[role="${role}"]`)).filter(
		(element) => element.textContent?.trim() === name,
	);
	if (found.length !== 1) throw new Error(`expected one ${role} named ${name}, found ${found.length}`);
	return found[0];
}

export function tab(name: string): HTMLElement {
	return named('tab', name);
}

export function radio(name: string): HTMLElement {
	return named('radio', name);
}

export function list(): HTMLElement {
	const found = document.querySelectorAll<HTMLElement>('[role="tablist"]');
	if (found.length !== 1) throw new Error(`expected one tablist, found ${found.length}`);
	return found[0];
}

export function panelOf(name: string): HTMLElement {
	const id = tab(name).id;
	const found = Array.from(document.querySelectorAll<HTMLElement>('[role="tabpanel"]')).filter(
		(element) => element.getAttribute('aria-labelledby') === id,
	);
	if (found.length !== 1) throw new Error(`expected one tabpanel labelled by ${name}, found ${found.length}`);
	return found[0];
}

export function panelWith(text: string): HTMLElement {
	const found = Array.from(document.querySelectorAll<HTMLElement>('[role="tabpanel"]')).filter(
		(element) => element.textContent?.trim() === text,
	);
	if (found.length !== 1) throw new Error(`expected one tabpanel with text ${text}, found ${found.length}`);
	return found[0];
}

export function keyDown(element: HTMLElement, key: string): boolean {
	return element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}
