// prisma/seed.ts
import { PrismaClient } from "@prisma/client"
const prisma = new PrismaClient()

async function main() {
  // สร้าง Category ก่อน
  const category = await prisma.category.upsert({
    where: { name: "Electronics" },
    update: {},
    create: { name: "Electronics" },
  })

  // สร้าง Product โดยผูกกับ Category ที่เพิ่งสร้าง
  await prisma.product.createMany({
    data: [
      { name: "Notebook", description: "14 inch, Intel i5", price: 23900, categoryId: category.id },
      { name: "Wireless Mouse", description: "Ergonomic design", price: 590, categoryId: category.id },
    ],
  })

  console.log("✅ Seeded data successfully!")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
