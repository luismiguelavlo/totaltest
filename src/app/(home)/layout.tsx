import React from "react";
import styles from "./layout.module.scss";

export default function layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className={styles.homeLayout}>
      <main className={styles.mainContent}>{children}</main>
    </div>
  );
}
