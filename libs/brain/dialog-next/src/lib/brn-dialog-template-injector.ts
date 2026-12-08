import { type InjectOptions, Injector, type ProviderToken } from '@angular/core';
import { ControlContainer } from '@angular/forms';

export function brnDialogTemplateInjector(parent: Injector): Injector {
	return {
		get<T>(token: ProviderToken<T>, notFoundValue?: T, options?: InjectOptions): T {
			return (token === ControlContainer ? Injector.NULL : parent).get(token, notFoundValue, options);
		},
	};
}
