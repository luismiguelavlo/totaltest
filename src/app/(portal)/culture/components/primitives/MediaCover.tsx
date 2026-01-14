import React from "react";

interface MediaCoverProps {
  src: string;
  className?: string;
}

export const MediaCover: React.FC<MediaCoverProps> = ({ src, className = "" }) => {
  return <div className={className} style={{ backgroundImage: `url(${src})` }} />;
};


