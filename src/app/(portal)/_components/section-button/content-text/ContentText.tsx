import React from "react";
import styles from "./ContentText.module.scss";

const ContentText = ({
  title,
  details,
}: {
  title: string;
  details: string;
}) => {
  return (
    <div className={styles.label}>
      <p className={styles.labelTitle}>{title}</p>
      <p className={styles.labelDetails}>{details}</p>
    </div>
  );
};

export default ContentText;
