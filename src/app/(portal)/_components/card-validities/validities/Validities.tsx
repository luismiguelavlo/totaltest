import React from "react";
import Validity from "../validity/Validity";
import styles from "./Validities.module.scss";

interface ValiditiesProps {
  children: React.ReactNode;
  variant?: 'grid' | 'fullWidth';
}

const Validities: React.FC<ValiditiesProps> & {
  Validity: typeof Validity;
} = ({ children, variant = 'grid' }) => {
  const containerClass = variant === 'fullWidth' 
    ? `${styles.validitiesContainer} ${styles.validitiesContainerFullWidth}`
    : styles.validitiesContainer;
  
  return <div className={containerClass}>{children}</div>;
};

Validities.Validity = Validity;

export default Validities;
