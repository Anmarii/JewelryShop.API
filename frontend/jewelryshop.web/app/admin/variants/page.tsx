"use client";

import Link from "next/link";
import { useState } from "react";

type CreateProductVariantRequest = {
  price: number;
  sku: string;
  size: string;
  material: string;
  color: string;
  quantity: number;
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

type UpdateProductVariantRequest = {
  price: number;
  sku: string;
  size: string;
  material: string;
  color: string;
};

type UpdateInventoryRequest = {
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

export default function AdminVariantsPage() {
  const [productId, setProductId] = useState("");
  const [createForm, setCreateForm] = useState<CreateProductVariantRequest>({
    price: 0,
    sku: "",
    size: "",
    material: "",
    color: "",
    quantity: 0,
  });
  const [createLoading, setCreateLoading] = useState(false);
  const [createResult, setCreateResult] = useState<ProductVariantResponse | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  const [variantId, setVariantId] = useState("");
  const [updateForm, setUpdateForm] = useState<UpdateProductVariantRequest>({
    price: 0,
    sku: "",
    size: "",
    material: "",
    color: "",
  });
  const [updateLoading, setUpdateLoading] = useState(false);
  const [updateResult, setUpdateResult] = useState<ProductVariantResponse | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);

  const [inventoryForm, setInventoryForm] = useState<UpdateInventoryRequest>({
    quantity: 0,
  });
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [inventoryResult, setInventoryResult] = useState<ProductVariantResponse | null>(null);
  const [inventoryError, setInventoryError] = useState<string | null>(null);

  const handleCreateVariant = async () => {
    if (!baseUrl) {
      setCreateError("Brak NEXT_PUBLIC_API_BASE_URL w .env.local");
      return;
    }

    if (!productId) {
      setCreateError("Podaj ProductId (GUID).");
      return;
    }

    try {
      setCreateLoading(true);
      setCreateError(null);
      setCreateResult(null);

      const res = await fetch(`${baseUrl}/api/products/${productId}/variants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          price: createForm.price,
          sku: createForm.sku || null,
          size: createForm.size || null,
          material: createForm.material || null,
          color: createForm.color || null,
          quantity: createForm.quantity,
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`API ${res.status}: ${text}`);
      }

      const json = (await res.json()) as ProductVariantResponse;
      setCreateResult(json);
    } catch (e: any) {
      setCreateError(e?.message ?? "Unknown error");
    } finally {
      setCreateLoading(false);
    }
  };

  const handleUpdateVariant = async () => {
    if (!baseUrl) {
      setUpdateError("Brak NEXT_PUBLIC_API_BASE_URL w .env.local");
      return;
    }

    if (!variantId) {
      setUpdateError("Podaj VariantId (GUID).");
      return;
    }

    try {
      setUpdateLoading(true);
      setUpdateError(null);
      setUpdateResult(null);

      const res = await fetch(`${baseUrl}/api/variants/${variantId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          price: updateForm.price,
          sku: updateForm.sku || null,
          size: updateForm.size || null,
          material: updateForm.material || null,
          color: updateForm.color || null,
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`API ${res.status}: ${text}`);
      }

      const json = (await res.json()) as ProductVariantResponse;
      setUpdateResult(json);
    } catch (e: any) {
      setUpdateError(e?.message ?? "Unknown error");
    } finally {
      setUpdateLoading(false);
    }
  };

  const handleUpdateInventory = async () => {
    if (!baseUrl) {
      setInventoryError("Brak NEXT_PUBLIC_API_BASE_URL w .env.local");
      return;
    }

    if (!variantId) {
      setInventoryError("Podaj VariantId (GUID).");
      return;
    }

    try {
      setInventoryLoading(true);
      setInventoryError(null);
      setInventoryResult(null);

      const res = await fetch(`${baseUrl}/api/variants/${variantId}/inventory`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quantity: inventoryForm.quantity,
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`API ${res.status}: ${text}`);
      }

      const json = (await res.json()) as ProductVariantResponse;
      setInventoryResult(json);
    } catch (e: any) {
      setInventoryError(e?.message ?? "Unknown error");
    } finally {
      setInventoryLoading(false);
    }
  };

  return (
    <main style={{ maxWidth: 980, margin: "40px auto", padding: "0 16px", fontFamily: "system-ui" }}>
      <div style={{ marginBottom: 16 }}>
        <Link href="/admin/products" style={{ textDecoration: "none" }}>
          ← Wróć do admin produktów
        </Link>
      </div>

      <h1 style={{ marginBottom: 8 }}>Admin – Warianty</h1>
      <p style={{ opacity: 0.7, marginBottom: 24 }}>
        Formularze dla DTO: CreateProductVariantRequest, UpdateProductVariantRequest, UpdateInventoryRequest i ProductVariantResponse.
      </p>

      <section style={sectionStyle}>
        <h2 style={{ marginTop: 0 }}>Dodaj wariant (POST /api/products/{`{productId}`}/variants)</h2>
        <div style={fieldStyle}>
          <label>ProductId (GUID)</label>
          <input
            style={inputStyle}
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            placeholder="2a7f..."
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
            <label>SKU</label>
            <input
              style={inputStyle}
              value={createForm.sku}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, sku: e.target.value }))}
            />
          </div>
        </div>
        <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
          <div style={fieldStyle}>
            <label>Rozmiar</label>
            <input
              style={inputStyle}
              value={createForm.size}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, size: e.target.value }))}
            />
          </div>
          <div style={fieldStyle}>
            <label>Materiał</label>
            <input
              style={inputStyle}
              value={createForm.material}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, material: e.target.value }))}
            />
          </div>
          <div style={fieldStyle}>
            <label>Kolor</label>
            <input
              style={inputStyle}
              value={createForm.color}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, color: e.target.value }))}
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
        <button onClick={handleCreateVariant} disabled={createLoading} style={{ marginTop: 8 }}>
          {createLoading ? "Dodaję..." : "Dodaj wariant"}
        </button>
        {createError && <p style={{ color: "#b00" }}>{createError}</p>}
        {createResult && (
          <div style={{ marginTop: 12, padding: 12, background: "#f6f6f6", borderRadius: 10 }}>
            <div><b>ID:</b> {createResult.id}</div>
            <div><b>SKU:</b> {createResult.sku ?? "-"}</div>
            <div><b>Cena:</b> {createResult.price}</div>
            <div><b>Ilość:</b> {createResult.quantity}</div>
          </div>
        )}
      </section>

      <section style={sectionStyle}>
        <h2 style={{ marginTop: 0 }}>Aktualizuj wariant (PUT /api/variants/{`{variantId}`})</h2>
        <div style={fieldStyle}>
          <label>VariantId (GUID)</label>
          <input
            style={inputStyle}
            value={variantId}
            onChange={(e) => setVariantId(e.target.value)}
            placeholder="3f88..."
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
              value={updateForm.price}
              onChange={(e) => setUpdateForm((prev) => ({ ...prev, price: Number(e.target.value) }))}
            />
          </div>
          <div style={fieldStyle}>
            <label>SKU</label>
            <input
              style={inputStyle}
              value={updateForm.sku}
              onChange={(e) => setUpdateForm((prev) => ({ ...prev, sku: e.target.value }))}
            />
          </div>
        </div>
        <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
          <div style={fieldStyle}>
            <label>Rozmiar</label>
            <input
              style={inputStyle}
              value={updateForm.size}
              onChange={(e) => setUpdateForm((prev) => ({ ...prev, size: e.target.value }))}
            />
          </div>
          <div style={fieldStyle}>
            <label>Materiał</label>
            <input
              style={inputStyle}
              value={updateForm.material}
              onChange={(e) => setUpdateForm((prev) => ({ ...prev, material: e.target.value }))}
            />
          </div>
          <div style={fieldStyle}>
            <label>Kolor</label>
            <input
              style={inputStyle}
              value={updateForm.color}
              onChange={(e) => setUpdateForm((prev) => ({ ...prev, color: e.target.value }))}
            />
          </div>
        </div>
        <button onClick={handleUpdateVariant} disabled={updateLoading} style={{ marginTop: 8 }}>
          {updateLoading ? "Aktualizuję..." : "Zapisz zmiany"}
        </button>
        {updateError && <p style={{ color: "#b00" }}>{updateError}</p>}
        {updateResult && (
          <div style={{ marginTop: 12, padding: 12, background: "#f6f6f6", borderRadius: 10 }}>
            <div><b>ID:</b> {updateResult.id}</div>
            <div><b>SKU:</b> {updateResult.sku ?? "-"}</div>
            <div><b>Cena:</b> {updateResult.price}</div>
          </div>
        )}
      </section>

      <section style={sectionStyle}>
        <h2 style={{ marginTop: 0 }}>Aktualizuj stan magazynu (PUT /api/variants/{`{variantId}`}/inventory)</h2>
        <div style={fieldStyle}>
          <label>VariantId (GUID)</label>
          <input
            style={inputStyle}
            value={variantId}
            onChange={(e) => setVariantId(e.target.value)}
            placeholder="3f88..."
          />
        </div>
        <div style={fieldStyle}>
          <label>Ilość</label>
          <input
            style={inputStyle}
            type="number"
            min="0"
            value={inventoryForm.quantity}
            onChange={(e) => setInventoryForm({ quantity: Number(e.target.value) })}
          />
        </div>
        <button onClick={handleUpdateInventory} disabled={inventoryLoading} style={{ marginTop: 8 }}>
          {inventoryLoading ? "Aktualizuję..." : "Zapisz stan"}
        </button>
        {inventoryError && <p style={{ color: "#b00" }}>{inventoryError}</p>}
        {inventoryResult && (
          <div style={{ marginTop: 12, padding: 12, background: "#f6f6f6", borderRadius: 10 }}>
            <div><b>ID:</b> {inventoryResult.id}</div>
            <div><b>SKU:</b> {inventoryResult.sku ?? "-"}</div>
            <div><b>Stan:</b> {inventoryResult.quantity}</div>
          </div>
        )}
      </section>
    </main>
  );
}
