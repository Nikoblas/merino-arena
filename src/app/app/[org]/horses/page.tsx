"use client";

import { FormEvent, useState } from "react";
import { useParams } from "next/navigation";
import { addHorse, useDemoDb } from "@/lib/demo-store";

export default function HorsesPage() {
  const params = useParams<{ org: string }>();
  const db = useDemoDb();
  const org = db.organizations.find((o) => o.slug === params.org)!;
  const horses = db.horses.filter((h) => h.organization_id === org.id);
  const [name, setName] = useState("");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    addHorse({ organization_id: org.id, name: name.trim() });
    setName("");
  }

  return (
    <div>
      <h1 className="font-display text-3xl tracking-wide">Caballos</h1>
      <form onSubmit={onSubmit} className="mt-8 flex flex-wrap gap-2">
        <input
          className="min-w-[220px] flex-1 border border-line bg-chalk px-3 py-3"
          placeholder="Nombre"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <button type="submit" className="bg-ink px-5 py-3 text-sm text-chalk">
          Añadir
        </button>
      </form>
      <ul className="mt-8 divide-y divide-line border-y border-line">
        {horses.map((h) => (
          <li key={h.id} className="py-3 text-sm">
            {h.name}
          </li>
        ))}
      </ul>
    </div>
  );
}
