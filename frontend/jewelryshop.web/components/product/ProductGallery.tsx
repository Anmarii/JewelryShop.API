import Image from "next/image";

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  if (!images.length) {
    return (
      <div className="relative flex h-72 items-center justify-center overflow-hidden rounded-3xl border border-dashed border-border bg-card text-sm text-muted-foreground shadow-soft">
        <div className="pointer-events-none absolute inset-0 bg-leaf-sheen opacity-55" />
        <div className="relative">Brak zdjęć produktu</div>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {images.map((image) => (
        <div
          key={image}
          className="group relative overflow-hidden rounded-3xl border border-border bg-card shadow-soft transition hover:shadow-card"
        >
          <div className="pointer-events-none absolute inset-0 bg-leaf-sheen opacity-40" />

          <Image
            src={image}
            alt={name}
            width={960}
            height={560}
            unoptimized
            sizes="(max-width: 768px) 100vw, 50vw"
            className="relative h-56 w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />

          {/* bardzo subtelny “rain sheen” na hover */}
          <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <div className="absolute inset-0 bg-rain-sheen opacity-35" />
          </div>
        </div>
      ))}
    </div>
  );
}