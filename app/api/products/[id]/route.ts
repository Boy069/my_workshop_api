// app/api/products/[id]/route.ts
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import type { Prisma } from '@prisma/client'

export const runtime = 'nodejs'

function parseIdParam(idStr: string) {
  const id = Number(idStr)
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('INVALID_ID')
  }
  return id
}

function isNonNegativeNumber(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n >= 0
}

/** GET /api/products/[id] – ดึงรายการเดียว */
export async function GET(_: Request, { params }: { params: { id: string } }) {
  try {
    const id = parseIdParam(params.id)
    const product = await prisma.product.findUnique({
      where: { id },
      include: { category: true },
    })
    if (!product) {
      return NextResponse.json({ error: 'not found' }, { status: 404 })
    }
    return NextResponse.json(product)
  } catch (e: any) {
    if (e?.message === 'INVALID_ID') {
      return NextResponse.json({ error: 'invalid id' }, { status: 400 })
    }
    return NextResponse.json({ error: 'internal error' }, { status: 500 })
  }
}

/** PUT /api/products/[id] – อัปเดตทั้งก้อน */
export async function PUT(req: Request, { params }: { params: { id: string } }) {
  try {
    const id = parseIdParam(params.id)
    const body = await req.json()

    const name = (body?.name ?? '').trim()
    const description = typeof body?.description === 'string' ? body.description : null
    const price = Number(body?.price)
    const categoryId = Number(body?.categoryId)

    if (!name) {
      return NextResponse.json({ error: 'name is required' }, { status: 400 })
    }
    if (!isNonNegativeNumber(price)) {
      return NextResponse.json({ error: 'price must be a non-negative number' }, { status: 400 })
    }
    if (!Number.isInteger(categoryId)) {
      return NextResponse.json({ error: 'categoryId must be an integer' }, { status: 400 })
    }

    // ตรวจว่าหมวดหมู่มีอยู่จริง
    const cat = await prisma.category.findUnique({ where: { id: categoryId } })
    if (!cat) {
      return NextResponse.json({ error: 'category not found' }, { status: 400 })
    }

    const updated = await prisma.product.update({
      where: { id },
      data: { name, description, price, categoryId },
      include: { category: true },
    })
    return NextResponse.json(updated)
  } catch (e: any) {
    if (e?.message === 'INVALID_ID') {
      return NextResponse.json({ error: 'invalid id' }, { status: 400 })
    }
    // Prisma: not found
    if (e?.code === 'P2025') {
      return NextResponse.json({ error: 'not found' }, { status: 404 })
    }
    // Prisma: FK constraint
    if (e?.code === 'P2003') {
      return NextResponse.json({ error: 'invalid foreign key' }, { status: 400 })
    }
    return NextResponse.json({ error: 'internal error' }, { status: 500 })
  }
}

/** DELETE /api/products/[id] – ลบรายการ */
export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  try {
    const id = parseIdParam(params.id)
    await prisma.product.delete({ where: { id } })
    return NextResponse.json({ message: 'Deleted' })
  } catch (e: any) {
    if (e?.message === 'INVALID_ID') {
      return NextResponse.json({ error: 'invalid id' }, { status: 400 })
    }
    if (e?.code === 'P2025') {
      return NextResponse.json({ error: 'not found' }, { status: 404 })
    }
    // มีตารางอื่นอ้างถึง product นี้อยู่ → ลบไม่ได้
    if (e?.code === 'P2003') {
      return NextResponse.json({ error: 'cannot delete due to related records' }, { status: 409 })
    }
    return NextResponse.json({ error: 'internal error' }, { status: 500 })
  }
}
