import type { DataProvider } from '@refinedev/core';
import { env } from '@/config/env';
import { demoDataProvider } from './demo';
import { dummyJsonDataProvider } from './dummyjson';
import { restDataProvider } from './rest';

const PROVIDERS: Record<typeof env.dataProvider, DataProvider> = {
  demo: demoDataProvider,
  dummyjson: dummyJsonDataProvider,
  rest: restDataProvider,
};

export const dataProvider = PROVIDERS[env.dataProvider];
