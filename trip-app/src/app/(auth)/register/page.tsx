import Link from "next/link";
import { RegisterForm } from "@/components/forms/AccountForms";

export const metadata = { title: "Đăng ký" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="mb-1 text-center text-2xl font-bold">Đăng ký thành viên</h1>
      <p className="mb-6 text-center text-sm text-dim">Tài khoản cần admin duyệt trước khi dùng được</p>
      <RegisterForm />
      <p className="mt-6 text-center text-sm text-dim">
        Đã có tài khoản?{" "}
        <Link href="/login" className="font-semibold text-ember">
          Đăng nhập
        </Link>
      </p>
    </>
  );
}
