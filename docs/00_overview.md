# JewelryShop – Full Project Overview (End-to-End)

> **Cel dokumentu**: jedno źródło prawdy. Wklejany jutro jako kontekst startowy, bez dodatkowych pytań i tłumaczeń.

---

## 1. Cel projektu

Stworzenie **pełnego sklepu internetowego z biżuterią**:

* frontend (React + Next.js)
* backend (ASP.NET Core Web API)
* baza danych (PostgreSQL)
* hosting + infrastruktura

Projekt rozwijany **modułowo**, profesjonalnie, ale **bez przedwczesnego komplikowania**.

---

## 2. Architektura wysokiego poziomu

```
[ Next.js / React ]
        │  (HTTP / REST)
        ▼
[ ASP.NET Core Web API ]
        │
        ▼
[ PostgreSQL ]
```

Dodatkowo:

* pliki / zdjęcia: zewnętrzny storage (na MVP: URL)
* płatności: zewnętrzny provider (Stripe – później)

---

## 3. Stack technologiczny

### Frontend

* React
* Next.js (SEO, SSR/ISR)
* Fetch / Axios
* UI: prosty, funkcjonalny (design później)

### Backend

* ASP.NET Core Web API
* Entity Framework Core
* REST API

### Database

* PostgreSQL
* EF Core Migrations

### Dev / Tools

* Docker (Postgres)
* pgAdmin (podgląd bazy)
* Swagger (testowanie API)

---

## 4. Aktualny stan projektu (START POINT)

### Backend + Database

* PostgreSQL działa
* Migracje EF Core wykonane
* Baza zweryfikowana w pgAdmin
* Model danych katalogu gotowy

### Migracje

* Zastosowana migracja: `AddBaseEntityAndSlug`
* Potwierdzenie w `__EFMigrationsHistory`

---

## 5. Model danych – MVP (Catalog + Inventory)

### BaseEntity

* `Guid Id`
* `DateTime CreatedAt`
* `DateTime? UpdatedAt`

### Product

* `Name`
* `Slug`
* `Description`
* `IsActive`
* Relacje:

  * `Variants` (1:N)
  * `Images` (1:N)

### ProductVariant

* Zawsze istnieje (wariant domyślny, jeśli brak wariantów)
* `Price`
* `Sku`
* `Size`, `Material`, `Color` (string, MVP)
* Relacja 1:1 z `InventoryItem`

### InventoryItem

* `Quantity`
* Zawsze przypisany do `ProductVariant`

### ProductImage

* Zdjęcia **na poziomie produktu**
* `Url`
* `IsMain`
* `SortOrder`

---

## 6. Świadome decyzje projektowe (MVP)

* Cena na wariancie
* Magazyn zawsze na wariancie
* Jedna waluta (EUR – implicit)
* Slug generowany w warstwie aplikacyjnej
* Brak kategorii / tagów na start
* Brak koszyka, zamówień, płatności na tym etapie

---

## 7. Zakres funkcjonalny – CAŁY SKLEP (plan etapowy)

### Etap 1 – Catalog (MVP)

* Produkty
* Warianty
* Magazyn
* Zdjęcia
* Listing + karta produktu (frontend)

### Etap 2 – Cart

* Koszyk (frontend + backend)
* Przechowywanie w DB / sesji

### Etap 3 – Orders

* Zamówienia
* Statusy
* Powiązanie z magazynem

### Etap 4 – Payments

* Integracja Stripe
* Webhooki
* Status płatności

### Etap 5 – Auth + Admin

* Logowanie
* Role (admin)
* Panel zarządzania

### Etap 6 – Rozszerzenia

* Kategorie / tagi
* Opinie
* SEO
* Optymalizacja

---

## 8. Punkt startowy na JUTRO

### Pierwszy przypadek użycia

**Create Product**

### Backend

1. DTO: `CreateProductRequest`

   * Name
   * Description
   * Price
   * Quantity

2. Service: `CreateProductService`

   * generowanie `Slug`
   * utworzenie `Product`
   * utworzenie domyślnego `ProductVariant`
   * utworzenie `InventoryItem`
   * zapis w jednej transakcji

3. Controller

   * `POST /api/products`
   * test w Swagger

### Następny krok po tym

* `GET /api/products`
* Start frontend (Next.js): lista produktów

---

## 9. Zdanie startowe (DO WKLEJENIA JUTRO)

> **Zaczynamy od CreateProduct (DTO + Service + Controller), w kontekście pełnego sklepu (frontend + backend + DB).**
