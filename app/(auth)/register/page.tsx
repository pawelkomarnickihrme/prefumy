"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useActionState, useEffect, useState } from "react";
import { useTranslate } from "@/lib/i18n-context";
import { AuthForm } from "@/components/chat/auth-form";
import { SubmitButton } from "@/components/chat/submit-button";
import { toast } from "@/components/chat/toast";
import { type RegisterActionState, register } from "../actions";

export default function Page() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [isSuccessful, setIsSuccessful] = useState(false);

  const [state, formAction] = useActionState<RegisterActionState, FormData>(
    register,
    { status: "idle" }
  );

  const t = useTranslate();
  const { update: updateSession } = useSession();

  // biome-ignore lint/correctness/useExhaustiveDependencies: router and updateSession are stable refs
  useEffect(() => {
    if (state.status === "user_exists") {
      toast({ type: "error", description: t("toast.accountExists") });
    } else if (state.status === "failed") {
      toast({ type: "error", description: t("toast.accountFailed") });
    } else if (state.status === "invalid_data") {
      toast({
        type: "error",
        description: t("toast.validationFailed"),
      });
    } else if (state.status === "success") {
      toast({ type: "success", description: t("toast.accountCreated") });
      setIsSuccessful(true);
      updateSession();
      router.refresh();
    }
  }, [state.status]);

  const handleSubmit = (formData: FormData) => {
    setEmail(formData.get("email") as string);
    formAction(formData);
  };

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">
        {t("auth.createAccount")}
      </h1>
      <p className="text-sm text-muted-foreground">{t("auth.getStarted")}</p>
      <AuthForm action={handleSubmit} defaultEmail={email}>
        <SubmitButton isSuccessful={isSuccessful}>
          {t("auth.signUp")}
        </SubmitButton>
        <p className="text-center text-[13px] text-muted-foreground">
          {t("auth.haveAccount")}
          <Link
            className="text-foreground underline-offset-4 hover:underline"
            href="/login"
          >
            {t("auth.signIn")}
          </Link>
        </p>
      </AuthForm>
    </>
  );
}
