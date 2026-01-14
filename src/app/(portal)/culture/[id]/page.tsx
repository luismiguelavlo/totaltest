"use client";

import React, { useRef } from "react";
import { useRouter } from "next/navigation";
import { Toast } from "primereact/toast";
import EventDetailPage, { EventDetailItem } from "../components/ui/EventDetailPage";
import Tavbar from "../../_components/tavbar/Tavbar";

interface EventDetailProps {
  params: Promise<{
    id: string;
  }>;
}

// Mock data - en producción esto vendría de una API
const getEventById = (id: string): EventDetailItem | null => {
  const events: EventDetailItem[] = [
    {
      id: "1",
      title: "El Personaje y su Historia: Memorias Vivas",
      location: "Casa del Libro Total, Bucaramanga, Calle 35 #9-81, Centro",
      dateLabel: "04 MAR 2026 6:30 PM",
      imageSrc: "/imgs/3166b709764a3c3daa17094d99755e5c82559007.png",
      description: "Descubre la vida detrás de los grandes personajes en nuestra tertulia semanal. Cada martes de 2025, ellos compartirán anécdotas sobre su infancia, logros, fracasos y el camino hacia el éxito.",
      guest: "Invitado: Alonso Ortiz Picón - Director de teatro y Titiritero.",
      presenter: "Presenta: Pacho Centeno - ¡Entrada Libre!"
    },
    {
      id: "2",
      title: "El Personaje y su Historia: Memorias Vivas",
      location: "Casa del Libro Total, Bucaramanga, Calle 35 #9-81, Centro",
      dateLabel: "04 MAR 2025 6:30 PM",
      imageSrc: "/imgs/3166b709764a3c3daa17094d99755e5c82559007.png",
      description: "Descubre la vida detrás de los grandes personajes en nuestra tertulia semanal. Cada martes de 2025, ellos compartirán anécdotas sobre su infancia, logros, fracasos y el camino hacia el éxito.",
      guest: "Invitado: Alonso Ortiz Picón - Director de teatro y Titiritero.",
      presenter: "Presenta: Pacho Centeno - ¡Entrada Libre!"
    },
    {
      id: "3",
      title: "El Personaje y su Historia: Memorias Vivas",
      location: "Casa del Libro Total, Bucaramanga, Calle 35 #9-81, Centro",
      dateLabel: "04 MAR 2025 6:30 PM",
      imageSrc: "/imgs/3166b709764a3c3daa17094d99755e5c82559007.png",
      description: "Descubre la vida detrás de los grandes personajes en nuestra tertulia semanal. Cada martes de 2025, ellos compartirán anécdotas sobre su infancia, logros, fracasos y el camino hacia el éxito.",
      guest: "Invitado: Alonso Ortiz Picón - Director de teatro y Titiritero.",
      presenter: "Presenta: Pacho Centeno - ¡Entrada Libre!"
    }
  ];

  return events.find(event => event.id === id) ?? null;
};

const EventDetailPageComponent = ({ params }: EventDetailProps) => {
  const router = useRouter();
  const toast = useRef<Toast>(null);
  const resolvedParams = React.use(params);
  const event = getEventById(resolvedParams.id);

  const handleBack = () => {
    router.back();
  };

  const handleRegister = async () => {
    try {
      
      // Simular una llamada a API
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Si llegamos aquí, el registro fue exitoso
      toast.current?.show({
        severity: 'success',
        summary: 'Registro guardado correctamente',
        detail: 'Tu registro realizado fue guardado correctamente.',
        life: 5000
      });
      
    } catch (error) {
      // Registrar el error para debugging sin interrumpir el flujo del usuario
      console.error('Error al registrar evento:', error);
      
      toast.current?.show({
        severity: 'error',
        summary: 'Registro no exitoso',
        detail: 'No se pudo completar el registro',
        life: 5000
      });
    }
  };

  if (!event) {
    return (
      <div>
        <Toast ref={toast} position="top-center" />
        <EventDetailPage 
          event={{
            id: "error",
            title: "Evento no encontrado",
            location: "",
            dateLabel: "",
            imageSrc: "",
            description: "El evento solicitado no existe.",
            guest: "",
            presenter: ""
          }}
          onBack={handleBack}
        >
          <EventDetailPage.Header>
            <EventDetailPage.Title 
              text="Evento no encontrado" 
              showBackButton={true} 
              onBack={handleBack} 
            />
          </EventDetailPage.Header>
          <EventDetailPage.Content>
            <EventDetailPage.Description 
              description="El evento solicitado no existe."
              guest=""
              presenter=""
            />
          </EventDetailPage.Content>
        </EventDetailPage>
        <Tavbar />
      </div>
    );
  }

  return (
    <div>
      <Toast ref={toast} position="top-center" />
      <EventDetailPage 
        event={event}
        onBack={handleBack}
        onRegister={handleRegister}
      >
        <EventDetailPage.Header>
          <EventDetailPage.Title 
            text="Eventos & cultura" 
            showBackButton={true} 
            onBack={handleBack} 
          />
        </EventDetailPage.Header>
        <EventDetailPage.Content>
          <EventDetailPage.Image src={event.imageSrc} />
          <EventDetailPage.EventTitle text={event.title} />
          <EventDetailPage.Location text={event.location} />
          <EventDetailPage.Date text={event.dateLabel} />
          <EventDetailPage.Description 
            description={event.description}
            guest={event.guest}
            presenter={event.presenter}
          />
          <EventDetailPage.RegisterButton 
            onRegister={handleRegister} 
            eventDate={event.dateLabel}
          />
        </EventDetailPage.Content>
      </EventDetailPage>
    </div>
  );
};

export default EventDetailPageComponent;
