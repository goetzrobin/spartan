import {
	Directive,
	type EmbeddedViewRef,
	Renderer2,
	type TemplateRef,
	ViewContainerRef,
	effect,
	inject,
	input,
	signal,
	untracked,
} from '@angular/core';
import type { BrnNavigationMenuItemRef } from './brn-navigation-menu';

const ELEMENT_NODE = 1;

export function brnNavigationMenuPanelView(
	container: ViewContainerRef,
	template: () => TemplateRef<unknown> | null,
	hidden: () => boolean,
): void {
	const renderer = inject(Renderer2);
	const view = signal<EmbeddedViewRef<unknown> | null>(null);
	effect((onCleanup) => {
		const current = template();
		if (current === null) return;
		const created = untracked(() => container.createEmbeddedView(current));
		view.set(created);
		onCleanup(() => {
			view.set(null);
			created.destroy();
		});
	});
	effect(() => {
		const current = view();
		if (current === null) return;
		const hide = hidden();
		for (const node of current.rootNodes as Node[]) {
			if (node.nodeType !== ELEMENT_NODE) continue;
			if (hide) renderer.setAttribute(node, 'hidden', '');
			else renderer.removeAttribute(node, 'hidden');
		}
	});
}

@Directive({ selector: 'ng-container[brnNavigationMenuPanelOutlet]' })
export class BrnNavigationMenuPanelOutlet {
	public readonly panel = input.required<BrnNavigationMenuItemRef>({ alias: 'brnNavigationMenuPanelOutlet' });
	public readonly hidden = input.required<boolean>({ alias: 'brnNavigationMenuPanelOutletHidden' });

	constructor() {
		brnNavigationMenuPanelView(
			inject(ViewContainerRef),
			() => this.panel().template(),
			() => this.hidden(),
		);
	}
}
