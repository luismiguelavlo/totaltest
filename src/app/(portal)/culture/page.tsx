"use client";

import React from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import Tavbar from "../_components/tavbar/Tavbar";
import type { EventItem } from "./components/ui/EventsPage";

// ✅ OPTIMIZADO: Lazy load de componentes pesados de Culture
// EventsPage y FilterModal solo se cargan cuando el usuario navega a /culture
const EventsPageDynamic = dynamic(
  () => import("./components/ui/EventsPage"),
  {
    ssr: true, // Puede renderizarse en servidor
    loading: () => null,
  }
);

// Type assertion para preservar las propiedades del componente compuesto
const EventsPage = EventsPageDynamic as React.ComponentType<{
  items: EventItem[];
  onFilterClick?: () => void;
  children?: React.ReactNode;
}> & {
  Header: React.ComponentType<{ children: React.ReactNode }>;
  Title: React.ComponentType<{ text: string; showBackButton?: boolean; onBack?: () => void }>;
  Search: React.ComponentType<{ value: string; onChange: (v: string) => void; placeholder?: string }>;
  Filter: React.ComponentType<{ onClick?: () => void }>;
  Controls: React.ComponentType<{ children: React.ReactNode }>;
  Grid: React.ComponentType<{ children: React.ReactNode }>;
  Card: React.ComponentType<{ item: EventItem; onClick?: () => void; children?: React.ReactNode }>;
  CardImage: React.ComponentType<{ src: string }>;
  CardTitle: React.ComponentType<{ text: string }>;
  CardLocation: React.ComponentType<{ text: string }>;
  CardDate: React.ComponentType<{ text: string }>;
};

const FilterModal = dynamic(
  () => import("./components/filters/FilterModal"),
  {
    ssr: false, // Modal no necesita SSR
  }
);

const mockItems: EventItem[] = [
  {
    id: "1",
    title: "El Personaje y su Historia: Memorias Vivas",
    location: "Bucaramanga",
    dateLabel: "04 MAR 2026 6:30 PM",
    imageSrc: "/imgs/3166b709764a3c3daa17094d99755e5c82559007.png",
  },
  {
    id: "2",
    title: "El Personaje y su Historia: Memorias Vivas",
    location: "Bucaramanga",
    dateLabel: "04 MAR 2025 6:30 PM",
    imageSrc: "/imgs/3166b709764a3c3daa17094d99755e5c82559007.png",
  },
  {
    id: "3",
    title: "El Personaje y su Historia: Memorias Vivas",
    location: "Bucaramanga",
    dateLabel: "04 MAR 2025 6:30 PM",
    imageSrc: "/imgs/3166b709764a3c3daa17094d99755e5c82559007.png",
  },
];

const CulturePage = React.memo(function CulturePage() {
  const router = useRouter();
  const [filter, setFilter] = React.useState("");
  const [isFilterModalOpen, setIsFilterModalOpen] = React.useState(false);

  const items = React.useMemo(() => {
    const term = filter.trim().toLowerCase();
    if (!term) return mockItems;
    return mockItems.filter((e) => e.title.toLowerCase().includes(term));
  }, [filter]);

  const handleApplyFilters = (_filters: { location: string; date: Date | null }) => {
    // El filtrado se realiza actualmente solo por búsqueda de texto
  };

  const handleClearFilters = () => {
    setFilter("");
  };

  const handleOpenFilterModal = () => {
    setIsFilterModalOpen(true);
  };

  const handleCloseFilterModal = () => {
    setIsFilterModalOpen(false);
  };

  const handleEventClick = (eventId: string) => {
    router.push(`/culture/${eventId}`);
  };

  const handleBack = () => {
    router.back();
  };

  return (
    <div >
      <EventsPage items={items} onFilterClick={handleOpenFilterModal}>
        <EventsPage.Header>
          <EventsPage.Title text="Eventos & cultura" showBackButton onBack={handleBack} />
        </EventsPage.Header>
        <div className="main-container">
          <EventsPage.Controls>
            <EventsPage.Search value={filter} onChange={setFilter} />
            <EventsPage.Filter 
              onClick={handleOpenFilterModal}
            />
          </EventsPage.Controls>
          <EventsPage.Grid>
            {items.map((it) => (
              <EventsPage.Card 
                key={it.id} 
                item={it}
                onClick={() => handleEventClick(it.id)}
              >
                <EventsPage.CardImage src={it.imageSrc} />
                <EventsPage.CardTitle text={it.title} />
                <EventsPage.CardLocation text={it.location} />
                <EventsPage.CardDate text={it.dateLabel} />
              </EventsPage.Card>
            ))}
          </EventsPage.Grid>
        </div>
      </EventsPage>
      <Tavbar/>
      
      {/* FilterModal renderizado al mismo nivel que Tavbar */}
      <FilterModal
        isOpen={isFilterModalOpen}
        onClose={handleCloseFilterModal}
        onApplyFilters={handleApplyFilters}
        onClearFilters={handleClearFilters}
      />
    </div>
  );
});

CulturePage.displayName = "CulturePage";

export default CulturePage;

