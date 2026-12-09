import heroImage from '../assets/hero.png';

export default function AircraftImage({ src, alt, className }) {
  const handleError = (event) => {
    if (event.currentTarget.src !== heroImage) {
      event.currentTarget.src = heroImage;
    }
  };

  return (
    <img
      src={src || heroImage}
      alt={alt}
      className={className}
      onError={handleError}
    />
  );
}
