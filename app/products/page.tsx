// app/products/page.tsx
'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'

type Category = { id: number; name: string }
type Product = {
  id: number
  name: string
  description: string | null
  price: number
  image?: string | null
  createdAt?: string
  category: { id: number; name: string }
}

type ProductsResp =
  | Product[]
  | {
    items: Product[]
    meta: { page: number; pageSize: number; total: number; totalPages: number }
  }

export default function ProductListPage() {
  // UI states
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<number | null>(null)
  const [sort, setSort] = useState<'createdAt' | 'name' | 'price' | 'id'>('createdAt')
  const [order, setOrder] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  // data
  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [meta, setMeta] =
    useState<{ page: number; pageSize: number; total: number; totalPages: number } | null>(null)

  // loading / error
  const [loadingCats, setLoadingCats] = useState(false)
  const [catsError, setCatsError] = useState<string | null>(null)
  const [loadingProducts, setLoadingProducts] = useState(false)
  const [prodError, setProdError] = useState<string | null>(null)

  // ---- fetch categories (ครั้งเดียว) ----
  useEffect(() => {
    const ac = new AbortController()
    setLoadingCats(true)
    setCatsError(null)
    fetch('/api/categories?sort=name&order=asc', { signal: ac.signal })
      .then(async (res) => {
        if (!res.ok) {
          const j = await res.json().catch(() => ({}))
          throw new Error(j.error || 'โหลดหมวดหมู่ไม่สำเร็จ')
        }
        return res.json()
      })
      .then((data: Category[]) => setCategories(data))
      .catch((err) => {
        if (err.name !== 'AbortError') setCatsError(err.message ?? 'โหลดหมวดหมู่ไม่สำเร็จ')
      })
      .finally(() => setLoadingCats(false))
    return () => ac.abort()
  }, [])

  // ---- fetch products (ตามตัวกรอง/เรียง/แบ่งหน้า) ----
  const queryString = useMemo(() => {
    const q = new URLSearchParams()
    q.set('page', String(page))
    q.set('pageSize', String(pageSize))
    q.set('sort', sort)
    q.set('order', order)
    if (search.trim()) q.set('search', search.trim())
    if (categoryId) q.set('categoryId', String(categoryId))
    return q.toString()
  }, [page, pageSize, sort, order, search, categoryId])

  useEffect(() => {
    const ac = new AbortController()
    setLoadingProducts(true)
    setProdError(null)
    fetch('/api/products?' + queryString, { signal: ac.signal })
      .then(async (res) => {
        if (!res.ok) {
          const j = await res.json().catch(() => ({}))
          throw new Error(j.error || 'โหลดรายการสินค้าไม่สำเร็จ')
        }
        return res.json()
      })
      .then((data: ProductsResp) => {
        if (Array.isArray(data)) {
          setProducts(data)
          setMeta(null)
        } else {
          setProducts(data.items)
          setMeta(data.meta)
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setProdError(err.message ?? 'โหลดรายการสินค้าไม่สำเร็จ')
      })
      .finally(() => setLoadingProducts(false))

    return () => ac.abort()
  }, [queryString])

  // ---- helpers ----
  const formatTHB = (n: number) =>
    n.toLocaleString('th-TH', { style: 'currency', currency: 'THB', currencyDisplay: 'narrowSymbol' })

  const canPrev = meta ? page > 1 : false
  const canNext = meta ? page < meta.totalPages : false

  // เมื่อเปลี่ยนตัวกรอง/ค้นหา ให้รีเซ็ตไปหน้า 1
  useEffect(() => {
    setPage(1)
  }, [search, categoryId, sort, order, pageSize])

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between gap-3 mb-5">
        <h1 className="text-2xl font-bold">รายการสินค้า</h1>
        <Link
          href="/products/new"
          className="inline-block bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          + เพิ่มสินค้า
        </Link>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ค้นหาชื่อ/คำอธิบาย..."
          className="border p-2 rounded md:col-span-2"
        />

        <select
          value={categoryId ?? ''}
          onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : null)}
          className="border p-2 rounded bg-white"
          disabled={loadingCats || !!catsError}
        >
          <option value="">หมวดหมู่ทั้งหมด</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
          className="border p-2 rounded bg-white"
        >
          <option value="createdAt">เรียงตามวันที่</option>
          <option value="name">เรียงตามชื่อ</option>
          <option value="price">เรียงตามราคา</option>
          <option value="id">เรียงตาม ID</option>
        </select>

        <select
          value={order}
          onChange={(e) => setOrder(e.target.value as typeof order)}
          className="border p-2 rounded bg-white"
        >
          <option value="desc">จากมากไปน้อย</option>
          <option value="asc">จากน้อยไปมาก</option>
        </select>
      </div>

      {/* Page size */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-sm text-gray-600">แสดงต่อหน้า</span>
        <select
          value={pageSize}
          onChange={(e) => setPageSize(Number(e.target.value))}
          className="border p-1 rounded bg-white"
        >
          {[5, 10, 20, 50].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>

      {/* Errors */}
      {catsError && <div className="mb-3 text-red-700">โหลดหมวดหมู่ผิดพลาด: {catsError}</div>}
      {prodError && <div className="mb-3 text-red-700">โหลดสินค้าผิดพลาด: {prodError}</div>}

      {/* Loading */}
      {loadingProducts ? (
        <div className="text-gray-600">กำลังโหลดรายการสินค้า...</div>
      ) : (
        <>
          {/* List */}
          {products.length === 0 ? (
            <div className="text-gray-600">ยังไม่มีสินค้า</div>
          ) : (
            <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map((p) => (
                <li key={p.id} className="p-4 border rounded shadow-sm bg-white">
                  {p.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.image}
                      alt={p.name}
                      className="w-full h-40 object-cover rounded mb-2"
                    />
                  ) : (
                    <div className="w-full h-40 bg-gray-100 rounded mb-2 grid place-items-center text-gray-400">
                      ไม่มีรูปภาพ
                    </div>
                  )}
                  <h2 className="text-lg font-semibold">{p.name}</h2>
                  <p className="text-sm text-gray-600 line-clamp-2">{p.description}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-bold text-green-700">{formatTHB(p.price)}</span>
                    <span className="text-sm text-gray-500">หมวด: {p.category?.name ?? '-'}</span>
                  </div>
                  {p.createdAt && (
                    <div className="text-xs text-gray-400 mt-1">
                      เพิ่มเมื่อ {new Date(p.createdAt).toLocaleString('th-TH')}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}

          {/* Pagination */}
          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between mt-6">
              <button
                className="px-3 py-1 border rounded disabled:opacity-50"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={!canPrev}
              >
                ← ก่อนหน้า
              </button>
              <div className="text-sm text-gray-600">
                หน้า {meta.page} / {meta.totalPages} · ทั้งหมด {meta.total.toLocaleString()} รายการ
              </div>
              <button
                className="px-3 py-1 border rounded disabled:opacity-50"
                onClick={() => setPage((p) => p + 1)}
                disabled={!canNext}
              >
                ถัดไป →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
