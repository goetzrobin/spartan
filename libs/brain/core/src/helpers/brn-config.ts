import { InjectionToken, type Provider, inject } from '@angular/core';

export interface BrnConfigLayer<Config extends object> {
	readonly set: Partial<Config>;
	readonly defaults: Partial<Config>;
}

export interface BrnConfig<Config extends object> {
	provide(config: Partial<Config>): Provider;
	provideLayer(layer: () => BrnConfigLayer<Config>): Provider;
	injectLayer(): BrnConfigLayer<Config>;
	inject(): Config;
}

function setKeys<Config extends object>(config: Partial<Config>): Partial<Config> {
	const keys: Partial<Config> = {};
	for (const key in config) {
		if (config[key] !== undefined) keys[key] = config[key];
	}
	return keys;
}

function over<Config extends object>(below: Config, keys: Partial<Config>): Config {
	return { ...below, ...setKeys(keys) };
}

export function brnConfig<Config extends object>(name: string, defaults: Config): BrnConfig<Config> {
	const token = new InjectionToken<Partial<Config>>(name, { providedIn: 'root', factory: () => ({}) });
	const layers = new InjectionToken<readonly BrnConfigLayer<Config>[]>(`${name}Layer`);
	return {
		provide: (config) => ({
			provide: token,
			useFactory: () => ({ ...inject(token, { skipSelf: true, optional: true }), ...setKeys(config) }),
		}),
		provideLayer: (layer) => ({ provide: layers, multi: true, useFactory: layer }),
		injectLayer: () => ({ set: inject(token), defaults }),
		inject: () => {
			const own = inject(layers, { self: true, optional: true }) ?? [];
			const base = own.reduce((below, layer) => over(below, layer.defaults), defaults);
			return own.reduce((below, layer) => over(below, layer.set), over(base, inject(token)));
		},
	};
}
