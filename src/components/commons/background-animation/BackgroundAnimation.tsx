import React from "react";
import styles from "./Backgroundanimation.module.scss";

const BackgroundAnimation = () => {
  return (
    <>
      <div className={`${styles.circle} ${styles.topLeft}`} />
      <div className={`${styles.circle} ${styles.topRight}`} />
    </>
  );
};

export default BackgroundAnimation;
