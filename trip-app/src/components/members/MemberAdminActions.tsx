"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteMember, resetMemberPassword, setAdminRole, setLeader, type Credentials } from "@/app/actions/members";
import ConfirmSheet from "@/components/ConfirmSheet";
import { Alert, Card } from "@/components/ui";
import CredentialsSheet from "./CredentialsSheet";
import PasswordConfirmSheet from "./PasswordConfirmSheet";

type Props = {
  userId: string;
  name: string;
  /** reset password / delete (false for other admins unless viewer is the owner) */
  canManage: boolean;
  /** target is a member: any admin may grant admin */
  canPromote: boolean;
  /** target is an admin: only the owner may revoke */
  canDemote: boolean;
  /** has the "Dẫn đoàn" badge (any admin may give or take it back) */
  isLeader: boolean;
};

type Pending = "reset" | "delete" | "promote" | "demote" | "leader" | null;

export default function MemberAdminActions({ userId, name, canManage, canPromote, canDemote, isLeader }: Props) {
  const router = useRouter();
  const [confirm, setConfirm] = useState<Pending>(null);
  const [credentials, setCredentials] = useState<Credentials | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, start] = useTransition();


  const reset = () =>
    start(async () => {
      const res = await resetMemberPassword(userId);
      setConfirm(null);
      if ("error" in res) return setError(res.error);
      setError(null);
      setCredentials(res.credentials);
      router.refresh();
    });

  const remove = (password: string) =>
    start(async () => {
      const res = await deleteMember(userId, password);
      if ("error" in res) return setRoleError(res.error);
      router.replace("/members");
      router.refresh();
    });

  const changeRole = (makeAdmin: boolean, password: string) =>
    start(async () => {
      const res = await setAdminRole(userId, makeAdmin, password);
      if ("error" in res) return setRoleError(res.error);
      setRoleError(null);
      setConfirm(null);
      setError(null);
      setNotice(makeAdmin ? `${name} đã trở thành admin` : `Đã gỡ quyền admin của ${name}`);
      router.refresh();
    });

  const toggleLeader = (password: string) =>
    start(async () => {
      const res = await setLeader(userId, !isLeader, password);
      if ("error" in res) return setRoleError(res.error);
      setRoleError(null);
      setConfirm(null);
      setError(null);
      setNotice(isLeader ? `Đã gỡ danh hiệu Dẫn đoàn của ${name}` : `${name} đã được phong Dẫn đoàn 🚩`);
      router.refresh();
    });

  const closeRole = () => {
    setConfirm(null);
    setRoleError(null);
  };

  const item = "block w-full px-4 py-3.5 text-left font-medium active:bg-raised";

  return (
    <>
      <p className="px-1 pt-2 text-xs font-semibold uppercase tracking-wider text-gold">Quản trị</p>
      {notice && <Alert kind="success">{notice}</Alert>}
      {error && <Alert>{error}</Alert>}
      <Card className="divide-y divide-line p-0">
        {canPromote && (
          <button type="button" onClick={() => setConfirm("promote")} className={item}>
            Cấp quyền admin
            <span className="block text-xs font-normal text-dim">Cần nhập mật khẩu của bạn</span>
          </button>
        )}
        {canDemote && (
          <button type="button" onClick={() => setConfirm("demote")} className={`${item} text-danger`}>
            Gỡ quyền admin
            <span className="block text-xs font-normal text-dim">Cần nhập mật khẩu của bạn</span>
          </button>
        )}
        <button type="button" onClick={() => setConfirm("leader")} className={`${item} ${isLeader ? "text-danger" : ""}`}>
          {isLeader ? "Gỡ danh hiệu Dẫn đoàn" : "🚩 Phong danh hiệu Dẫn đoàn"}
          <span className="block text-xs font-normal text-dim">Danh hiệu tôn vinh, không thêm quyền. Cần nhập mật khẩu của bạn</span>
        </button>
        {canManage && (
          <>
            <button type="button" onClick={() => setConfirm("reset")} className={item}>
              Đặt lại mật khẩu
              <span className="block text-xs font-normal text-dim">Dùng khi thành viên quên mật khẩu</span>
            </button>
            <button type="button" onClick={() => setConfirm("delete")} className={`${item} text-danger`}>
              Xoá thành viên
            </button>
          </>
        )}
      </Card>

      <PasswordConfirmSheet
        open={confirm === "promote"}
        title="Cấp quyền admin?"
        message={
          <>
            <b className="text-ink">{name}</b> sẽ có toàn quyền quản trị: thêm/xoá thành viên, duyệt đăng ký và chi phí.
          </>
        }
        confirmLabel="Cấp quyền admin"
        pending={pending}
        error={roleError}
        onConfirm={(pw) => changeRole(true, pw)}
        onCancel={closeRole}
      />
      <PasswordConfirmSheet
        open={confirm === "demote"}
        title="Gỡ quyền admin?"
        message={
          <>
            <b className="text-ink">{name}</b> sẽ trở lại là thành viên thường.
          </>
        }
        confirmLabel="Gỡ quyền admin"
        danger
        pending={pending}
        error={roleError}
        onConfirm={(pw) => changeRole(false, pw)}
        onCancel={closeRole}
      />
      <PasswordConfirmSheet
        open={confirm === "leader"}
        title={isLeader ? "Gỡ danh hiệu Dẫn đoàn?" : "Phong danh hiệu Dẫn đoàn?"}
        message={
          isLeader ? (
            <>
              <b className="text-ink">{name}</b> sẽ không còn huy hiệu Dẫn đoàn.
            </>
          ) : (
            <>
              <b className="text-ink">{name}</b> sẽ có huy hiệu <b className="text-ember">🚩 Dẫn đoàn</b> cạnh tên, để tôn vinh. Không có thêm
              quyền gì.
            </>
          )
        }
        confirmLabel={isLeader ? "Gỡ danh hiệu" : "Phong Dẫn đoàn"}
        danger={isLeader}
        pending={pending}
        error={roleError}
        onConfirm={toggleLeader}
        onCancel={closeRole}
      />
      <ConfirmSheet
        open={confirm === "reset"}
        title="Đặt lại mật khẩu?"
        message={
          <>
            <b className="text-ink">{name}</b> sẽ bị đăng xuất khỏi mọi thiết bị và phải đặt mật khẩu mới ở lần đăng
            nhập tới.
          </>
        }
        confirmLabel="Tạo mật khẩu mới"
        pending={pending}
        onConfirm={reset}
        onCancel={() => setConfirm(null)}
      />
      <PasswordConfirmSheet
        open={confirm === "delete"}
        title="Xoá thành viên?"
        message={
          <>
            <b className="text-ink">{name}</b> sẽ không đăng nhập được nữa và ảnh đại diện bị xoá. Lịch sử chi phí ở
            các tour cũ vẫn được giữ.
          </>
        }
        confirmLabel="Xoá thành viên"
        danger
        pending={pending}
        error={roleError}
        onConfirm={remove}
        onCancel={closeRole}
      />
      <CredentialsSheet title="Mật khẩu mới" credentials={credentials} onClose={() => setCredentials(null)} />
    </>
  );
}
