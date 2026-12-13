export function VslPlayer({ src, poster }: { src: string; poster?: string }) {
  return (
    <figure className="mx-auto mt-6 max-w-md">
      <video
        controls
        playsInline
        poster={poster}
        src={src}
        className="aspect-video w-full rounded-xl border border-primary bg-black"
      />
      <figcaption className="mt-2 text-xs text-muted-foreground">
        Placeholder video — replace the file in public/media when the real message is ready.
      </figcaption>
    </figure>
  );
}
