import { computed, Directive, input } from '@angular/core';
import { cn } from 'cn';
import { packed, provideHostMerge } from '../host-merge3';
import { fixed } from '../fixed';
import { button, CARD, CONTENT, TITLE, type Size, type Variant } from '../classes';
export const NAME = 'hostclass';
export const providers: any[] = [provideHostMerge(cn)];
@Directive({ selector: '[hCard]', host: { class: fixed(CARD) } })
export class HCard {}
@Directive({ selector: '[hTitle]', host: { class: fixed(TITLE) } })
export class HTitle {}
@Directive({ selector: '[hContent]', host: { class: fixed(CONTENT) } })
export class HContent {}
@Directive({ selector: '[hBtn]', host: { '[class]': 'cls()' } })
export class HBtn {
	public readonly variant = input<Variant>('default');
	public readonly size = input<Size>('default');
	protected readonly cls = computed(() => packed(button(this.variant(), this.size())));
}

@Directive({ selector: '[cA]', host: { class: fixed('p-4') } })
export class A {}
@Directive({ selector: '[cB]', host: { class: fixed('p-6') } })
export class B {}
@Directive({ selector: '[cV]', host: { '[class]': 'cls()' } })
export class V {
	public readonly tone = input('p-4', { alias: 'cV' });
	protected readonly cls = computed(() => packed(this.tone()));
}
@Directive({ selector: '[cOuter]', hostDirectives: [A], host: { class: fixed('p-6') } })
export class Outer {}
