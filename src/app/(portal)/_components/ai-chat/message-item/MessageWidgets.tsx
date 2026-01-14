"use client";

import React from "react";
import type { ChatWidgetUnion } from "@/types/ai-chat.types";
import { TaxesWidget } from "../widgets/taxes-widget/TaxesWidget";

/**
 * Props del componente MessageWidgets
 */
interface MessageWidgetsProps {
  widgets: ChatWidgetUnion[];
}

/**
 * Componente que renderiza los widgets de un mensaje
 *
 * @param widgets - Array de widgets a renderizar
 */
export const MessageWidgets: React.FC<MessageWidgetsProps> = ({ widgets }) => {
  if (!widgets || widgets.length === 0) {
    return null;
  }

  return (
    <div>
      {widgets.map((widget) => {
        if (widget.type === "taxes-widget") {
          return <TaxesWidget key={widget.id} {...widget.props} />;
        }
        return null;
      })}
    </div>
  );
};

