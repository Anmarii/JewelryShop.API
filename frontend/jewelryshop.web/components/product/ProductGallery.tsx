export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  if (!images.length) {
    return (
      <div className="flex h-72 items-center justify-center rounded-3xl border border-dashed border-slate-700 bg-slate-900/50 text-sm text-slate-500">
        Brak zdjęć produktu
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {images.map((image) => (
        <div key={image} className="overflow-hidden rounded-3xl border border-slate-800">
          <img src={image} alt={name} className="h-56 w-full object-cover" />
        </div>
      ))}
    </div>
  );
}