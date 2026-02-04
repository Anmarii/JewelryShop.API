"use client";

import Link from "next/link";
import { useState } from "react";

type CartItemResponse = {
  productVariantId: string;
  sku: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

type CartResponse = {
  id: string;
  items: CartItemResponse[];
  total: number;
  totalQuantity: number;
};

type AddCartItemRequest = {
  productVariantId: string;
  quantity: number;
};

type UpdateCartItemQuantityRequest = {
  quantity: number;
};

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
const fmt = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" });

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

export default function CartPage() {
  const [cartId, setCartId] = useState("");
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [cartError, setCartError] = useState<string | null>(null);
  const [cartLoading, setCartLoading] = useState(false);

  const [addForm, setAddForm] = useState<AddCartItemRequest>({
    productVariantId: "",
    quantity: 1,
  });
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const [updateForm, setUpdateForm] = useState<UpdateCartItemQuantityRequest>({
    quantity: 1,
  });
  const [updateVariantId, setUpdateVariantId] = useState("");
  const [updateLoading, setUpdateLoading] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);

  const [removeVariantId, setRemoveVariantId] = useState("");
  const [removeLoading, setRemoveLoading] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleCreateCart = async () => {
    if (!baseUrl) {
      setCartError("Brak NEXT_PUBLIC_API_BASE_URL w .env.local");
      return;
    }

    try {
      setCartLoading(true);
      setCartError(null);

      const res = await fetch(`${baseUrl}/api/carts`, {
        method: "POST",
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`API ${res.status}: ${text}`);
      }

      const json = (await res.json()) as CartResponse;
      setCartId(json.id);
      setCart(json);
    } catch (e: any) {
      setCartError(e?.message ?? "Unknown error");
    } finally {
      setCartLoading(false);
    }
  };

  const handleGetCart = async () => {
    if (!baseUrl) {
      setCartError("Brak NEXT_PUBLIC_API_BASE_URL w .env.local");
      return;
    }

    if (!cartId) {
      setCartError("Podaj CartId (GUID).");
      return;
    }

    try {
      setCartLoading(true);
      setCartError(null);

      const res = await fetch(`${baseUrl}/api/carts/${cartId}`, {
        method: "GET",
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`API ${res.status}: ${text}`);
      }

      const json = (await res.json()) as CartResponse;
      setCart(json);
    } catch (e: any) {
      setCartError(e?.message ?? "Unknown error");
    } finally {
      setCartLoading(false);
    }
  };

  const handleAddItem = async () => {
    if (!baseUrl) {
      setAddError("Brak NEXT_PUBLIC_API_BASE_URL w .env.local");
      return;
    }

    if (!cartId) {
      setAddError("Podaj CartId.");
      return;
    }

    if (!addForm.productVariantId) {
      setAddError("Podaj ProductVariantId.");
      return;
    }

    try {
      setAddLoading(true);
      setAddError(null);

      const res = await fetch(`${baseUrl}/api/carts/${cartId}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addForm),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`API ${res.status}: ${text}`);
      }

      const json = (await res.json()) as CartResponse;
      setCart(json);
    } catch (e: any) {
      setAddError(e?.message ?? "Unknown error");
    } finally {
      setAddLoading(false);
    }
  };

  const handleUpdateItem = async () => {
    if (!baseUrl) {
      setUpdateError("Brak NEXT_PUBLIC_API_BASE_URL w .env.local");
      return;
    }

    if (!cartId || !updateVariantId) {
      setUpdateError("Podaj CartId i ProductVariantId.");
      return;
    }

    try {
      setUpdateLoading(true);
      setUpdateError(null);

      const res = await fetch(`${baseUrl}/api/carts/${cartId}/items/${updateVariantId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updateForm),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`API ${res.status}: ${text}`);
      }

      const json = (await res.json()) as CartResponse;
      setCart(json);
    } catch (e: any) {
      setUpdateError(e?.message ?? "Unknown error");
    } finally {
      setUpdateLoading(false);
    }
  };

  const handleRemoveItem = async () => {
    if (!baseUrl) {
      setRemoveError("Brak NEXT_PUBLIC_API_BASE_URL w .env.local");
      return;
    }

    if (!cartId || !removeVariantId) {
      setRemoveError("Podaj CartId i ProductVariantId.");
      return;
    }

    try {
      setRemoveLoading(true);
      setRemoveError(null);

      const res = await fetch(`${baseUrl}/api/carts/${cartId}/items/${removeVariantId}`, {
        method: "DELETE",
      });

      if (res.status === 204) {
        setCart(null);
        return;
      }

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`API ${res.status}: ${text}`);
      }

      const json = (await res.json()) as CartResponse;
      setCart(json);
    } catch (e: any) {
      setRemoveError(e?.message ?? "Unknown error");
    } finally {
      setRemoveLoading(false);
    }
  };

  const handleDeleteCart = async () => {
    if (!baseUrl) {
      setDeleteError("Brak NEXT_PUBLIC_API_BASE_URL w .env.local");
      return;
    }

    if (!cartId) {
      setDeleteError("Podaj CartId.");
      return;
    }

    try {
      setDeleteLoading(true);
      setDeleteError(null);

      const res = await fetch(`${baseUrl}/api/carts/${cartId}`, {
        method: "DELETE",
      });

      if (res.status !== 204) {
        const text = await res.text();
        throw new Error(`API ${res.status}: ${text}`);
      }

      setCart(null);
    } catch (e: any) {
      setDeleteError(e?.message ?? "Unknown error");
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <main style={{ maxWidth: 980, margin: "40px auto", padding: "0 16px", fontFamily: "system-ui" }}>
      <div style={{ marginBottom: 16 }}>
        <Link href="/" style={{ textDecoration: "none" }}>
          ← Wróć do listy produktów
        </Link>
      </div>

      <h1 style={{ marginBottom: 8 }}>Koszyk</h1>
      <p style={{ opacity: 0.7, marginBottom: 24 }}>
        Endpoints: tworzenie, pobieranie, dodawanie i modyfikacja elementów koszyka.
      </p>

      <section style={sectionStyle}>
        <h2 style={{ marginTop: 0 }}>Utwórz koszyk (POST /api/carts)</h2>
        <button onClick={handleCreateCart} disabled={cartLoading}>
          {cartLoading ? "Tworzę..." : "Utwórz koszyk"}
        </button>
        {cartError && <p style={{ color: "#b00" }}>{cartError}</p>}
      </section>

      <section style={sectionStyle}>
        <h2 style={{ marginTop: 0 }}>Pobierz koszyk (GET /api/carts/{`{cartId}`})</h2>
        <div style={fieldStyle}>
          <label>CartId (GUID)</label>
          <input
            style={inputStyle}
            value={cartId}
            onChange={(e) => setCartId(e.target.value)}
            placeholder="f25e..."
          />
        </div>
        <button onClick={handleGetCart} disabled={cartLoading}>
          {cartLoading ? "Pobieram..." : "Pobierz koszyk"}
        </button>
      </section>

      <section style={sectionStyle}>
        <h2 style={{ marginTop: 0 }}>Dodaj item (POST /api/carts/{`{cartId}`}/items)</h2>
        <div style={fieldStyle}>
          <label>ProductVariantId</label>
          <input
            style={inputStyle}
            value={addForm.productVariantId}
            onChange={(e) => setAddForm((prev) => ({ ...prev, productVariantId: e.target.value }))}
          />
        </div>
        <div style={fieldStyle}>
          <label>Ilość</label>
          <input
            style={inputStyle}
            type="number"
            min="1"
            value={addForm.quantity}
            onChange={(e) => setAddForm((prev) => ({ ...prev, quantity: Number(e.target.value) }))}
          />
        </div>
        <button onClick={handleAddItem} disabled={addLoading}>
          {addLoading ? "Dodaję..." : "Dodaj do koszyka"}
        </button>
        {addError && <p style={{ color: "#b00" }}>{addError}</p>}
      </section>

      <section style={sectionStyle}>
        <h2 style={{ marginTop: 0 }}>Zmień ilość (PUT /api/carts/{`{cartId}`}/items/{`{productVariantId}`})</h2>
        <div style={fieldStyle}>
          <label>ProductVariantId</label>
          <input
            style={inputStyle}
            value={updateVariantId}
            onChange={(e) => setUpdateVariantId(e.target.value)}
          />
        </div>
        <div style={fieldStyle}>
          <label>Ilość</label>
          <input
            style={inputStyle}
            type="number"
            min="1"
            value={updateForm.quantity}
            onChange={(e) => setUpdateForm({ quantity: Number(e.target.value) })}
          />
        </div>
        <button onClick={handleUpdateItem} disabled={updateLoading}>
          {updateLoading ? "Zmieniam..." : "Zapisz ilość"}
        </button>
        {updateError && <p style={{ color: "#b00" }}>{updateError}</p>}
      </section>

      <section style={sectionStyle}>
        <h2 style={{ marginTop: 0 }}>Usuń item (DELETE /api/carts/{`{cartId}`}/items/{`{productVariantId}`})</h2>
        <div style={fieldStyle}>
          <label>ProductVariantId</label>
          <input
            style={inputStyle}
            value={removeVariantId}
            onChange={(e) => setRemoveVariantId(e.target.value)}
          />
        </div>
        <button onClick={handleRemoveItem} disabled={removeLoading}>
          {removeLoading ? "Usuwam..." : "Usuń item"}
        </button>
        {removeError && <p style={{ color: "#b00" }}>{removeError}</p>}
      </section>

      <section style={sectionStyle}>
        <h2 style={{ marginTop: 0 }}>Usuń koszyk (DELETE /api/carts/{`{cartId}`})</h2>
        <button onClick={handleDeleteCart} disabled={deleteLoading}>
          {deleteLoading ? "Usuwam..." : "Usuń koszyk"}
        </button>
        {deleteError && <p style={{ color: "#b00" }}>{deleteError}</p>}
      </section>

      {cart && (
        <section style={sectionStyle}>
          <h2 style={{ marginTop: 0 }}>Stan koszyka</h2>
          <div><b>ID:</b> {cart.id}</div>
          <div><b>Pozycje:</b> {cart.items.length}</div>
          <div><b>Łączna ilość:</b> {cart.totalQuantity}</div>
          <div><b>Suma:</b> {fmt.format(cart.total)}</div>

          {cart.items.length > 0 && (
            <div style={{ marginTop: 12, display: "grid", gap: 10 }}>
              {cart.items.map((item) => (
                <div key={item.productVariantId} style={{ border: "1px solid #ddd", borderRadius: 10, padding: 12 }}>
                  <div><b>Variant:</b> {item.productVariantId}</div>
                  <div><b>SKU:</b> {item.sku ?? "-"}</div>
                  <div><b>Ilość:</b> {item.quantity}</div>
                  <div><b>Cena jednostkowa:</b> {fmt.format(item.unitPrice)}</div>
                  <div><b>Wartość:</b> {fmt.format(item.lineTotal)}</div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
