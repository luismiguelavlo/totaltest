import React from "react";
import styles from "./CtaHistories.module.scss";
import Image from "next/image";

interface CtaHistoriesProps {
  title: string;
  imageName: string;
}

const CtaHistories: React.FC<CtaHistoriesProps> = ({ title, imageName }) => {
  return (
    <div className={styles.ctaHistories}>
      <div className={styles.ctaHistoriesImage}>
        <Image
          src={`/imgs/${imageName}.svg`}
          alt="cta-histories"
          width={24}
          height={24}
        />
      </div>
      <div className={styles.ctaHistoriesContentTitle}>{title}</div>
    </div>
  );
};

export default CtaHistories;
