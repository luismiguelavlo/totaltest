"use client";

import React from "react";
import styles from "./EventDetailPage.module.scss";
import { EventImage } from "../events/detail/EventImage";
import { EventTitle } from "../events/detail/EventTitle";
import { EventLocation } from "../events/detail/EventLocation";
import { EventDate } from "../events/detail/EventDate";
import { EventDescription } from "../events/detail/EventDescription";
import { EventRegisterButton } from "../events/detail/EventRegisterButton";
import { EventHeader } from "../events/detail/EventHeader";
import { EventContent } from "../events/detail/EventContent";
import { EventTitleHeader } from "../events/detail/EventTitleHeader";

// ===== TYPES =====
export interface EventDetailItem {
  id: string;
  title: string;
  location: string;
  dateLabel: string;
  imageSrc: string;
  description: string;
  guest: string;
  presenter: string;
}

interface EventDetailPageProps {
  event: EventDetailItem;
  onBack?: () => void;
  onRegister?: () => void;
  children?: React.ReactNode;
}

// ===== ROOT COMPOUND =====
const EventDetailPage: React.FC<EventDetailPageProps> & {
  Header: typeof EventHeader;
  Title: typeof EventTitleHeader;
  Image: typeof EventImage;
  EventTitle: typeof EventTitle;
  Location: typeof EventLocation;
  Date: typeof EventDate;
  Description: typeof EventDescription;
  RegisterButton: typeof EventRegisterButton;
  Content: typeof EventContent;
} = ({ event, onBack, onRegister, children }) => {
  return (
    <div className={styles.container}>
      {children ?? (
        <>
          <EventHeader />
          <EventContent>
            <EventImage src={event.imageSrc} />
            <EventTitle text={event.title} />
            <EventLocation text={event.location} />
            <EventDate text={event.dateLabel} />
            <EventDescription 
              description={event.description}
              guest={event.guest}
              presenter={event.presenter}
            />
            <EventRegisterButton 
              onRegister={onRegister} 
              eventDate={event.dateLabel}
            />
          </EventContent>
        </>
      )}
    </div>
  );
};

EventDetailPage.Header = EventHeader;
EventDetailPage.Title = EventTitleHeader;
EventDetailPage.Image = EventImage;
EventDetailPage.EventTitle = EventTitle;
EventDetailPage.Location = EventLocation;
EventDetailPage.Date = EventDate;
EventDetailPage.Description = EventDescription;
EventDetailPage.RegisterButton = EventRegisterButton;
EventDetailPage.Content = EventContent;

export default EventDetailPage;
