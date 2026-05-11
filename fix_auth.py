from pathlib import Path
text = Path('frontend/src/App.jsx').read_text(encoding='utf-8')
start = text.index('if (!accessToken) {')
ret_idx = text.index('\n  return (', start)
tail_start = ret_idx + len('\n  return (')
replacement = '''if (!accessToken) {
    return (
      <>
        <Landing onCta={() => setShowAuth(true)} />
        {showAuth ? (
          <div className="auth-overlay" role="dialog" aria-modal="true">
            <div className="auth-card auth-modal">
              <button className="auth-close" onClick={() => setShowAuth(false)} aria-label="Close sign-in modal">
                x
              </button>
              <h2 style={{ marginTop: 0 }}>Sign in to CheckMyBill.AI</h2>
              <p style={{ color: "#475569", marginBottom: 16 }}>Audit your bills, spot overcharges, and export dispute letters.</p>
              <form onSubmit={handleAuth}>
                <label>
                  Email
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </label>
                <label>
                  Password
                  <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                </label>
                <div className="auth-row">
                  <button type="submit" className="btn-primary" disabled={busy}>
                    {busy ? "Please wait..." : mode === "login" ? "Login" : "Register"}
                  </button>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => setMode(mode === "login" ? "register" : "login")}
                  >
                    {mode === "login" ? "Create account" : "Have an account? Login"}
                  </button>
                </div>
              </form>
              {error ? <div className="auth-error" style={{ marginTop: 10 }}>{error}</div> : null}
            </div>
          </div>
        ) : null}
      </>
    );
  }

  return ('''
new = text[:start] + replacement + text[tail_start:]
Path('frontend/src/App.jsx').write_text(new, encoding='utf-8')
