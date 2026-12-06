// All authenticated checks use an isolated fake client. No production data is read or written.
function mockClient() {
  const id = '11111111-1111-4111-8111-111111111111';
  const user = { id, email: 'landing-qa@example.invalid', created_at: '2026-01-01T00:00:00Z' };
  const session = { user, access_token: 'test-only', refresh_token: 'test-only' };
  const profile = { ...user, display_name: 'QA', is_admin: false, role: 'user' };
  window.__qaTables = [];
  window.__codesightSupabase = {
    auth: {
      getSession: async () => ({ data: { session }, error: null }),
      getUser: async () => ({ data: { user }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: async () => ({ error: null }),
    },
    from(table) {
      window.__qaTables.push(table);
      let single = false;
      const query = new Proxy({}, { get(_target, key) {
        if (key === 'then') return (resolve) => {
          const mode = localStorage.getItem('landing-qa-history');
          if (table === 'execution_history' && mode === 'error') return resolve({ data:null,error:{message:'Isolated QA network error'} });
          const rows = [{ id:'22222222-2222-4222-8222-222222222222', user_id:id, workspace_id:null, snippet_id:null, snippet_title:'Saved factorial', snippet_language:'javascript', snippet_code:'function factorial(n) { return n <= 1 ? 1 : n * factorial(n - 1); }\nconsole.log(factorial(4));', output:'24', execution_time:1, created_at:'2026-12-05T00:00:00Z', runtime_status:'completed', snippet:null }];
          return resolve({ data: table === 'profiles' ? profile : table === 'execution_history' && mode === 'populated' ? rows : single ? null : [], error: null, count: 0 });
        };
        return () => { if (key === 'single' || key === 'maybeSingle') single = true; return query; };
      } });
      return query;
    },
  };
}

module.exports = { mockClient };
