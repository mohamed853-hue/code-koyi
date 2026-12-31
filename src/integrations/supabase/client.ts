// Local compatibility client. It replaces Supabase without network requests.

export type LocalUser = {
  id: string;
  email: string;
  role: 'admin' | 'user';
  confirmed_at: string;
  [key: string]: unknown;
};

export type LocalSession = {
  access_token: string;
  user: LocalUser;
};

type Account = LocalUser & { password: string };

const DB_PREFIX = 'koyi-local-db:';
const ACCOUNT_KEY = 'koyi-local-accounts';
const SESSION_KEY = 'koyi-local-session';

const getJson = <T,>(key: string, fallback: T): T => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) as T : fallback;
  } catch {
    return fallback;
  }
};

const setJson = (key: string, value: unknown) => {
  localStorage.setItem(key, JSON.stringify(value));
};

const defaultAccounts: Account[] = [
  {
    id: 'local-user-demo',
    email: 'koyi.demo.user@gmail.com',
    password: 'Koyi2026!Demo',
    role: 'user',
    confirmed_at: new Date().toISOString(),
  },
  {
    id: 'local-admin-demo',
    email: 'koyi.demo.admin@gmail.com',
    password: 'Koyi2026!Demo',
    role: 'admin',
    confirmed_at: new Date().toISOString(),
  },
];

const getAccounts = (): Account[] => {
  const accounts = getJson<Account[]>(ACCOUNT_KEY, []);
  if (accounts.length === 0) {
    setJson(ACCOUNT_KEY, defaultAccounts);
    return defaultAccounts;
  }
  return accounts;
};

const publicUser = (account: Account): LocalUser => ({
  id: account.id,
  email: account.email,
  role: account.role,
  confirmed_at: account.confirmed_at,
});

const getSession = (): LocalSession | null =>
  getJson<LocalSession | null>(SESSION_KEY, null);

const setSession = (session: LocalSession | null) => {
  if (session) setJson(SESSION_KEY, session);
  else localStorage.removeItem(SESSION_KEY);
};

const emitAuthChange = (session: LocalSession | null) => {
  authListeners.forEach((listener) => listener(session ? 'SIGNED_IN' : 'SIGNED_OUT', session));
};

const authListeners = new Set<(event: string, session: LocalSession | null) => void>();

class LocalQuery implements PromiseLike<{ data: any; error: null; count?: number }> {
  private filters: Array<(row: any) => boolean> = [];
  private selectFields: string | null = null;
  private operation: 'select' | 'insert' | 'update' | 'delete' = 'select';
  private payload: any = null;
  private orderField: string | null = null;
  private ascending = true;
  private rowLimit: number | null = null;
  private singleMode: 'single' | 'maybeSingle' | null = null;
  private countMode = false;

  constructor(private table: string) {}

  select(fields = '*', options?: { count?: 'exact'; head?: boolean }) {
    this.selectFields = fields;
    this.countMode = options?.head === true || options?.count === 'exact';
    return this;
  }

  insert(payload: any) {
    this.operation = 'insert';
    this.payload = payload;
    return this;
  }

  update(payload: any) {
    this.operation = 'update';
    this.payload = payload;
    return this;
  }

  upsert(payload: any) {
    this.operation = 'insert';
    this.payload = payload;
    return this;
  }

  delete() {
    this.operation = 'delete';
    return this;
  }

  eq(field: string, value: unknown) {
    this.filters.push((row) => row[field] === value);
    return this;
  }

  neq(field: string, value: unknown) {
    this.filters.push((row) => row[field] !== value);
    return this;
  }

  gte(field: string, value: unknown) {
    this.filters.push((row) => String(row[field] ?? '') >= String(value));
    return this;
  }

  gt(field: string, value: unknown) {
    this.filters.push((row) => String(row[field] ?? '') > String(value));
    return this;
  }

  lte(field: string, value: unknown) {
    this.filters.push((row) => String(row[field] ?? '') <= String(value));
    return this;
  }

  lt(field: string, value: unknown) {
    this.filters.push((row) => String(row[field] ?? '') < String(value));
    return this;
  }

  in(field: string, values: unknown[]) {
    this.filters.push((row) => values.includes(row[field]));
    return this;
  }

