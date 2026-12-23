// @ts-ignore added to the installed core by fork-patch.mjs
import { provideClassMerge } from '@angular/core';
import { cn } from 'cn';
import { computed, Directive, input } from '@angular/core';
import { button, CARD, CONTENT, TITLE, type Size, type Variant } from '../classes';
export const NAME = 'core';
export const providers: any[] = [provideClassMerge((list: string[]) => cn(list))];
@Directive({ selector: '[hCard]', host: { class: CARD } })
export class HCard {}
@Directive({ selector: '[hTitle]', host: { class: TITLE } })
export class HTitle {}
@Directive({ selector: '[hContent]', host: { class: CONTENT } })
export class HContent {}
@Directive({ selector: '[hBtn]', host: { '[class]': 'cls()' } })
export class HBtn {
	public readonly variant = input<Variant>('default');
	public readonly size = input<Size>('default');
	protected readonly cls = computed(() => button(this.variant(), this.size()));
}

@Directive({ selector: '[cA]', host: { class: 'p-4' } })
export class A {}
@Directive({ selector: '[cB]', host: { class: 'p-6' } })
export class B {}
@Directive({ selector: '[cV]', host: { '[class]': 'tone()' } })
export class V {
	public readonly tone = input('p-4', { alias: 'cV' });
}
@Directive({ selector: '[cOuter]', hostDirectives: [A], host: { class: 'p-6' } })
export class Outer {}
