import { z } from 'zod';
import { insertProfileSchema, profiles, matches } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  profiles: {
    me: {
      method: 'GET' as const,
      path: '/api/profiles/me',
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/profiles',
      input: insertProfileSchema,
      responses: {
        201: z.custom<typeof profiles.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/profiles/me',
      input: insertProfileSchema.partial(),
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    feed: {
      method: 'GET' as const,
      path: '/api/feed',
      responses: {
        200: z.array(z.custom<typeof profiles.$inferSelect & { user: { firstName: string, lastName: string } }>()),
      },
    },
    verify: {
      method: 'POST' as const,
      path: '/api/profiles/verify',
      responses: {
        200: z.object({ success: z.boolean() }),
      },
    },
  },
  matches: {
    swipe: {
      method: 'POST' as const,
      path: '/api/matches/swipe',
      input: z.object({
        targetId: z.string(),
        action: z.enum(['like', 'pass']),
      }),
      responses: {
        200: z.object({ matched: z.boolean() }),
      },
    },
    list: {
      method: 'GET' as const,
      path: '/api/matches',
      responses: {
        200: z.array(z.custom<typeof profiles.$inferSelect & { user: { firstName: string, lastName: string } }>()),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
