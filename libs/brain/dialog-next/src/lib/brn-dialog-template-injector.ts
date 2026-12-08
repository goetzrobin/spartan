import { type InjectOptions, Injector, type ProviderToken } from '@angular/core';
import { ControlContainer } from '@angular/forms';

export function brnDialogTemplateInjector(parent: Injector): Injector {
	function get<T>(
		token: ProviderToken<T>,
		notFoundValue: undefined,
		options: InjectOptions & { optional: true },
	): T | null;
	function get<T>(token: ProviderToken<T>, notFoundValue?: T, options?: InjectOptions): T;
	function get<T>(token: ProviderToken<T>, notFoundValue?: T, options?: InjectOptions): T | null {
		if (token !== ControlContainer) return parent.get(token, notFoundValue, options);
		if (notFoundValue === undefined && options?.optional === true) return null;
		return Injector.NULL.get(token, notFoundValue, options);
	}
	return { get };
}
