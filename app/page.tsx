// app/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

type Category = { id: number; name: string };

export default function Home() {
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedId, setSelectedId] = useState<number | ''>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const ac = new AbortController();
    setLoading(true);
    setError(null);

    // API ของเรา: คืนเป็น Category[] (ไม่ใช่ { categories: [...] })
    fetch('/api/categories?sort=name&order=asc', { signal: ac.signal })
      .then(async (res) => {
        if (!res.ok) {
          const j = await res.json().catch(() => ({}));
          throw new Error(j.error || 'โหลดหมวดหมู่ไม่สำเร็จ');
        }
        return res.json() as Promise<Category[]>;
      })
      .then((data) => setCategories(Array.isArray(data) ? data : []))
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message ?? 'เกิดข้อผิดพลาด');
      })
      .finally(() => setLoading(false));

    return () => ac.abort();
  }, []);

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const v = e.target.value;
    const id = v ? Number(v) : '';
    setSelectedId(id);

    // หน้า /products ของเราอ่าน query `categoryId`
    if (v) router.push(`/products?categoryId=${v}`);
    else router.push('/products');
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-8 p-8">
      <h1 className="text-3xl font-bold">Welcome to Product Manager</h1>

      <div className="flex flex-col items-start gap-2">
        <label className="font-medium">กรองสินค้าตามหมวดหมู่:</label>
        <select
          className="border border-gray-300 rounded px-4 py-2 bg-white"
          value={selectedId}
          onChange={handleCategoryChange}
          disabled={loading || !!error}
        >
          <option value="">-- เลือกหมวดหมู่ --</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
        {loading && <div className="text-sm text-gray-500">กำลังโหลดหมวดหมู่...</div>}
        {error && <div className="text-sm text-red-600">เกิดข้อผิดพลาด: {error}</div>}
      </div>
    </div>
  );
}
