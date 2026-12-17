import { dash } from '@better-auth/infra';
import {
  DB_COLLECTIONS,
  generateAccessibleColor,
  getDatabaseConnection,
} from '@org/dal';
import { betterAuth, type BetterAuthOptions } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { bearer, oneTap } from 'better-auth/plugins';

type MongoDb = NonNullable<ReturnType<typeof getDatabaseConnection>['db']>;

const resolvedSecret =
  process.env['BETTER_AUTH_SECRET'] || process.env['BETTER_AUTH_API_KEY'];

if (!resolvedSecret && process.env['NODE_ENV'] === 'production') {
  throw new Error(
    '[BetterAuth] BETTER_AUTH_SECRET (or BETTER_AUTH_API_KEY) is required in production.',
  );
}

const secret: string =
  resolvedSecret || 'dev-only-better-auth-secret-do-not-use-in-prod';

const corsOrigins = process.env['CORS_ORIGIN']
  ? process.env['CORS_ORIGIN']
      .split(',')
      .map((o) => o.trim())
      .filter((o) => o.length > 0 && o !== '*')
  : [];

const frontendUrl = process.env['FRONTEND_URL']?.trim();

const trustedOrigins = Array.from(
  new Set([
    'http://localhost:1234',
    'http://localhost:1235',
    'http://localhost:1236',
    ...(frontendUrl ? [frontendUrl] : []),
    ...corsOrigins,
  ]),
);

async function getConnectedDb(): Promise<MongoDb> {
  const conn = getDatabaseConnection();
  if (conn.readyState === 1 && conn.db) {
    return conn.db;
  }

  await new Promise<void>((resolve, reject) => {
    const current = getDatabaseConnection();
    if (current.readyState === 1 && current.db) {
      return resolve();
    }
    let settled = false;
    const cleanup = () => {
      current.off('connected', onConnected);
      current.off('error', onError);
    };

    const timeout = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(
        new Error(
          '[BetterAuth] MongoDB connection timed out waiting for connectDatabase() in main.ts.',
        ),
      );
    }, 30000);

    const onConnected = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      cleanup();
      resolve();
    };

    const onError = (err: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      cleanup();
      reject(err);
    };

    current.once('connected', onConnected);
    current.once('error', onError);
  });

  const readyConn = getDatabaseConnection();
  if (!readyConn.db) {
    throw new Error('[BetterAuth] MongoDB is not connected.');
  }

  return readyConn.db;
}

function createLazyCollection(name: string) {
  return new Proxy({} as unknown as Record<string, unknown>, {
    get(_target, prop: string) {
      const conn = getDatabaseConnection();
      if (conn.readyState === 1 && conn.db) {
        const col = conn.db.collection(name) as unknown as Record<string, unknown>;
        const val = col[prop];
        return typeof val === 'function' ? val.bind(col) : val;
      }

      return (...args: unknown[]) => {
        const current = getDatabaseConnection();
        if (current.readyState === 1 && current.db) {
          const col = current.db.collection(name) as unknown as Record<string, (...args: unknown[]) => unknown>;
          return col[prop].apply(col, args);
        }

        const promise = (async () => {
          const db = await getConnectedDb();
          const col = db.collection(name) as unknown as Record<string, (...args: unknown[]) => unknown>;
          return col[prop].apply(col, args);
        })();

        return new Proxy(promise, {
          get(targetPromise: Promise<unknown>, cursorProp: string) {
            if (cursorProp === 'then') return targetPromise.then.bind(targetPromise);
            if (cursorProp === 'catch') return targetPromise.catch.bind(targetPromise);
            if (cursorProp === 'finally') return targetPromise.finally.bind(targetPromise);
            return async (...cursorArgs: unknown[]) => {
              const cursor = await targetPromise;
              const cursorMethod = (cursor as Record<string, (...args: unknown[]) => unknown>)[cursorProp];
              if (typeof cursorMethod === 'function') {
                return cursorMethod.apply(cursor, cursorArgs);
              }
              return (cursor as Record<string, unknown>)[cursorProp];
            };
          },
        });
      };
    },
  });
}

