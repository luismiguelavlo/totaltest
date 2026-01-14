import React from "react";
import styles from "./Icon.module.scss";
import Image from "next/image";

const Icon = ({
  iconName,
  width,
  height,
  extension = "png",
}: {
  iconName: string;
  width?: number;
  height?: number;
  extension?: "png" | "svg";
}) => {
  return (
    <div className={styles.container}>
      <Image
        src={`/imgs/${iconName}.${extension}`}
        className={styles.icon}
        alt="icon"
        width={width ?? 16}
        height={height ?? 16}
      />
    </div>
  );
};

export default Icon;
