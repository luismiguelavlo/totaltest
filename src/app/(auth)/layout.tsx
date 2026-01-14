import React from "react";
import styles from "./layout.module.scss";
import BackgroundAnimation from "@/components/commons/background-animation/BackgroundAnimation";
import { ValidationProvider } from "./_components/validation-context/ValidationContext";
import { ToastProvider } from "@/contexts/ToastProvider";

export default function layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <BackgroundAnimation />
      <ToastProvider>
        <ValidationProvider>
          <main className={styles.container}>{children}</main>
        </ValidationProvider>
      </ToastProvider>
    </>
  );
}
