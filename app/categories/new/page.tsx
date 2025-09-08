"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewCategoryPage() {
  const [name, setName] = useState("");
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });

    if (res.ok) {
      alert("เพิ่มหมวดหมู่สำเร็จ");
      router.push("/"); // กลับหน้าแรกหรือจะเปลี่ยนเป็น /products ก็ได้
    } else {
      alert("เพิ่มหมวดหมู่ไม่สำเร็จ");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center">
      <form
        onSubmit={handleSubmit}
        className="bg-white shadow-md rounded px-8 pt-6 pb-8 w-full max-w-md"
      >
        <h1 className="text-2xl font-bold mb-4">เพิ่มหมวดหมู่ใหม่</h1>

        <label className="block mb-2 text-sm font-medium">ชื่อหมวดหมู่</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="border rounded w-full px-3 py-2 mb-4"
          placeholder="เช่น อาหาร, เครื่องใช้ไฟฟ้า"
          required
        />

        <button
          type="submit"
          className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
        >
          บันทึก
        </button>
      </form>
    </div>
  );
}
