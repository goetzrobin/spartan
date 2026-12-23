import { computed, Directive, input } from '@angular/core';
import { cn } from 'cn';
import { button, CARD, CONTENT, TITLE, type Size, type Variant } from '../classes';
import { MARK, provideHostMerge } from '../host-merge2';
export const NAME = 'hostderive';
export const providers: any[] = [provideHostMerge(cn, 'derive', true)];
@Directive({ selector: '[hCard]', host: { class: CARD + MARK } })
export class HCard {}
@Directive({ selector: '[hTitle]', host: { class: TITLE + MARK } })
export class HTitle {}
@Directive({ selector: '[hContent]', host: { class: CONTENT + MARK } })
export class HContent {}
@Directive({ selector: '[hBtn]', host: { class: MARK, '[attr.brn-class]': 'cls()' } })
export class HBtn {
	public readonly variant = input<Variant>('default');
	public readonly size = input<Size>('default');
	protected readonly cls = computed(() => button(this.variant(), this.size()));
}

@Directive({ selector: '[cA]', host: { class: 'p-4' + MARK } })
export class A {}
@Directive({ selector: '[cB]', host: { class: 'p-6' + MARK } })
export class B {}
@Directive({ selector: '[cV]', host: { class: MARK, '[attr.brn-class]': 'tone()' } })
export class V {
	public readonly tone = input('p-4', { alias: 'cV' });
}
@Directive({ selector: '[cOuter]', hostDirectives: [A], host: { class: 'p-6' + MARK } })
export class Outer {}
