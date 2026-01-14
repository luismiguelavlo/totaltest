import React from "react";
import Image from "next/image";
import styles from "./Loading.module.scss";

export const Loading = () => {
  return (
    <div className={styles.container}>
      <Image
        src="/imgs/loading-animation.gif"
        alt="Cargando"
        width={100}
        height={100}
        className={styles.loadingAnimation}
        unoptimized
      />
    </div>
  );
};
