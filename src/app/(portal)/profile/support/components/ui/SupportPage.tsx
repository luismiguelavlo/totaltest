"use client";

import React from "react";
import ErrorBoundary from "@/components/commons/Boundary/ErrorBoundary";
import { logger } from "@/utils/logger";
import SupportHeader from "./SupportHeader";
import SupportContent from "./SupportContent";
import SupportSimpleList from "./SupportSimpleList";
import SupportPQRList from "./SupportPQRList";
import SupportPQRDetail from "./SupportPQRDetail";
import SupportPageTitle from "./atoms/SupportPageTitle";
import { SupportPageIcon } from "./atoms/SupportPageIcon";
import SupportPageError from "./atoms/SupportPageError";
import SupportPageButton from "./atoms/SupportPageButton";
import { SupportPageDivider } from "./atoms/SupportPageDivider";
import { SupportPageUserFields } from "./atoms/SupportPageUserFields";
import { SupportPageCaseFields } from "./atoms/SupportPageCaseFields";
import { SupportPageFinalizeButton } from "./atoms/SupportPageFinalizeButton";
import { SupportPageResponseCard } from "./atoms/SupportPageResponseCard";
import styles from "./SupportPage.module.scss";

// ===== TYPES =====
interface SupportPageProps {
  children: React.ReactNode;
  className?: string;
}

// ===== COMPONENT =====
const SupportPage: React.FC<SupportPageProps> & {
  Header: typeof SupportHeader;
  Content: typeof SupportContent;
  SimpleList: typeof SupportSimpleList;
  PQRList: typeof SupportPQRList;
  PQRDetail: typeof SupportPQRDetail;
  Error: typeof SupportPageError;
  Button: typeof SupportPageButton;
  Title: typeof SupportPageTitle;
  Icon: typeof SupportPageIcon;
  Divider: typeof SupportPageDivider;
  UserFields: typeof SupportPageUserFields;
  CaseFields: typeof SupportPageCaseFields;
  FinalizeButton: typeof SupportPageFinalizeButton;
  ResponseCard: typeof SupportPageResponseCard;
} = ({ children, className = "" }) => {
  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        logger.error("Error en SupportPage", error, {
          component: "SupportPage",
          action: "error-boundary",
          errorInfo,
        });
      }}
    >
      <div className={`${styles.container} ${className}`}>
        {children}
      </div>
    </ErrorBoundary>
  );
};

// ===== COMPOUND COMPONENT ASSIGNMENTS =====
SupportPage.Header = SupportHeader;
SupportPage.Content = SupportContent;
SupportPage.SimpleList = SupportSimpleList;
SupportPage.PQRList = SupportPQRList;
SupportPage.PQRDetail = SupportPQRDetail;
SupportPage.Error = SupportPageError;
SupportPage.Button = SupportPageButton;

// ===== ATOMIC COMPONENT ASSIGNMENTS =====
SupportPage.Title = SupportPageTitle;
SupportPage.Icon = SupportPageIcon;
SupportPage.Divider = SupportPageDivider;
SupportPage.UserFields = SupportPageUserFields;
SupportPage.CaseFields = SupportPageCaseFields;
SupportPage.FinalizeButton = SupportPageFinalizeButton;
SupportPage.ResponseCard = SupportPageResponseCard;

export default SupportPage;
