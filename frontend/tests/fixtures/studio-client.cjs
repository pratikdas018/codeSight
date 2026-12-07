// In-memory, owner-scoped test data. This never contacts Supabase.
function studioClient() {
  const id = "11111111-1111-4111-8111-111111111111";
  const now = "2026-12-06T00:00:00Z";
  const user = { id, email: "studio-qa@example.invalid", created_at: now };
  const workspace = {
    id: "33333333-3333-4333-8333-333333333333",
    user_id: id,
    name: "My workspace",
    is_default: true,
    created_at: now,
    updated_at: now,
  };
  window.__studioData = {
    profiles: [
      { ...user, display_name: "Studio QA", is_admin: false, role: "user" },
    ],
    workspaces: [workspace],
    snippets: [],
    execution_history: [],
    user_settings: [
      {
        user_id: id,
        editor_font_size: 16,
        theme: "dark",
        auto_save: false,
        telemetry_enabled: false,
        created_at: now,
        updated_at: now,
      },
    ],
  };
  window.__studioQueries = [];
  window.__codesightSupabase = {
    auth: {
      getSession: async () => ({
        data: {
          session: {
            user,
            access_token: "test-only",
            refresh_token: "test-only",
          },
        },
        error: null,
      }),
      getUser: async () => ({ data: { user }, error: null }),
      onAuthStateChange: () => ({
        data: { subscription: { unsubscribe() {} } },
      }),
      signOut: async () => ({ error: null }),
    },
    from(table) {
      const state = {
        table,
        method: "select",
        filters: [],
        payload: null,
        single: false,
      };
      const query = new Proxy(
        {},
        {
          get(_target, key) {
            if (key === "then")
              return (resolve) => {
                window.__studioQueries.push({ ...state });
                let rows = window.__studioData[table] || [];
                const matches = (row) =>
                  state.filters.every(([name, value]) => row[name] === value);
                if (state.method === "insert" || state.method === "upsert") {
                  const payload = Array.isArray(state.payload)
                    ? state.payload
                    : [state.payload];
                  const inserted = payload.map((item) => ({
                    id: crypto.randomUUID(),
                    created_at: now,
                    updated_at: now,
                    ...item,
                  }));
                  window.__studioData[table] = [...rows, ...inserted];
                  rows = inserted;
                } else if (state.method === "update") {
                  rows = rows
                    .filter(matches)
                    .map((row) => Object.assign(row, state.payload));
                } else if (state.method === "delete") {
                  window.__studioData[table] = rows.filter(
                    (row) => !matches(row),
                  );
                  rows = [];
                } else rows = rows.filter(matches);
                if (table === "execution_history")
                  rows = rows.map((row) => ({
                    ...row,
                    snippet:
                      window.__studioData.snippets.find(
                        (snippet) => snippet.id === row.snippet_id,
                      ) ?? null,
                  }));
                resolve({
                  data: state.single ? (rows[0] ?? null) : rows,
                  error: null,
                  count: rows.length,
                });
              };
            return (...args) => {
              if (["insert", "update", "upsert", "delete"].includes(key)) {
                state.method = key;
                state.payload = args[0];
              }
              if (key === "eq") state.filters.push(args);
              if (key === "single" || key === "maybeSingle")
                state.single = true;
              return query;
            };
          },
        },
      );
      return query;
    },
  };
}
module.exports = { studioClient };
