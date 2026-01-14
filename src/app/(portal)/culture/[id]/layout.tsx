import React from "react";
import BackgroundAnimation from "@/components/commons/background-animation/BackgroundAnimation";

export default function EventDetailLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <BackgroundAnimation />
      <main>{children}</main>
    </>
  );
}

