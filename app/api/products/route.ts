// app/api/products/route.ts
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import type { Prisma } from '@prisma/client'

export const runtime = 'nodejs' // ให้ Prisma ทำงานบน Node runtime

// ---------- helpers ----------
function toInt(v: string | null, def: number): number {
  const n = v ? parseInt(v, 10) : def
  return Number.isFinite(n) ? n : def
}
function toNum(v: string | null, def: number): number {
  const n = v ? Number(v) : def
  return Number.isFinite(n) ? n : def
}
function isPositiveFinite(n: unknown) {
  return typeof n === 'number' && Number.isFinite(n) && n >= 0
}

// ---------- GET: list / detail / filters / sorting / pagination ----------
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')

    // ดึงทีละรายการด้วย ?id=...
    if (id) {
      const productId = parseInt(id, 10)
      if (!Number.isFinite(productId)) {
        return NextResponse.json({ error: 'invalid id' }, { status: 400 })
      }
      const product = await prisma.product.findUnique({
        where: { id: productId },
        include: { category: true },
      })
      if (!product) {
        return NextResponse.json({ error: 'not found' }, { status: 404 })
      }
      return NextResponse.json(product)
    }

    // ค้นหา/กรอง/เรียง/แบ่งหน้า
    const search = searchParams.get('search')?.trim() || ''
    const categoryIdQ = searchParams.get('categoryId')
    const minPriceQ = searchParams.get('minPrice')
    const maxPriceQ = searchParams.get('maxPrice')

    const page = toInt(searchParams.get('page'), 0) // ถ้า page>0 จะถือว่าเปิด pagination
    const pageSize = Math.min(Math.max(toInt(searchParams.get('pageSize'), 10), 1), 100)

    const sort = (searchParams.get('sort') || 'createdAt') as 'id' | 'name' | 'price' | 'createdAt'
    const order = (searchParams.get('order') || 'desc') as Prisma.SortOrder

    const where: Prisma.ProductWhereInput = {
      AND: [
        search
          ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
            ],
          }
          : {},
        categoryIdQ ? { categoryId: parseInt(categoryIdQ, 10) } : {},
        minPriceQ ? { price: { gte: Number(minPriceQ) } } : {},
        maxPriceQ ? { price: { lte: Number(maxPriceQ) } } : {},
      ],
    }

    // สร้าง orderBy แบบ type-safe
    const orderBy: Prisma.ProductOrderByWithRelationInput =
      sort === 'name'
        ? { name: order }
        : sort === 'price'
          ? { price: order }
          : sort === 'id'
            ? { id: order }
            : { createdAt: order }

    // ถ้ากำหนด page => คืนแบบมี meta; ถ้าไม่ => คืน array (backward compatible)
    if (page > 0) {
      const skip = (page - 1) * pageSize
      const take = pageSize

      const [items, total] = await Promise.all([
        prisma.product.findMany({ where, include: { category: true }, orderBy, skip, take }),
        prisma.product.count({ where }),
      ])

      return NextResponse.json({
        items,
        meta: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize),
        },
      })
    } else {
      const products = await prisma.product.findMany({
        where,
        include: { category: true },
        orderBy,
      })
      return NextResponse.json(products)
    }
  } catch (e: any) {
    console.error('GET /api/products error:', e)
    return NextResponse.json({ error: 'internal error' }, { status: 500 })
  }
}

// ---------- POST: create ----------
export async function POST(req: Request) {
  try {
    const body = await req.json()

    const name = (body?.name ?? '').trim()
    const description = typeof body?.description === 'string' ? body.description : null
    const price = Number(body?.price)
    const categoryId = Number(body?.categoryId)
    const image = typeof body?.image === 'string' ? body.image : null

    // ตรวจสอบค่าที่จำเป็น
    if (!name) {
      return NextResponse.json({ error: 'name is required' }, { status: 400 })
    }
    if (!isPositiveFinite(price)) {
      return NextResponse.json({ error: 'price must be a non-negative number' }, { status: 400 })
    }
    if (!Number.isInteger(categoryId)) {
      return NextResponse.json({ error: 'categoryId must be an integer' }, { status: 400 })
    }

    // ตรวจ category มีจริง
    const category = await prisma.category.findUnique({ where: { id: categoryId } })
    if (!category) {
      return NextResponse.json({ error: 'category not found' }, { status: 400 })
    }

    const newProduct = await prisma.product.create({
      data: {
        name,
        description,
        price,
        image,
        categoryId,
      },
      include: { category: true },
    })

    return NextResponse.json(newProduct, { status: 201 })
  } catch (e: any) {
    console.error('POST /api/products error:', e)
    // จัดการ Prisma error เบื้องต้น (ตัวอย่าง)
    if (e?.code === 'P2002') {
      return NextResponse.json({ error: 'duplicate unique value' }, { status: 409 })
    }
    if (e?.code === 'P2003') {
      return NextResponse.json({ error: 'invalid foreign key' }, { status: 400 })
    }
    return NextResponse.json({ error: 'internal error' }, { status: 500 })
  }
}
