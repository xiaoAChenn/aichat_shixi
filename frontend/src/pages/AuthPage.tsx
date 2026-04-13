import React, { useCallback, useState } from "react";
import { useAuth } from "../contexts/AuthContext";

type FieldErrors = {
  account?: string;
  username?: string;
  email?: string;
  password?: string;
};

/**
 * 登录/注册单页：渐变背景、图标输入框、密码显隐，对接真实 API。
 */
export function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const inputClass = useCallback(
    (key: keyof FieldErrors, hasValue: boolean) => {
      const err = fieldErrors[key];
      if (err) return "error";
      if (hasValue) return "success";
      return "";
    },
    [fieldErrors],
  );

  /** 校验登录用的账号（用户名或邮箱） */
  const validateAccount = useCallback((): boolean => {
    const v = account.trim();
    if (!v) {
      setFieldErrors((prev) => ({ ...prev, account: "请输入用户名或邮箱" }));
      return false;
    }
    if (v.length < 3) {
      setFieldErrors((prev) => ({ ...prev, account: "用户名至少需要 3 个字符" }));
      return false;
    }
    if (v.includes("@")) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(v)) {
        setFieldErrors((prev) => ({ ...prev, account: "请输入有效的邮箱地址" }));
        return false;
      }
    }
    setFieldErrors((prev) => ({ ...prev, account: undefined }));
    return true;
  }, [account]);

  /** 校验注册用户名 */
  const validateUsernameField = useCallback((): boolean => {
    const v = username.trim();
    if (!v) {
      setFieldErrors((prev) => ({ ...prev, username: "请输入用户名" }));
      return false;
    }
    if (v.length < 3) {
      setFieldErrors((prev) => ({ ...prev, username: "用户名至少需要 3 个字符" }));
      return false;
    }
    setFieldErrors((prev) => ({ ...prev, username: undefined }));
    return true;
  }, [username]);

  /** 校验邮箱 */
  const validateEmailField = useCallback((): boolean => {
    const v = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!v) {
      setFieldErrors((prev) => ({ ...prev, email: "请输入邮箱" }));
      return false;
    }
    if (!emailRegex.test(v)) {
      setFieldErrors((prev) => ({ ...prev, email: "请输入有效的邮箱地址" }));
      return false;
    }
    setFieldErrors((prev) => ({ ...prev, email: undefined }));
    return true;
  }, [email]);

  /** 校验密码 */
  const validatePassword = useCallback((): boolean => {
    const v = password;
    if (!v) {
      setFieldErrors((prev) => ({ ...prev, password: "请输入密码" }));
      return false;
    }
    if (v.length < 6) {
      setFieldErrors((prev) => ({ ...prev, password: "密码至少需要 6 个字符" }));
      return false;
    }
    setFieldErrors((prev) => ({ ...prev, password: undefined }));
    return true;
  }, [password]);

  /** 提交登录或注册 */
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    let ok = validatePassword();
    if (mode === "login") {
      ok = validateAccount() && ok;
    } else {
      ok = validateUsernameField() && validateEmailField() && ok;
    }
    if (!ok) return;

    setLoading(true);
    try {
      if (mode === "login") {
        await login(account.trim(), password);
      } else {
        await register(username.trim(), email.trim(), password);
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "操作失败");
    } finally {
      setLoading(false);
    }
  }

  function onForgotPassword(e: React.MouseEvent) {
    e.preventDefault();
    const em = window.prompt("请输入您的注册邮箱地址：");
    if (em) {
      window.alert(`密码重置链接已发送到 ${ em }，请查收邮件并按提示操作。（演示文案，实际功能需后端支持）`);
    }
  }

  function toggleMode() {
    setMode(mode === "login" ? "register" : "login");
    setFormError(null);
    setFieldErrors({});
  }

  return (
    <div className="authPage">
      <div className="login-container">
        <div className="login-header">
          <h1>{mode === "login" ? "登录xiaoAChenAI" : "创建账号"}</h1>
          <p>
            {mode === "login"
              ? "请输入您的账号信息以继续"
              : "填写信息完成注册并自动登录"}
          </p>
        </div>

        {formError ? <div className="form-alert">{formError}</div> : null}

        <form id="loginForm" onSubmit={onSubmit}>
          {mode === "register" ? (
            <>
              <div className="form-group">
                <label htmlFor="reg-username">用户名</label>
                <div className="input-with-icon">
                  <i className="fas fa-user" aria-hidden />
                  <input
                    id="reg-username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    placeholder="请输入用户名"
                    className={inputClass("username", username.trim().length > 0)}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    onBlur={validateUsernameField}
                  />
                </div>
                <div className="field-error">{fieldErrors.username ?? ""}</div>
              </div>
              <div className="form-group">
                <label htmlFor="reg-email">邮箱</label>
                <div className="input-with-icon">
                  <i className="fas fa-envelope" aria-hidden />
                  <input
                    id="reg-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="请输入邮箱"
                    className={inputClass("email", email.trim().length > 0)}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onBlur={validateEmailField}
                  />
                </div>
                <div className="field-error">{fieldErrors.email ?? ""}</div>
              </div>
            </>
          ) : (
            <div className="form-group">
              <label htmlFor="username">用户名 / 邮箱</label>
              <div className="input-with-icon">
                <i className="fas fa-user" aria-hidden />
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  placeholder="请输入用户名或邮箱"
                  className={inputClass("account", account.trim().length > 0)}
                  value={account}
                  onChange={(e) => setAccount(e.target.value)}
                  onBlur={validateAccount}
                />
              </div>
              <div className="field-error">{fieldErrors.account ?? ""}</div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="password">密码</label>
            <div className={`input-with-icon input-password ${showPassword ? "is-open" : ""}`}>
              <i className="fas fa-lock" aria-hidden />
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                placeholder="请输入密码"
                className={inputClass("password", password.length > 0)}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={validatePassword}
              />
              <button
                type="button"
                className="password-toggle"
                aria-label={showPassword ? "隐藏密码" : "显示密码"}
                onClick={() => setShowPassword((s) => !s)}
              >
                <i className={`fas ${showPassword ? "fa-eye-slash" : "fa-eye"}`} aria-hidden />
              </button>
            </div>
            <div className="field-error">{fieldErrors.password ?? ""}</div>
          </div>

          {mode === "login" ? (
            <div className="form-group">
              <div className="forgot-password">
                <button type="button" onClick={onForgotPassword}>
                  忘记密码?
                </button>
              </div>
            </div>
          ) : null}

          <button type="submit" className="login-button" id="loginBtn" disabled={loading}>
            {loading ? (
              <>
                <i className="fas fa-spinner fa-spin" aria-hidden /> 处理中...
              </>
            ) : mode === "login" ? (
              "登录"
            ) : (
              "注册并登录"
            )}
          </button>
        </form>

        <div className="signup-link">
          {mode === "login" ? (
            <>
              还没有账号?
              <button type="button" onClick={toggleMode}>
                立即注册
              </button>
            </>
          ) : (
            <>
              已有账号?
              <button type="button" onClick={toggleMode}>
                去登录
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
