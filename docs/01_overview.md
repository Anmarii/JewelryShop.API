# JewelryShop – Overview (stan na jutro)

> **Cel pliku**: szybkie wejście w projekt następnego dnia bez tłumaczenia kontekstu.

---

## 1. Status ogólny

Projekt **JewelryShop** jest na etapie w pełni działającego **Catalog MVP (backend)**.

Backend:

* ASP.NET Core Web API (.NET 8)
* EF Core + PostgreSQL (Docker, volume OK)
* Swagger jako narzędzie testowe

Frontend:

* jeszcze nie rozpoczęty (Next.js planowany)

---

## 2. Zaimplementowane funkcjonalności

### 2.1 Produkty – Create

Endpoint:

```
POST /api/products
```

* Tworzy produkt
* Tworzy **domyślny wariant**
* Tworzy **InventoryItem**
* Całość w jednej transakcji

Slug:

* generowany automatycznie
* **unikalny** (logika aplikacyjna + UNIQUE INDEX w DB)

---

### 2.2 Produkty – List

Endpoint:

```
GET /api/products
```

Zwraca listę produktów (MVP):

* id
* name
* slug
* description
* price (z wariantu domyślnego)
* quantity (z inventory)

---

### 2.3 Produkty – Details (KARTA PRODUKTU)

Endpoint:

```
GET /api/products/{slug}
```

Zwraca pełne dane produktu:

* id, name, slug, description, isActive
* mainImageUrl (na razie null)
* imageUrls (lista)
* variants[]

  * price
  * sku
  * cechy (size/material/color)
  * quantity
* price + quantity na top-level (wariant domyślny)

Slug używany jako **publiczny identyfikator URL**.

---

### 2.4 Produkty – Update (4B)

Endpoint:

```
PUT /api/products/{id}
```

Update:

* Name
* Description
* IsActive

Zasada:

* **Zmiana Name ⇒ regeneracja Slug**
* Slug zawsze unikalny

Uwaga:

* Stary slug nie jest rezerwowany
* Po zmianie nazwy stary slug staje się wolny
* Brak historii slugów (świadoma decyzja MVP)

---

## 3. Model danych (aktualny)

### Product

* Id (Guid)
* Name
* Slug (UNIQUE INDEX)
* Description
* IsActive
* CreatedAt / UpdatedAt

Relacje:

* 1:N → ProductVariant
* 1:N → ProductImage

### ProductVariant

* Id
* ProductId
* Price
* Sku (GUID – MVP)
* Size / Material / Color (string, nullable)

Relacje:

* 1:1 → InventoryItem

### InventoryItem

* Id
* ProductVariantId
* Quantity

### ProductImage (przygotowane, ale jeszcze nieużywane)

* Url
* IsMain
* SortOrder

---

## 4. Slug – decyzje architektoniczne

* Slug = alias URL (nie tożsamość produktu)
* Tożsamość = Product.Id
* Slug:

  * generowany z Name
  * normalizacja + diakrytyka + myślniki
  * unikalność: `slug`, `slug-2`, `slug-3`, ...
* Zmiana nazwy = zmiana sluga (na MVP)
* Brak redirectów / historii slugów (świadomie)

---

## 5. Baza danych

* PostgreSQL w Dockerze
* Volume `postgres_data` – dane trwałe
* Migracje:

  * BaseEntity + Slug
  * UNIQUE INDEX na `Products.Slug`

---

## 6. Czego NIE MA (jeszcze)

* Koszyk
* Zamówienia
* Płatności
* Autoryzacja / role
* Frontend
* Upload zdjęć

---

## 7. Punkt startowy na JUTRO

### Następny logiczny krok

**Rozdzielenie odpowiedzialności po 4B**:

Opcja rekomendowana:

1. **Update wariantu**

   * `PUT /api/variants/{id}`
   * price, size, material, color

2. **Update inventory**

   * `PUT /api/inventory/{variantId}`
   * quantity

Cel:

* nie mieszać ceny / stanu magazynowego z produktem
* przygotować backend pod prawdziwy koszyk i zamówienia

---

## 8. Zdanie startowe na jutro

> **Zaczynamy od edycji wariantu i inventory (oddzielne endpointy), bazując na gotowym Catalog MVP.**
