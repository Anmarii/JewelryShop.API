--
-- PostgreSQL database dump
--

\restrict E4uiVY0ungi4pHSwgPLawrT0n0HBMX1YRdhLu3jq19z7SI7bh0QJ61scMzcbiuj

-- Dumped from database version 16.11 (Debian 16.11-1.pgdg13+1)
-- Dumped by pg_dump version 16.11 (Debian 16.11-1.pgdg13+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: InventoryItems; Type: TABLE; Schema: public; Owner: jewelry_user
--

CREATE TABLE public."InventoryItems" (
    "Id" uuid NOT NULL,
    "ProductVariantId" uuid NOT NULL,
    "Quantity" integer NOT NULL,
    "CreatedAt" timestamp with time zone NOT NULL,
    "UpdatedAt" timestamp with time zone
);


ALTER TABLE public."InventoryItems" OWNER TO jewelry_user;

--
-- Name: ProductImages; Type: TABLE; Schema: public; Owner: jewelry_user
--

CREATE TABLE public."ProductImages" (
    "Id" uuid NOT NULL,
    "ProductId" uuid NOT NULL,
    "Url" text NOT NULL,
    "SortOrder" integer NOT NULL,
    "IsMain" boolean NOT NULL,
    "CreatedAt" timestamp with time zone NOT NULL,
    "UpdatedAt" timestamp with time zone
);


ALTER TABLE public."ProductImages" OWNER TO jewelry_user;

--
-- Name: ProductVariants; Type: TABLE; Schema: public; Owner: jewelry_user
--

CREATE TABLE public."ProductVariants" (
    "Id" uuid NOT NULL,
    "ProductId" uuid NOT NULL,
    "Size" text,
    "Material" text,
    "Color" text,
    "Sku" text,
    "Price" numeric NOT NULL,
    "CreatedAt" timestamp with time zone NOT NULL,
    "UpdatedAt" timestamp with time zone
);


ALTER TABLE public."ProductVariants" OWNER TO jewelry_user;

--
-- Name: Products; Type: TABLE; Schema: public; Owner: jewelry_user
--

CREATE TABLE public."Products" (
    "Id" uuid NOT NULL,
    "Name" text NOT NULL,
    "Slug" text NOT NULL,
    "Description" text,
    "IsActive" boolean NOT NULL,
    "CreatedAt" timestamp with time zone NOT NULL,
    "UpdatedAt" timestamp with time zone
);


ALTER TABLE public."Products" OWNER TO jewelry_user;

--
-- Name: __EFMigrationsHistory; Type: TABLE; Schema: public; Owner: jewelry_user
--

CREATE TABLE public."__EFMigrationsHistory" (
    "MigrationId" character varying(150) NOT NULL,
    "ProductVersion" character varying(32) NOT NULL
);


ALTER TABLE public."__EFMigrationsHistory" OWNER TO jewelry_user;

--
-- Data for Name: InventoryItems; Type: TABLE DATA; Schema: public; Owner: jewelry_user
--

COPY public."InventoryItems" ("Id", "ProductVariantId", "Quantity", "CreatedAt", "UpdatedAt") FROM stdin;
f021536c-f78f-4d50-bbf3-848b29b3c7e4	517a843f-1307-4991-b97a-0bb0725e4ccc	3	2026-01-26 13:25:45.067696+00	\N
0acbd945-8014-422d-83f9-72dbec5fe73b	b6097ab9-dbe8-4713-a0f7-1b61ccff48b1	3	2026-01-26 13:26:34.406395+00	\N
94c16d46-5c91-4f2c-85ed-77ad8d6fbc0a	2bd19bf7-d9e0-4dfc-9f7a-b5c54a6a9cd5	3	2026-01-26 13:27:14.055541+00	\N
f79911e1-db44-448f-ac24-dc92ec7bb15d	533fd73a-5936-48ce-a6d8-55e274ebeba7	5	2026-01-26 13:31:29.404797+00	\N
958ecf58-bbae-4fdc-842d-689c493c2678	e72b514a-ff3e-41d7-a63f-b261bfe60302	7	2026-01-26 13:31:46.307518+00	\N
19d517d2-a3a5-4150-9edb-42ca2583f92e	ba58ec72-2496-4fb0-9403-c8b184a4eb7a	4	2026-01-26 13:32:08.476325+00	\N
0f3f54df-93fe-4212-9e64-2ae521c46fa4	4f0d1789-c993-4f47-8c7d-ee5583f40fd2	3	2026-01-26 13:32:38.796569+00	\N
93f7c1de-52ed-46ec-8fb3-612ee6de9adb	d0ae5e1d-8098-4ea8-8779-c14f9bb9fd29	2	2026-01-26 13:34:03.182292+00	\N
e8f62bb8-723a-4150-a3d5-db450cc69e44	0860a5fd-fbdc-4e78-bf29-1b4acad3b979	4	2026-01-26 13:34:18.236384+00	\N
91238153-ba7d-4de3-9268-abe7b67c858f	6331e12b-1906-41a0-8c65-10fa99f851a0	3	2026-01-26 13:34:30.022088+00	\N
77313e7a-0099-46ed-8e14-1ea800c04d56	fb92d189-903c-4550-9233-7c4be4fadda3	2	2026-01-26 13:34:42.694832+00	\N
a856a191-c437-4c8a-83fb-1a752dec0e25	6931b7a3-982f-4345-92b5-79a3e8300745	3	2026-01-26 13:34:57.588631+00	\N
\.


--
-- Data for Name: ProductImages; Type: TABLE DATA; Schema: public; Owner: jewelry_user
--

COPY public."ProductImages" ("Id", "ProductId", "Url", "SortOrder", "IsMain", "CreatedAt", "UpdatedAt") FROM stdin;
\.


--
-- Data for Name: ProductVariants; Type: TABLE DATA; Schema: public; Owner: jewelry_user
--

COPY public."ProductVariants" ("Id", "ProductId", "Size", "Material", "Color", "Sku", "Price", "CreatedAt", "UpdatedAt") FROM stdin;
517a843f-1307-4991-b97a-0bb0725e4ccc	672b08d7-eeb7-4c62-9d42-e2131c3c2afa	\N	\N	\N	4bbc6464-be13-4ed1-aa22-15c7e39cd6b6	169.00	2026-01-26 13:25:45.067586+00	\N
b6097ab9-dbe8-4713-a0f7-1b61ccff48b1	747254a5-ef16-4a75-8fc1-d15d2f073f5e	\N	\N	\N	750210c0-a2db-4114-8027-125b55167ee5	139.00	2026-01-26 13:26:34.406391+00	\N
2bd19bf7-d9e0-4dfc-9f7a-b5c54a6a9cd5	1c281452-a92f-43a0-8d3e-907ec4b832b1	\N	\N	\N	cce69dd0-d9a8-440d-b7e7-734e6f4f2fe9	149.00	2026-01-26 13:27:14.055537+00	\N
533fd73a-5936-48ce-a6d8-55e274ebeba7	96d678c1-f580-4bda-bf1f-c153e1b12958	\N	\N	\N	b7a897d6-e6d8-474c-ae8a-c621342c443a	189.00	2026-01-26 13:31:29.404792+00	\N
e72b514a-ff3e-41d7-a63f-b261bfe60302	39c9e191-91be-4487-866e-37be7a38f1ca	\N	\N	\N	83781af9-db51-4fc5-a0c2-79947c19c3e4	149.00	2026-01-26 13:31:46.307512+00	\N
ba58ec72-2496-4fb0-9403-c8b184a4eb7a	8dd08509-f7ab-470f-8bf2-bee81a1cdab2	\N	\N	\N	e392ccd2-18ad-429b-9b10-cfa0057748b5	159.00	2026-01-26 13:32:08.476318+00	\N
4f0d1789-c993-4f47-8c7d-ee5583f40fd2	444eef83-532c-4651-a823-4adfafc61d07	\N	\N	\N	ed097a54-6e99-4f66-887a-6e91b858d31d	169.00	2026-01-26 13:32:38.796559+00	\N
d0ae5e1d-8098-4ea8-8779-c14f9bb9fd29	538ff164-d08b-46a4-88e7-2d8cd350da40	\N	\N	\N	e0bcbc6c-fd75-4be1-bae2-e95e11bf5be6	219.00	2026-01-26 13:34:03.182286+00	\N
0860a5fd-fbdc-4e78-bf29-1b4acad3b979	26e97de0-ea84-4818-933a-81b6cb80a645	\N	\N	\N	2bcd6945-27ff-475a-90f6-b644d526507f	189.00	2026-01-26 13:34:18.236379+00	\N
6331e12b-1906-41a0-8c65-10fa99f851a0	173b6f9c-0fd5-4692-bc91-1e55656d421a	\N	\N	\N	d02f4cef-3f41-4099-a7e8-94b908046240	199.00	2026-01-26 13:34:30.022082+00	\N
fb92d189-903c-4550-9233-7c4be4fadda3	fe8f0b62-5013-4087-8921-c5c19f9ef2ce	\N	\N	\N	e46bfbc3-3c80-4998-9851-541a6fbfcdbb	229.00	2026-01-26 13:34:42.694827+00	\N
6931b7a3-982f-4345-92b5-79a3e8300745	6cb086db-330f-49a3-9968-2e4a218f73af	\N	\N	\N	64a33aac-c665-414e-a7c0-ca3abda965ac	209.00	2026-01-26 13:34:57.588625+00	\N
\.


--
-- Data for Name: Products; Type: TABLE DATA; Schema: public; Owner: jewelry_user
--

COPY public."Products" ("Id", "Name", "Slug", "Description", "IsActive", "CreatedAt", "UpdatedAt") FROM stdin;
672b08d7-eeb7-4c62-9d42-e2131c3c2afa	bransoletka z diamentem	bransoletka-z-diamentem	recznie wykonana bransoletka z diamentem na czerwonej nici jedwabnej 	t	2026-01-26 13:25:45.067446+00	\N
747254a5-ef16-4a75-8fc1-d15d2f073f5e	bransoletka z szafirem	bransoletka-z-szafirem	recznie wykonana bransoletka z szafirem na zlotej nici jedwabnej 	t	2026-01-26 13:26:34.406389+00	\N
1c281452-a92f-43a0-8d3e-907ec4b832b1	bransoletka z rubinem	bransoletka-z-rubinem	recznie wykonana bransoletka z rubinem na zielonej nici jedwabnej 	t	2026-01-26 13:27:14.055536+00	\N
96d678c1-f580-4bda-bf1f-c153e1b12958	bransoletka z piaskiem pustyni	bransoletka-z-piaskiem-pustyni	R─Öcznie wykonana bransoletka z trzema kamieniami pustyni, srebrnymi stoperami oraz zapi─Öciem z firmowym wisiorkiem. Wykonana na jedwabnej nitce o zwi─Ökszonej trwa┼éo┼øci.	t	2026-01-26 13:31:29.40479+00	\N
39c9e191-91be-4487-866e-37be7a38f1ca	bransoletka z onyksem i hematytem	bransoletka-z-onyksem-i-hematytem	Elegancka, r─Öcznie wykonana bransoletka z naturalnego onyksu i hematytu, wyko┼äczona srebrnymi elementami. Osadzona na wytrzyma┼éej, czarnej jedwabnej nici.	t	2026-01-26 13:31:46.307509+00	\N
8dd08509-f7ab-470f-8bf2-bee81a1cdab2	bransoletka z r├│┼╝owym kwarcem	bransoletka-z-rozowym-kwarcem	Delikatna, r─Öcznie wykonana bransoletka z naturalnego r├│┼╝owego kwarcu, z subtelnymi srebrnymi akcentami. Wykonana na jedwabnej nici w kolorze pudrowego r├│┼╝u.	t	2026-01-26 13:32:08.476317+00	\N
444eef83-532c-4651-a823-4adfafc61d07	bransoletka z lapis lazuli	bransoletka-z-lapis-lazuli	R─Öcznie wykonana bransoletka z naturalnego lapis lazuli, uzupe┼éniona srebrnymi elementami i firmowym wisiorkiem. Osadzona na jedwabnej nici o podwy┼╝szonej odporno┼øci.	t	2026-01-26 13:32:38.796557+00	\N
538ff164-d08b-46a4-88e7-2d8cd350da40	wisiorek z bursztynem ba┼étyckim	wisiorek-z-bursztynem-batyckim	R─Öcznie wykonany wisiorek z naturalnego bursztynu ba┼étyckiego, oprawiony w srebro pr├│by 925. Ka┼╝dy egzemplarz jest unikatowy dzi─Öki naturalnej strukturze kamienia.	t	2026-01-26 13:34:03.182285+00	\N
26e97de0-ea84-4818-933a-81b6cb80a645	wisiorek z czarnym turmalinem	wisiorek-z-czarnym-turmalinem	Minimalistyczny, r─Öcznie wykonany wisiorek z naturalnego czarnego turmalinu, zawieszony na srebrnym oczku. Prosta forma podkre┼ølaj─àca surowy charakter kamienia.	t	2026-01-26 13:34:18.236378+00	\N
173b6f9c-0fd5-4692-bc91-1e55656d421a	wisiorek z ametystem	wisiorek-z-ametystem	R─Öcznie wykonany wisiorek z naturalnego ametystu o g┼é─Öbokiej fioletowej barwie, oprawiony w srebro pr├│by 925. Subtelny dodatek o eleganckim charakterze.	t	2026-01-26 13:34:30.022081+00	\N
fe8f0b62-5013-4087-8921-c5c19f9ef2ce	wisiorek z labradorytem	wisiorek-z-labradorytem	R─Öcznie wykonany wisiorek z naturalnego labradorytu o charakterystycznym opalizuj─àcym po┼éysku, oprawiony w srebro. Ka┼╝dy egzemplarz posiada unikatowy rysunek kamienia.	t	2026-01-26 13:34:42.694825+00	\N
6cb086db-330f-49a3-9968-2e4a218f73af	wisiorek z kamieniem ksi─Ö┼╝ycowym	wisiorek-z-kamieniem-ksiezycowym	Delikatny, r─Öcznie wykonany wisiorek z naturalnego kamienia ksi─Ö┼╝ycowego, oprawiony w srebro pr├│by 925. Subtelny po┼éysk nadaje bi┼╝uterii elegancki, ponadczasowy charakter.	t	2026-01-26 13:34:57.588624+00	\N
\.


--
-- Data for Name: __EFMigrationsHistory; Type: TABLE DATA; Schema: public; Owner: jewelry_user
--

COPY public."__EFMigrationsHistory" ("MigrationId", "ProductVersion") FROM stdin;
20260123150624_AddBaseEntityAndSlug	9.0.12
20260124130342_AddUniqueIndexOnProductSlug	9.0.12
\.


--
-- Name: InventoryItems PK_InventoryItems; Type: CONSTRAINT; Schema: public; Owner: jewelry_user
--

ALTER TABLE ONLY public."InventoryItems"
    ADD CONSTRAINT "PK_InventoryItems" PRIMARY KEY ("Id");


--
-- Name: ProductImages PK_ProductImages; Type: CONSTRAINT; Schema: public; Owner: jewelry_user
--

ALTER TABLE ONLY public."ProductImages"
    ADD CONSTRAINT "PK_ProductImages" PRIMARY KEY ("Id");


--
-- Name: ProductVariants PK_ProductVariants; Type: CONSTRAINT; Schema: public; Owner: jewelry_user
--

ALTER TABLE ONLY public."ProductVariants"
    ADD CONSTRAINT "PK_ProductVariants" PRIMARY KEY ("Id");


--
-- Name: Products PK_Products; Type: CONSTRAINT; Schema: public; Owner: jewelry_user
--

ALTER TABLE ONLY public."Products"
    ADD CONSTRAINT "PK_Products" PRIMARY KEY ("Id");


--
-- Name: __EFMigrationsHistory PK___EFMigrationsHistory; Type: CONSTRAINT; Schema: public; Owner: jewelry_user
--

ALTER TABLE ONLY public."__EFMigrationsHistory"
    ADD CONSTRAINT "PK___EFMigrationsHistory" PRIMARY KEY ("MigrationId");


--
-- Name: IX_InventoryItems_ProductVariantId; Type: INDEX; Schema: public; Owner: jewelry_user
--

CREATE UNIQUE INDEX "IX_InventoryItems_ProductVariantId" ON public."InventoryItems" USING btree ("ProductVariantId");


--
-- Name: IX_ProductImages_ProductId; Type: INDEX; Schema: public; Owner: jewelry_user
--

CREATE INDEX "IX_ProductImages_ProductId" ON public."ProductImages" USING btree ("ProductId");


--
-- Name: IX_ProductVariants_ProductId; Type: INDEX; Schema: public; Owner: jewelry_user
--

CREATE INDEX "IX_ProductVariants_ProductId" ON public."ProductVariants" USING btree ("ProductId");


--
-- Name: IX_Products_Slug; Type: INDEX; Schema: public; Owner: jewelry_user
--

CREATE UNIQUE INDEX "IX_Products_Slug" ON public."Products" USING btree ("Slug");


--
-- Name: InventoryItems FK_InventoryItems_ProductVariants_ProductVariantId; Type: FK CONSTRAINT; Schema: public; Owner: jewelry_user
--

ALTER TABLE ONLY public."InventoryItems"
    ADD CONSTRAINT "FK_InventoryItems_ProductVariants_ProductVariantId" FOREIGN KEY ("ProductVariantId") REFERENCES public."ProductVariants"("Id") ON DELETE CASCADE;


--
-- Name: ProductImages FK_ProductImages_Products_ProductId; Type: FK CONSTRAINT; Schema: public; Owner: jewelry_user
--

ALTER TABLE ONLY public."ProductImages"
    ADD CONSTRAINT "FK_ProductImages_Products_ProductId" FOREIGN KEY ("ProductId") REFERENCES public."Products"("Id") ON DELETE CASCADE;


--
-- Name: ProductVariants FK_ProductVariants_Products_ProductId; Type: FK CONSTRAINT; Schema: public; Owner: jewelry_user
--

ALTER TABLE ONLY public."ProductVariants"
    ADD CONSTRAINT "FK_ProductVariants_Products_ProductId" FOREIGN KEY ("ProductId") REFERENCES public."Products"("Id") ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict E4uiVY0ungi4pHSwgPLawrT0n0HBMX1YRdhLu3jq19z7SI7bh0QJ61scMzcbiuj

