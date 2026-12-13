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
				<button brnTabsTrigger value="overview">Overview</button>
				<button brnTabsTrigger value="features">Features</button>
				<button brnTabsTrigger value="docs">Docs</button>
			</div>
			<div brnTabsContent value="overview">Overview content</div>
			<div brnTabsContent value="features">Features content</div>
			<div brnTabsContent value="docs">Docs content</div>
		</div>`;
}

function only(found: ArrayLike<HTMLElement>, what: string): HTMLElement {
	const element = found[0];
	if (found.length !== 1 || element === undefined) {
		throw new Error(
			`Expected one ${what}, found ${found.length}. The helpers address a part by its role and name, ` +
				`so it must be unique in the fixture. Fix: render exactly one ${what} in the fixture template.`,
		);
	}
	return element;
}

function named(role: string, name: string): HTMLElement {
	const found = Array.from(document.querySelectorAll<HTMLElement>(`[role="${role}"]`)).filter(
		(element) => element.textContent?.trim() === name,
	);
	return only(found, `${role} named ${name}`);
}

export function tab(name: string): HTMLElement {
	return named('tab', name);
}

export function radio(name: string): HTMLElement {
	return named('radio', name);
}

export function list(): HTMLElement {
	const found = document.querySelectorAll<HTMLElement>('[role="tablist"]');
	return only(found, 'tablist');
}

export function panelOf(name: string): HTMLElement {
	const id = tab(name).id;
	const found = Array.from(document.querySelectorAll<HTMLElement>('[role="tabpanel"]')).filter(
		(element) => element.getAttribute('aria-labelledby') === id,
	);
	return only(found, `tabpanel labelled by ${name}`);
}

export function panelWith(text: string): HTMLElement {
	const found = Array.from(document.querySelectorAll<HTMLElement>('[role="tabpanel"]')).filter(
		(element) => element.textContent?.trim() === text,
	);
	return only(found, `tabpanel with text ${text}`);
}

export function keyDown(element: HTMLElement, key: string): boolean {
	return element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}
