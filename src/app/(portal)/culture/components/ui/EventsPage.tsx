"use client";

import React from "react";
import styles from "./EventsPage.module.scss";
import { EventsHeader } from "../events/list/EventsHeader";
import { EventsGrid } from "../events/list/EventsGrid";
import { EventCard } from "../events/list/EventCard";
import { Header as EventsHeaderSlot } from "../events/list/Header";
import { Title as EventsTitle } from "../events/list/Title";
import { Search as EventsSearchSlot } from "../events/list/Search";
import { Filter as EventsFilter } from "../events/list/Filter";
import { Controls as EventsControls } from "../events/list/Controls";
import { HeaderTitle } from "../events/list/HeaderTitle";
import { CardImage } from "../events/list/CardImage";
import { CardTitle } from "../events/list/CardTitle";
import { CardLocation } from "../events/list/CardLocation";
import { CardDate } from "../events/list/CardDate";

// ===== TYPES =====
export interface EventItem {
  id: string;
  title: string;
  location: string;
  dateLabel: string;
  imageSrc: string;
}

interface EventsPageProps {
  items: EventItem[];
  onFilterChange?: (value: string) => void;
  onFilterClick?: () => void;
  children?: React.ReactNode;
}

// ===== COMPOUND CHILDREN =====
// Mantengo tipos, pero muevo implementación real a /events/* y /primitives/*
const EventsSearch = ({} as unknown) as React.FC<{ value: string; onChange: (v: string) => void; placeholder?: string }>;
const EventsFilterButton = ({} as unknown) as React.FC<{ 
  onClick?: () => void;
}>;
const EventsCard = EventCard;

// ===== ROOT COMPOUND =====
const EventsPage: React.FC<EventsPageProps> & {
  Header: typeof EventsHeaderSlot;
  Title: typeof EventsTitle;
  Search: typeof EventsSearchSlot;
  Filter: typeof EventsFilter;
  Controls: typeof EventsControls;
  Grid: typeof EventsGrid;
  Card: typeof EventsCard;
  HeaderTitle: typeof HeaderTitle;
  CardImage: typeof CardImage;
  CardTitle: typeof CardTitle;
  CardLocation: typeof CardLocation;
  CardDate: typeof CardDate;
} = ({ items, children, onFilterClick }) => {
  const [filter, setFilter] = React.useState("");

  const filtered = React.useMemo(() => {
    const term = filter.trim().toLowerCase();
    if (!term) return items;
    return items.filter((e) => e.title.toLowerCase().includes(term));
  }, [filter, items]);

  return (
    <div className={styles.container}>
      {children ?? (
        <>
          <EventsHeader 
            filter={filter} 
            onFilterChange={setFilter}
            onFilterClick={onFilterClick}
          />
          <EventsGrid>
            {filtered.map((it) => (
              <EventCard key={it.id} item={it} />
            ))}
          </EventsGrid>
        </>
      )}
    </div>
  );
};

EventsPage.Header = EventsHeaderSlot;
EventsPage.Title = EventsTitle;
EventsPage.Search = EventsSearchSlot as unknown as React.FC<{ value: string; onChange: (v: string) => void; placeholder?: string }>;
EventsPage.Filter = EventsFilter;
EventsPage.Grid = EventsGrid as unknown as React.FC<{ children: React.ReactNode }>;
EventsPage.Card = (({ item, onClick }: { item: EventItem; onClick?: () => void }) => <EventCard item={item} onClick={onClick} />) as unknown as React.FC<{ item: EventItem; onClick?: () => void }>;
EventsPage.HeaderTitle = HeaderTitle;
EventsPage.CardImage = CardImage;
EventsPage.CardTitle = CardTitle;
EventsPage.CardLocation = CardLocation;
EventsPage.CardDate = CardDate;
EventsPage.Controls = EventsControls;

export default EventsPage;