  ilike(field: string, pattern: string) {
    const needle = pattern.replaceAll('%', '').toLowerCase();
    this.filters.push((row) => String(row[field] ?? '').toLowerCase().includes(needle));
    return this;
  }

  or() {
    return this;
  }

  order(field: string, options?: { ascending?: boolean }) {
    this.orderField = field;
    this.ascending = options?.ascending !== false;
    return this;
  }

  limit(count: number) {
    this.rowLimit = count;
    return this;
  }

  range() {
    return this;
  }

  single() {
    this.singleMode = 'single';
    return this;
  }

  maybeSingle() {
    this.singleMode = 'maybeSingle';
    return this;
  }

  private rows(): any[] {
    if (this.table === 'languages') {
      const existing = getJson<any[]>(`${DB_PREFIX}${this.table}`, []);
      if (existing.length === 0) {
        const now = new Date().toISOString();
        const defaults = [
          { id: 'hausa', code: 'ha', name: 'Haoussa', flag_emoji: '🇳🇪', learner_count: 248, is_active: true, created_at: now, updated_at: now },
          { id: 'zarma', code: 'dje', name: 'Zarma', flag_emoji: '🇳🇪', learner_count: 186, is_active: true, created_at: now, updated_at: now },
          { id: 'fulani', code: 'ff', name: 'Peul', flag_emoji: '🇳🇪', learner_count: 142, is_active: true, created_at: now, updated_at: now },
          { id: 'kanuri', code: 'kr', name: 'Kanouri', flag_emoji: '🇳🇪', learner_count: 96, is_active: true, created_at: now, updated_at: now },
          { id: 'tamasheq', code: 'tmh', name: 'Touareg / Tamasheq', flag_emoji: '🇳🇪', learner_count: 78, is_active: true, created_at: now, updated_at: now },
          { id: 'arabic', code: 'ar', name: 'Arabe', flag_emoji: '🇸🇦', learner_count: 220, is_active: true, created_at: now, updated_at: now },
          { id: 'french', code: 'fr', name: 'Français', flag_emoji: '🇫🇷', learner_count: 310, is_active: true, created_at: now, updated_at: now },
          { id: 'english', code: 'en', name: 'Anglais', flag_emoji: '🇬🇧', learner_count: 275, is_active: true, created_at: now, updated_at: now },
        ];
        this.save(defaults);
        return defaults;
      }
    }
    return getJson<any[]>(`${DB_PREFIX}${this.table}`, []);
  }

  private save(rows: any[]) {
    setJson(`${DB_PREFIX}${this.table}`, rows);
  }

  private project(row: any) {
    if (!this.selectFields || this.selectFields === '*') return row;
    const fields = this.selectFields.split(',').map((field) => field.trim()).filter(Boolean);
    return Object.fromEntries(fields.map((field) => [field, row[field]]));
  }

  private execute() {
    let rows = this.rows();

    if (this.operation === 'insert') {
      const payloadRows = Array.isArray(this.payload) ? this.payload : [this.payload];
      const now = new Date().toISOString();
      const inserted = payloadRows.map((row: any) => ({
        id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
        created_at: now,
        updated_at: now,
        ...row,
      }));
      rows = [...rows, ...inserted];
      this.save(rows);
      let result = inserted;
      if (this.orderField) {
        result = [...result].sort((a, b) =>
          this.ascending
            ? String(a[this.orderField!] ?? '').localeCompare(String(b[this.orderField!] ?? ''))
            : String(b[this.orderField!] ?? '').localeCompare(String(a[this.orderField!] ?? '')),
        );
      }
      if (this.rowLimit !== null) result = result.slice(0, this.rowLimit);
      const projected = result.map((row) => this.project(row));
      if (this.singleMode === 'single') return { data: projected[0] ?? null, error: null };
      if (this.singleMode === 'maybeSingle') return { data: projected[0] ?? null, error: null };
      return { data: projected, error: null };
    }

    if (this.operation === 'update') {
      let updatedCount = 0;
      rows = rows.map((row) => {
        if (!this.filters.every((filter) => filter(row))) return row;
        updatedCount++;
        return { ...row, ...this.payload, updated_at: new Date().toISOString() };
      });
      this.save(rows);
      const updated = rows.filter((row) => this.filters.every((filter) => filter(row)));
      if (this.singleMode) return { data: updated[0] ? this.project(updated[0]) : null, error: null };
      return { data: updated.map((row) => this.project(row)), error: null, count: updatedCount };
    }

    if (this.operation === 'delete') {
      const remaining = rows.filter((row) => !this.filters.every((filter) => filter(row)));
      const deletedCount = rows.length - remaining.length;
      this.save(remaining);
      return { data: null, error: null, count: deletedCount };
    }

    const filtered = rows.filter((row) => this.filters.every((filter) => filter(row)));
    let result = [...filtered];
    if (this.orderField) {
      result.sort((a, b) =>
        this.ascending
          ? String(a[this.orderField!] ?? '').localeCompare(String(b[this.orderField!] ?? ''))
          : String(b[this.orderField!] ?? '').localeCompare(String(a[this.orderField!] ?? '')),
      );
    }
    if (this.rowLimit !== null) result = result.slice(0, this.rowLimit);
    if (this.singleMode === 'single') {
      return { data: result[0] ? this.project(result[0]) : null, error: null };
    }
    if (this.singleMode === 'maybeSingle') {
      return { data: result[0] ? this.project(result[0]) : null, error: null };
    }
    return {
      data: this.countMode ? [] : result.map((row) => this.project(row)),
      error: null,
      count: result.length,
    };
  }

