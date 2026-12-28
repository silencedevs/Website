import type { ImageMetadata } from 'astro';
import type { IconName } from '../components/Icon.astro';
import list from '../../data/executors.json';

const logos = import.meta.glob<ImageMetadata>('../assets/executors/*.png', { eager: true, import: 'default' });

export const systems = list.map(({ system, icon, executors }) => ({
  name: system,
  icon: icon as IconName,
  executors: executors.map((executor) => ({ ...executor, logo: logos[`../assets/executors/${executor.logo}.png`] })),
}));

export type Executor = (typeof systems)[number]['executors'][number];
