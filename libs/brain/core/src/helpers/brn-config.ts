import { InjectionToken, type Provider, inject } from '@angular/core';

export interface BrnConfigLayer<Config extends object> {
	readonly set: Partial<Config>;
	readonly defaults: Partial<Config>;
}

export interface BrnConfig<Config extends object> {
	provide(config: Partial<Config>): Provider;
	inject(): Config;
	injectLayer(): BrnConfigLayer<Config>;
}

export interface BrnLayeredConfig<Config extends object> extends BrnConfig<Config> {
	provideLayer(layer: () => BrnConfigLayer<Config>): Provider;
	injectOwnSet(): Partial<Config>;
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

export function brnLayeredConfig<Config extends object>(name: string, defaults: Config): BrnLayeredConfig<Config> {
	const token = new InjectionToken<Partial<Config>>(name, { providedIn: 'root', factory: () => ({}) });
	const layers = new InjectionToken<readonly BrnConfigLayer<Config>[]>(`${name}Layer`);
	const own = () => inject(layers, { self: true, optional: true }) ?? [];
	const injectOwnSet = () => own().reduce<Partial<Config>>((below, layer) => ({ ...below, ...setKeys(layer.set) }), {});
	return {
		provide: (config) => ({
			provide: token,
			useFactory: () => ({ ...inject(token, { skipSelf: true, optional: true }), ...setKeys(config) }),
		}),
		provideLayer: (layer) => ({ provide: layers, multi: true, useFactory: layer }),
		inject: () => {
			const base = own().reduce((below, layer) => over(below, layer.defaults), defaults);
			return over(over(base, inject(token)), injectOwnSet());
		},
		injectLayer: () => ({ set: inject(token), defaults }),
		injectOwnSet,
	};
}

export function brnConfig<Config extends object>(name: string, defaults: Config): BrnConfig<Config> {
	const { provide, inject, injectLayer } = brnLayeredConfig(name, defaults);
	return { provide, inject, injectLayer };
}