/**
 * Strongly-typed Lazy DB Proxy for mongodbAdapter using Mongoose's MongoDb type.
 *
 * Resolves mongoose.connection.db dynamically at runtime when Better Auth endpoints
 * are invoked, avoiding import-time connection race conditions without any 'any' types.
 */
const lazyDb: MongoDb = new Proxy({} as unknown as MongoDb, {
  get<K extends keyof MongoDb>(_target: MongoDb, prop: K): MongoDb[K] {
    const conn = getDatabaseConnection();
    if (prop === 'collection') {
      return ((modelName: string) => {
        const current = getDatabaseConnection();
        if (current.readyState === 1 && current.db) {
          return current.db.collection(modelName);
        }
        return createLazyCollection(modelName);
      }) as MongoDb[K];
    }

    if (conn.readyState === 1 && conn.db) {
      const val = conn.db[prop];
      return typeof val === 'function' ? (val.bind(conn.db) as MongoDb[K]) : val;
    }

    return ((...args: unknown[]) => {
      return (async () => {
        const db = await getConnectedDb();
        const val = db[prop];
        return typeof val === 'function' ? (val as (...args: unknown[]) => unknown).apply(db, args) : val;
      })();
    }) as MongoDb[K];
  },
});

export const options: BetterAuthOptions = {
  database: mongodbAdapter(lazyDb as unknown as Parameters<typeof mongodbAdapter>[0]),
  secret,
  baseURL: process.env['BETTER_AUTH_URL'] || 'http://localhost:5000',
  trustedOrigins,
  user: {
    modelName: DB_COLLECTIONS.USERS, // Unifies Better Auth to target 'users' collection!
    fields: {
      image: 'avatar',
    },
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        defaultValue: 'user',
        input: false,
      },
      color: {
        type: 'string',
        required: false,
        input: false,
      },
      provider: {
        type: 'string',
        required: false,
        input: false,
      },
      status: {
        type: 'string',
        required: false,
      },
      isOnline: {
        type: 'boolean',
        required: false,
        input: false,
      },
      phone: {
        type: 'string',
        required: false,
      },
      phoneVerified: {
        type: 'boolean',
        required: false,
        input: false,
      },
      gender: {
        type: 'string',
        required: false,
      },
      birthday: {
        type: 'date',
        required: false,
      },
    },
  },
  session: {
    modelName: 'sessions',
    expiresIn: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60, // 1 day
  },
  account: {
    modelName: 'accounts',
    accountLinking: {
      enabled: true,
      trustedProviders: ['google'],
    },
  },
  verification: {
    modelName: 'verifications',
  },
  emailAndPassword: {
    enabled: true,
  },
  socialProviders: {
    google: {
      clientId: process.env['GOOGLE_CLIENT_ID'] || '',
      clientSecret: process.env['GOOGLE_CLIENT_SECRET'] || '',
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          return {
            data: {
              ...user,
              role: 'user',
              color: user.color || generateAccessibleColor(),
              status: user.status || 'Hey there! Welcome to my blog profile.',
              isOnline: true,
              emailVerified: user.emailVerified ?? false,
              phoneVerified: false,
            },
          };
        },
        after: async (user) => {
          console.log(
            '[BetterAuthHook] User created in unified users collection:',
            user.email,
          );
        },
      },
      update: {
        after: async (user) => {
          console.log(
            '[BetterAuthHook] User updated in unified users collection:',
            user.email,
          );
        },
      },
    },
    account: {
      create: {
        after: async (account) => {
          console.log(
            '[BetterAuthHook] Account created for user:',
            account.userId,
            account.providerId,
          );
        },
      },
    },
  },
  plugins: [dash(), bearer(), oneTap()],
};

export const auth = betterAuth(options);
