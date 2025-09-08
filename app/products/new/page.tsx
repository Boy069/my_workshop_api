// app/products/new/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

type Category = { id: number; name: string }

export default function NewProductPage() {
  const router = useRouter()

  // form states
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('') // เก็บเป็น string เพื่อควบคุม input
  const [image, setImage] = useState('') // ลิงก์รูปภาพ (optional)
  const [categoryId, setCategoryId] = useState<number | null>(null)

  // categories
  const [categories, setCategories] = useState<Category[]>([])
  const [loadingCats, setLoadingCats] = useState(true)
  const [catsError, setCatsError] = useState<string | null>(null)

  // submit states
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  // preview state
  const [showPreview, setShowPreview] = useState(false)
  useEffect(() => {
    setShowPreview(Boolean(image.trim()))
  }, [image])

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)

    // ตรวจค่าพื้นฐาน
    const priceNum = Number(price)
    if (!name.trim()) {
      setSubmitError('กรุณากรอกชื่อสินค้า')
      return
    }
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setSubmitError('ราคาต้องเป็นตัวเลขและไม่ติดลบ')
      return
    }
    if (!Number.isInteger(categoryId as number)) {
      setSubmitError('กรุณาเลือกหมวดหมู่')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
          price: priceNum,
          image: image.trim() || null,
          categoryId,
        }),
      })

      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        throw new Error(j.error || `บันทึกสินค้าไม่สำเร็จ (HTTP ${res.status})`)
      }

      // เคลียร์ฟอร์มกันกดซ้ำ (เผื่อผู้ใช้กลับมา)
      setName(''); setDescription(''); setPrice(''); setImage(''); setCategoryId(null)

      // กลับไปหน้า products
      router.push('/products')
      router.refresh()
    } catch (err: any) {
      setSubmitError(err?.message ?? 'เกิดข้อผิดพลาด')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="p-6 max-w-lg mx-auto">
      <h1 className="text-2xl font-bold mb-4">เพิ่มสินค้าใหม่</h1>

      {/* โหลด/เออร์เรอร์ของหมวดหมู่ */}
      {loadingCats && <div className="mb-4 text-gray-600">กำลังโหลดหมวดหมู่...</div>}
      {catsError && <div className="mb-4 text-red-600">เกิดข้อผิดพลาด: {catsError}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block mb-1 font-medium">ชื่อสินค้า</label>
          <input
            type="text"
            placeholder="ชื่อสินค้า"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border p-2 rounded"
            minLength={2}
            required
          />
        </div>

        <div>
          <label className="block mb-1 font-medium">รายละเอียด</label>
          <textarea
            placeholder="รายละเอียด"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full border p-2 rounded"
            rows={3}
          />
        </div>

        <div>
          <label className="block mb-1 font-medium">ราคา</label>
          <input
            type="number"
            placeholder="ราคา"
            inputMode="decimal"
            step="0.01"
            min="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="w-full border p-2 rounded"
            required
          />
        </div>

        <div>
          <label className="block mb-1 font-medium">ลิงก์รูปภาพ (ถ้ามี)</label>
          <input
            type="url"
            placeholder="https://..."
            value={image}
            onChange={(e) => setImage(e.target.value)}
            className="w-full border p-2 rounded"
          />
          {showPreview && (
            <div className="mt-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image}
                alt="preview"
                className="w-full h-40 object-cover rounded border"
                onError={() => setShowPreview(false)}
              />
              {!showPreview && (
                <div className="text-xs text-red-600 mt-1">รูปพรีวิวโหลดไม่สำเร็จ ตรวจลิงก์อีกครั้ง</div>
              )}
            </div>
          )}
        </div>

        <div>
          <label className="block mb-1 font-medium">หมวดหมู่</label>
          <select
            value={categoryId ?? ''} // controlled ป้องกัน NaN
            onChange={(e) => {
              const v = e.target.value
              setCategoryId(v ? Number(v) : null)
            }}
            className="w-full border p-2 rounded bg-white"
            required
            disabled={loadingCats || !!catsError}
          >
            <option value="">-- เลือกหมวดหมู่ --</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        {submitError && <div className="text-red-600">{submitError}</div>}

        <div className="flex items-center gap-2">
          <button
            className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-60"
            disabled={submitting || loadingCats || !!catsError}
            type="submit"
          >
            {submitting ? 'กำลังบันทึก...' : 'เพิ่มสินค้า'}
          </button>

          <button
            type="button"
            className="px-4 py-2 rounded border"
            onClick={() => router.push('/products')}
            disabled={submitting}
          >
            ยกเลิก
          </button>
        </div>
      </form>
    </div>
  )
}
