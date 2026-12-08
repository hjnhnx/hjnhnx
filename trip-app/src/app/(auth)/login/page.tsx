import { LoginForm } from "@/components/forms/AccountForms";

export const metadata = { title: "Đăng nhập" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return (
    <>
      <h1 className="mb-5 text-center text-2xl font-bold [@media(max-height:740px)]:mb-3">Đăng nhập</h1>
      <LoginForm next={typeof next === "string" ? next : undefined} />
    </>
  );
}
