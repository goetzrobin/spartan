import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnButton } from '../index';

@Component({
	imports: [BrnButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnButton [nativeButton]="options()?.value" data-testid="button">Button</button>
		<a brnButton href="#target" [nativeButton]="options()?.value" data-testid="link">Link</a>
		<span brnButton [nativeButton]="options()?.value" data-testid="span">Span</span>
	`,
})
class UnsetHost {
	public readonly options = signal<{ readonly value: boolean | '' | null | undefined } | null>(null);
}

describe('a button whose nativeButton input has no value', () => {
	it.each([
		{ options: null, name: 'no options object', roles: [null, null, 'button'] },
		{ options: { value: null }, name: 'null', roles: [null, null, 'button'] },
		{ options: { value: undefined }, name: 'undefined', roles: [null, null, 'button'] },
		{ options: { value: false }, name: 'false', roles: ['button', 'button', 'button'] },
		{ options: { value: '' }, name: 'the bare attribute', roles: [null, null, 'button'] },
	] as const)('gives button, link and span the roles $roles for $name', ({ options, roles }) => {
		const fixture = TestBed.createComponent(UnsetHost);
		fixture.componentInstance.options.set(options);
		fixture.detectChanges();
		const role = (id: string) => document.querySelector(`[data-testid="${id}"]`)?.getAttribute('role');
		expect([role('button'), role('link'), role('span')]).toEqual(roles);
		fixture.destroy();
	});
});
