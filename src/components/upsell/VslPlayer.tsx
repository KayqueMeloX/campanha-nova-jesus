export function VslPlayer({ src, poster }: { src: string; poster?: string }) {
  return (
    <figure className="mx-auto mt-6 max-w-md">
      <video
        controls
        playsInline
        poster={poster}
        src={src}
        preload="metadata"
        className="aspect-video w-full rounded-xl border border-primary bg-black"
      />
    </figure>
  );
}
