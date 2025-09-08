// app/api/categories/route.ts
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import type { Prisma } from '@prisma/client'

export const runtime = 'nodejs'

// helpers
function toInt(v: string | null, def: number) {
  const n = v ? parseInt(v, 10) : def
  return Number.isFinite(n) ? n : def
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const search = searchParams.get('search')?.trim() || ''
    const page = toInt(searchParams.get('page'), 0) // ถ้า page>0 → ใช้ pagination
    const pageSize = Math.min(Math.max(toInt(searchParams.get('pageSize'), 20), 1), 100)
    const sort = (searchParams.get('sort') || 'name') as 'name' | 'id'
    const order = (searchParams.get('order') || 'asc') as Prisma.SortOrder
    const withCounts = searchParams.get('withCounts') === '1'

    const where: Prisma.CategoryWhereInput = search
      ? { name: { contains: search, mode: 'insensitive' } }
      : {}

    const orderBy: Prisma.CategoryOrderByWithRelationInput =
      sort === 'id' ? { id: order } : { name: order }

    if (page > 0) {
      const skip = (page - 1) * pageSize
      const take = pageSize

      const [items, total] = await Promise.all([
        prisma.category.findMany({
          where,
          orderBy,
          skip,
          take,
          include: withCounts ? { _count: { select: { products: true } } } : undefined,
        }),
        prisma.category.count({ where }),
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
    }

    const categories = await prisma.category.findMany({
      where,
      orderBy,
      include: withCounts ? { _count: { select: { products: true } } } : undefined,
    })
    return NextResponse.json(categories)
  } catch (e) {
    console.error('GET /api/categories error:', e)
    return NextResponse.json({ error: 'internal error' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const name = (body?.name ?? '').trim()

    if (!name) {
      return NextResponse.json({ error: 'name is required' }, { status: 400 })
    }

    const newCategory = await prisma.category.create({
      data: { name },
    })

    return NextResponse.json(newCategory, { status: 201 })
  } catch (e: any) {
    // unique constraint (name) ซ้ำ
    if (e?.code === 'P2002') {
      return NextResponse.json({ error: 'category name already exists' }, { status: 409 })
    }
    console.error('POST /api/categories error:', e)
    return NextResponse.json({ error: 'internal error' }, { status: 500 })
  }
}
