import { Directive, input } from '@angular/core';
import { cn } from 'cn';
import { button, CARD, CONTENT, TITLE, type Size, type Variant } from '../classes';
import { MARK, flags, keepClasses, provideClassMerge } from '../keep';

export const classes = (source: string | (() => any)) => keepClasses(source, { merge: cn });
export const NAME = 'mixed';
export const providers: any[] = [provideClassMerge(cn, 'wrap')];
@Directive({ selector: '[hCard]', host: { class: CARD + MARK } })
export class HCard {}
@Directive({ selector: '[hTitle]', host: { class: TITLE + MARK } })
export class HTitle {}
@Directive({ selector: '[hContent]', host: { class: CONTENT + MARK } })
export class HContent {}
@Directive({ selector: '[hBtn]' })
export class HBtn {
	public readonly variant = input<Variant>('default');
	public readonly size = input<Size>('default');
	constructor() {
		classes(() => button(this.variant(), this.size()));
	}
}

@Directive({ selector: '[cA]', host: { class: 'p-4' + MARK } })
export class A {}
@Directive({ selector: '[cB]', host: { class: 'p-6' + MARK } })
export class B {}
@Directive({ selector: '[cV]' })
export class V {
	public readonly tone = input('p-4', { alias: 'cV' });
	constructor() {
		classes(() => this.tone());
	}
}
@Directive({ selector: '[cOuter]', hostDirectives: [A] })
export class Outer {
	constructor() {
		classes('p-6');
	}
}
