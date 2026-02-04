"use client";

import Link from "next/link";
import { useState } from "react";

type CreateProductRequest = {
  name: string;
  description: string;
  price: number;
  quantity: number;
};

type CreateProductResponse = {
  id: string;
  slug: string;
};

type UpdateProductRequest = {
  name: string;
  description: string;
  isActive: boolean;
};

type ProductVariantResponse = {
  id: string;
  sku: string | null;
  price: number;
  size: string | null;
  material: string | null;
  color: string | null;
  quantity: number;
};

type ProductDetailsResponse = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  mainImageUrl: string | null;
  imageUrls: string[];
  variants: ProductVariantResponse[];
  price: number;
  quantity: number;
};

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

const fieldStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 6,
  marginBottom: 12,
};

const inputStyle: React.CSSProperties = {
  padding: "8px 10px",
  borderRadius: 8,
  border: "1px solid #ccc",
};

const sectionStyle: React.CSSProperties = {
  padding: 16,
  borderRadius: 12,
  border: "1px solid #e3e3e3",
  background: "#fff",
  marginBottom: 20,
};

export default function AdminProductsPage() {
  const [createForm, setCreateForm] = useState<CreateProductRequest>({
    name: "",
    description: "",
    price: 0,
    quantity: 0,
  });
  const [createLoading, setCreateLoading] = useState(false);
  const [createResult, setCreateResult] = useState<CreateProductResponse | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  const [updateId, setUpdateId] = useState("");
  const [updateForm, setUpdateForm] = useState<UpdateProductRequest>({
    name: "",
    description: "",
    isActive: true,
  });
  const [updateLoading, setUpdateLoading] = useState(false);
  const [updateResult, setUpdateResult] = useState<ProductDetailsResponse | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!baseUrl) {
      setCreateError("Brak NEXT_PUBLIC_API_BASE_URL w .env.local");
      return;
    }

    try {
      setCreateLoading(true);
      setCreateError(null);
      setCreateResult(null);

      const res = await fetch(`${baseUrl}/api/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: createForm.name,
          description: createForm.description || null,
          price: createForm.price,
          quantity: createForm.quantity,
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`API ${res.status}: ${text}`);
      }

      const json = (await res.json()) as CreateProductResponse;
      setCreateResult(json);
    } catch (e: any) {
      setCreateError(e?.message ?? "Unknown error");
    } finally {
      setCreateLoading(false);
    }
  };

  const handleUpdate = async () => {
    if (!baseUrl) {
      setUpdateError("Brak NEXT_PUBLIC_API_BASE_URL w .env.local");
      return;
    }

    if (!updateId) {
      setUpdateError("Podaj Id produktu (GUID).");
      return;
    }

    try {
      setUpdateLoading(true);
      setUpdateError(null);
      setUpdateResult(null);

      const res = await fetch(`${baseUrl}/api/products/${updateId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: updateForm.name,
          description: updateForm.description || null,
          isActive: updateForm.isActive,
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`API ${res.status}: ${text}`);
      }

      const json = (await res.json()) as ProductDetailsResponse;
      setUpdateResult(json);
    } catch (e: any) {
      setUpdateError(e?.message ?? "Unknown error");
    } finally {
      setUpdateLoading(false);
    }
  };

  return (
    <main style={{ maxWidth: 980, margin: "40px auto", padding: "0 16px", fontFamily: "system-ui" }}>
      <div style={{ marginBottom: 16 }}>
        <Link href="/" style={{ textDecoration: "none" }}>
          ← Wróć do listy produktów
        </Link>
      </div>

      <h1 style={{ marginBottom: 8 }}>Admin – Produkty</h1>
      <p style={{ opacity: 0.7, marginBottom: 24 }}>
        Formularze dla DTO: CreateProductRequest, CreateProductResponse, UpdateProductRequest i ProductDetailsResponse.
      </p>

      <section style={sectionStyle}>
        <h2 style={{ marginTop: 0 }}>Dodaj produkt (POST /api/products)</h2>
        <div style={fieldStyle}>
          <label>Nazwa</label>
          <input
            style={inputStyle}
            value={createForm.name}
            onChange={(e) => setCreateForm((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="Np. Pierścionek Złoty"
          />
        </div>
        <div style={fieldStyle}>
          <label>Opis</label>
          <textarea
            style={{ ...inputStyle, minHeight: 80 }}
            value={createForm.description}
            onChange={(e) => setCreateForm((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Opis produktu"
          />
        </div>
        <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
          <div style={fieldStyle}>
            <label>Cena</label>
            <input
              style={inputStyle}
              type="number"
              min="0"
              step="0.01"
              value={createForm.price}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, price: Number(e.target.value) }))}
            />
          </div>
          <div style={fieldStyle}>
            <label>Ilość</label>
            <input
              style={inputStyle}
              type="number"
              min="0"
              value={createForm.quantity}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, quantity: Number(e.target.value) }))}
            />
          </div>
        </div>
        <button onClick={handleCreate} disabled={createLoading} style={{ marginTop: 8 }}>
          {createLoading ? "Tworzę..." : "Utwórz produkt"}
        </button>
        {createError && <p style={{ color: "#b00" }}>{createError}</p>}
        {createResult && (
          <div style={{ marginTop: 12, padding: 12, background: "#f6f6f6", borderRadius: 10 }}>
            <div><b>ID:</b> {createResult.id}</div>
            <div><b>Slug:</b> {createResult.slug}</div>
            <div style={{ marginTop: 6 }}>
              <Link href={`/products/${createResult.slug}`}>Przejdź do szczegółów</Link>
            </div>
          </div>
        )}
      </section>

      <section style={sectionStyle}>
        <h2 style={{ marginTop: 0 }}>Aktualizuj produkt (PUT /api/products/{"{id}"})</h2>
        <div style={fieldStyle}>
          <label>Id produktu (GUID)</label>
          <input
            style={inputStyle}
            value={updateId}
            onChange={(e) => setUpdateId(e.target.value)}
            placeholder="b0d0c447-..."
          />
        </div>
        <div style={fieldStyle}>
          <label>Nazwa</label>
          <input
            style={inputStyle}
            value={updateForm.name}
            onChange={(e) => setUpdateForm((prev) => ({ ...prev, name: e.target.value }))}
          />
        </div>
        <div style={fieldStyle}>
          <label>Opis</label>
          <textarea
            style={{ ...inputStyle, minHeight: 80 }}
            value={updateForm.description}
            onChange={(e) => setUpdateForm((prev) => ({ ...prev, description: e.target.value }))}
          />
        </div>
        <div style={fieldStyle}>
          <label>
            <input
              type="checkbox"
              checked={updateForm.isActive}
              onChange={(e) => setUpdateForm((prev) => ({ ...prev, isActive: e.target.checked }))}
              style={{ marginRight: 8 }}
            />
            Aktywny produkt
          </label>
        </div>
        <button onClick={handleUpdate} disabled={updateLoading} style={{ marginTop: 8 }}>
          {updateLoading ? "Aktualizuję..." : "Zapisz zmiany"}
        </button>
        {updateError && <p style={{ color: "#b00" }}>{updateError}</p>}
        {updateResult && (
          <div style={{ marginTop: 12, padding: 12, background: "#f6f6f6", borderRadius: 10 }}>
            <div><b>Nazwa:</b> {updateResult.name}</div>
            <div><b>Slug:</b> {updateResult.slug}</div>
            <div><b>Aktywny:</b> {updateResult.isActive ? "tak" : "nie"}</div>
            <div><b>Warianty:</b> {updateResult.variants.length}</div>
          </div>
        )}
      </section>
    </main>
  );
}
