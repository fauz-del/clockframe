export const CARDS = [
  { src: "/clips/clip-01.mp4", stack: { x: -80, y: 14, rotation: -15 }, tilt: 0, place: "lg:left-[4%] lg:top-[6%]" },
  { src: "/clips/clip-02.mp4", stack: { x: 80, y: 14, rotation: 14 }, tilt: -12, place: "lg:left-[26%] lg:top-[19%]" },
  { src: "/clips/clip-03.mp4", stack: { x: -35, y: 0, rotation: -7 }, tilt: 13, place: "lg:left-[49%] lg:top-[38%]" },
  { src: "/clips/clip-04.mp4", stack: { x: 15, y: -6, rotation: 3 }, tilt: -5, place: "lg:left-[76%] lg:top-[46%]" },
];

export const SIZE = "h-[clamp(213px,20vw,293px)] w-[clamp(160px,15vw,220px)]";

export function CardVideo({ src, aiView }: { src: string; aiView: boolean }) {
  return (
    <video src={src} autoPlay loop muted playsInline className="h-full w-full object-cover"
      style={aiView ? { filter: "url(#cloakDistort) invert(1) hue-rotate(180deg)" } : undefined} />
  );
}
