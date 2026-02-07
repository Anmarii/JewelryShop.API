"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AdminNewProductPage() {
  const router = useRouter();
  const [name, setName] = useState("");

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert(`Mock create: ${name}`);
    router.push("/admin/products");
  };

  return (
    <>
      <h1>New product</h1>
      <form onSubmit={onSubmit} style={{ display: "grid", gap: 12, maxWidth: 420 }}>
        <label style={{ display: "grid", gap:
