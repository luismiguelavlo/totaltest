import React from "react";
import styles from "./SectionButton.module.scss";
import Icon from "./icon/Icon";

import ContentText from "./content-text/ContentText";
import Image from "next/image";

interface SectionButtonProps {
  children: React.ReactNode;
  variant?: "solid" | "ghost";
  className?: string;
}

const SectionButton: React.FC<SectionButtonProps> & {
  Icon: typeof Icon;
  ContentText: typeof ContentText;
} = ({ children, variant = "ghost", className }) => {
  const variantClassName = `sectionButton--${variant}`;
  const containerClassName = [
    styles.sectionButton,
    styles[variantClassName],
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={containerClassName}>
      {children}
      <div className={styles.customeButton}>
        <Image
          src="/imgs/chevron-right.png"
          alt="chevron-right"
          width={12}
          height={12}
        />
      </div>
    </div>
  );
};

SectionButton.Icon = Icon;
SectionButton.ContentText = ContentText;

export default SectionButton;
