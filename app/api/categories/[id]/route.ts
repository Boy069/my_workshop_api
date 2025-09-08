// app/api/categories/[id]/route.ts
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import type { Prisma } from '@prisma/client'

export const runtime = 'nodejs'

function parseIdParam(idStr: string) {
  const id = Number(idStr)
  if (!Number.isInteger(id) || id <= 0) throw new Error('INVALID_ID')
  return id
}

/** GET /api/categories/[id]?withCounts=1 */
export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const id = parseIdParam(params.id)
    const { searchParams } = new URL(req.url)
    const withCounts = searchParams.get('withCounts') === '1'

    const category = await prisma.category.findUnique({
      where: { id },
      include: withCounts ? { _count: { select: { products: true } } } : undefined,
    })

    if (!category) return NextResponse.json({ error: 'not found' }, { status: 404 })
    return NextResponse.json(category)
  } catch (e: any) {
    if (e?.message === 'INVALID_ID') {
      return NextResponse.json({ error: 'invalid id' }, { status: 400 })
    }
    return NextResponse.json({ error: 'internal error' }, { status: 500 })
  }
}

/** PUT /api/categories/[id] – อัปเดตทั้งก้อน */
export async function PUT(req: Request, { params }: { params: { id: string } }) {
  try {
    const id = parseIdParam(params.id)
    const body = await req.json()
    const name = (body?.name ?? '').trim()
    if (!name) return NextResponse.json({ error: 'name is required' }, { status: 400 })

    const updated = await prisma.category.update({
      where: { id },
      data: { name },
    })
    return NextResponse.json(updated)
  } catch (e: any) {
    if (e?.message === 'INVALID_ID') {
      return NextResponse.json({ error: 'invalid id' }, { status: 400 })
    }
    if (e?.code === 'P2025') {
      return NextResponse.json({ error: 'not found' }, { status: 404 })
    }
    if (e?.code === 'P2002') {
      return NextResponse.json({ error: 'category name already exists' }, { status: 409 })
    }
    return NextResponse.json({ error: 'internal error' }, { status: 500 })
  }
}

/** PATCH /api/categories/[id] – อัปเดตบางฟิลด์ */
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const id = parseIdParam(params.id)
    const body = await req.json()

    const data: Prisma.CategoryUpdateInput = {}
    if (typeof body?.name === 'string') {
      const name = body.name.trim()
      if (!name) return NextResponse.json({ error: 'name cannot be empty' }, { status: 400 })
      data.name = name
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'no fields to update' }, { status: 400 })
    }

    const updated = await prisma.category.update({
      where: { id },
      data,
    })
    return NextResponse.json(updated)
  } catch (e: any) {
    if (e?.message === 'INVALID_ID') {
      return NextResponse.json({ error: 'invalid id' }, { status: 400 })
    }
    if (e?.code === 'P2025') {
      return NextResponse.json({ error: 'not found' }, { status: 404 })
    }
    if (e?.code === 'P2002') {
      return NextResponse.json({ error: 'category name already exists' }, { status: 409 })
    }
    return NextResponse.json({ error: 'internal error' }, { status: 500 })
  }
}

/** DELETE /api/categories/[id] – ป้องกันลบถ้ามีสินค้าค้างอยู่ */
export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  try {
    const id = parseIdParam(params.id)

    // กันเคสมีสินค้าผูกอยู่
    const count = await prisma.product.count({ where: { categoryId: id } })
    if (count > 0) {
      return NextResponse.json(
        { error: 'cannot delete category with related products', products: count },
        { status: 409 }
      )
    }

    await prisma.category.delete({ where: { id } })
    return NextResponse.json({ message: 'Category deleted successfully' })
  } catch (e: any) {
    if (e?.message === 'INVALID_ID') {
      return NextResponse.json({ error: 'invalid id' }, { status: 400 })
    }
    if (e?.code === 'P2025') {
      return NextResponse.json({ error: 'not found' }, { status: 404 })
    }
    if (e?.code === 'P2003') {
      return NextResponse.json({ error: 'cannot delete due to related records' }, { status: 409 })
    }
    return NextResponse.json({ error: 'internal error' }, { status: 500 })
  }
}
