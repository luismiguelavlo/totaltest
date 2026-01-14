import React from "react";
import styles from "./layout.module.scss";
import BackgroundAnimation from "@/components/commons/background-animation/BackgroundAnimation";
import { ToastProvider } from "@/contexts/ToastProvider";
import { AuthLoadingGuard } from "@/components/commons/auth-loading-guard/AuthLoadingGuard";

export default function layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <BackgroundAnimation />
      <ToastProvider>
        <AuthLoadingGuard>
          <main className={styles.container}>{children}</main>
        </AuthLoadingGuard>
      </ToastProvider>
    </>
  );
}
