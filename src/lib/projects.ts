import type { ImageMetadata, MarkdownInstance } from 'astro';
import list from '../../data/projects.json';

const pictures = import.meta.glob<ImageMetadata>('../assets/projects/*.png', { eager: true, import: 'default' });
const documents = import.meta.glob<MarkdownInstance<object>>('../../data/projects/*.md', { eager: true });

export const projects = list.map((project) => ({
  ...project,
  picture: pictures[`../assets/projects/${project.slug}.png`],
  document: documents[`../../data/projects/${project.slug}.md`],
  page: `projects/${project.slug}/`,
}));

export type Project = (typeof projects)[number];