  then<TResult1 = { data: any; error: null; count?: number }, TResult2 = never>(
    onfulfilled?: ((value: { data: any; error: null; count?: number }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return Promise.resolve(this.execute()).then(onfulfilled, onrejected);
  }
}

export const supabase = {
  auth: {
    async getSession() {
      return { data: { session: getSession() }, error: null };
    },
    async getUser() {
      return { data: { user: getSession()?.user ?? null }, error: null };
    },
    async signInWithPassword({ email, password }: { email: string; password: string }) {
      const account = getAccounts().find(
        (item) => item.email.toLowerCase() === email.toLowerCase() && item.password === password,
      );
      if (!account) return { data: { session: null, user: null }, error: new Error('Email ou mot de passe incorrect') };
      const session: LocalSession = { access_token: `local-${account.id}`, user: publicUser(account) };
      setSession(session);
      emitAuthChange(session);
      return { data: { session, user: session.user }, error: null };
    },
    async signUp({ email, password }: { email: string; password: string }) {
      const accounts = getAccounts();
      if (accounts.some((item) => item.email.toLowerCase() === email.toLowerCase())) {
        return { data: { session: null, user: null }, error: new Error('Cet email est déjà utilisé') };
      }
      const account: Account = {
        id: crypto.randomUUID?.() ?? `local-${Date.now()}`,
        email,
        password,
        role: 'user',
        confirmed_at: new Date().toISOString(),
      };
      setJson(ACCOUNT_KEY, [...accounts, account]);
      const session: LocalSession = { access_token: `local-${account.id}`, user: publicUser(account) };
      setSession(session);
      emitAuthChange(session);
      return { data: { session, user: session.user }, error: null };
    },
    async signOut() {
      setSession(null);
      emitAuthChange(null);
      return { error: null };
    },
    async updateUser({ password }: { password: string }) {
      const session = getSession();
      if (!session) return { data: { user: null }, error: new Error('Non connecté') };
      const accounts = getAccounts().map((account) =>
        account.id === session.user.id ? { ...account, password } : account,
      );
      setJson(ACCOUNT_KEY, accounts);
      return { data: { user: session.user }, error: null };
    },
    async resetPasswordForEmail() {
      return { data: {}, error: null };
    },
    onAuthStateChange(callback: (event: string, session: LocalSession | null) => void) {
      authListeners.add(callback);
      return {
        data: {
          subscription: {
            unsubscribe: () => authListeners.delete(callback),
          },
        },
      };
    },
  },
  from(table: string) {
    return new LocalQuery(table);
  },
  async rpc(name: string) {
    if (name === 'has_role') return { data: false, error: null };
    return { data: null, error: null };
  },
  functions: {
    async invoke() {
      return { data: null, error: null };
    },
  },
  storage: {
    from() {
      return {
        async upload(path: string) {
          return { data: { path }, error: null };
        },
        async remove(paths: string[]) {
          return { data: paths, error: null };
        },
        getPublicUrl(path: string) {
          return { data: { publicUrl: `local://${path}` } };
        },
      };
    },
  },
};
