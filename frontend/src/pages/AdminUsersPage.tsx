import React, { useEffect, useState } from "react";
import { getAdminUsersApi, type AdminUserRow } from "../services/api";

/** 将 ISO 时间格式化为本地可读字符串 */
function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleString("zh-CN");
  } catch {
    return iso;
  }
}

/**
 * Simple admin users list page.
 */
export function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setErrorText(null);
      try {
        const data = await getAdminUsersApi();
        if (cancelled) return;
        setUsers(data.users);
      } catch (err) {
        if (cancelled) return;
        setErrorText(err instanceof Error ? err.message : "Failed to load users");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <div className="adminPanel">加载中...</div>;
  if (errorText) return <div className="errorBanner">{errorText}</div>;

  return (
    <div className="adminPanel">
      <h3>用户管理</h3>
      <table className="usersTable">
        <thead>
          <tr>
            <th>用户名</th>
            <th>邮箱</th>
            <th>角色</th>
            <th>注册时间</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.username}</td>
              <td>{u.email}</td>
              <td>{u.role}</td>
              <td>{formatTime(u.createdAt)}</td>
              <td>{formatTime(u.updatedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

