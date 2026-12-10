import { type InjectOptions, Injector, type ProviderToken } from '@angular/core';
import { ControlContainer } from '@angular/forms';

export function brnDialogTemplateInjector(parent: Injector): Injector {
	const get: Injector['get'] = (token: ProviderToken<unknown>, notFoundValue?: unknown, options?: InjectOptions) => {
		if (token !== ControlContainer) return parent.get(token, notFoundValue, options);
		if (notFoundValue === undefined && options?.optional === true) return null;
		return Injector.NULL.get(token, notFoundValue, options);
	};
	return { get };
}
