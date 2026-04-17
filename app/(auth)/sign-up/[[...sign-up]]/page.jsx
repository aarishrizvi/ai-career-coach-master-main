import AuthForm from "@/components/auth/auth-form";

export default function Page() {
  return (
    <div className="flex justify-center">
      <AuthForm mode="sign-up" />
    </div>
  );
}
