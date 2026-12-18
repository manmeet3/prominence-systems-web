import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const research = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/research' }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string(),
    description: z.string(),
    publishedAt: z.string(),
    updatedAt: z.string().optional(),
    category: z.enum([
      'Architectural Blueprint',
      'Sample Deliverable',
      'Benchmark',
      'Teardown',
    ]),
    readingTime: z.string(),
    artifactLabel: z.string(),
    order: z.number().default(10),
    featured: z.boolean().default(false),
  }),
});

export const collections = { research };
