import { Directive, input } from '@angular/core';
import { cn } from 'cn';
import { button, CARD, CONTENT, TITLE, type Size, type Variant } from '../classes';
import { flags, keepClasses, provideClassMerge } from '../keep';

flags.suppressChanging = false;
export const classes = (source: string | (() => any)) => keepClasses(source, { merge: cn });
export const NAME = 'keepnosup';
export const providers: any[] = [provideClassMerge(cn, 'wrap')];
@Directive({ selector: '[hCard]' })
export class HCard {
	constructor() {
		classes(CARD);
	}
}
@Directive({ selector: '[hTitle]' })
export class HTitle {
	constructor() {
		classes(TITLE);
	}
}
@Directive({ selector: '[hContent]' })
export class HContent {
	constructor() {
		classes(CONTENT);
	}
}
@Directive({ selector: '[hBtn]' })
export class HBtn {
	public readonly variant = input<Variant>('default');
	public readonly size = input<Size>('default');
	constructor() {
		classes(() => button(this.variant(), this.size()));
	}
}

@Directive({ selector: '[cA]' })
export class A {
	constructor() {
		classes('p-4');
	}
}
@Directive({ selector: '[cB]' })
export class B {
	constructor() {
		classes('p-6');
	}
}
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
