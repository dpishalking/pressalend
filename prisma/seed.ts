import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function main() {
  const entries = [
    {
      category: "price",
      countryCode: "RU",
      yearFrom: 1960,
      yearTo: 1969,
      title: "Хлеб ржаной",
      description: "Средняя розничная цена за буханку.",
      value: 0.16,
      currency: "SUR",
      explanation: "Цена указана в советских рублях после денежной реформы 1961 года.",
      sourceName: "editorial",
      confidence: "editorial",
      isApproved: true,
      isTestData: false,
    },
    {
      category: "price",
      countryCode: "RU",
      yearFrom: 1960,
      yearTo: 1969,
      title: "Молоко",
      description: "Средняя розничная цена за литр.",
      value: 0.28,
      currency: "SUR",
      explanation: "Цена указана в советских рублях после денежной реформы 1961 года.",
      sourceName: "editorial",
      confidence: "editorial",
      isApproved: true,
      isTestData: false,
    },
    {
      category: "price",
      countryCode: "RU",
      yearFrom: 1960,
      yearTo: 1969,
      title: "Билет в кино",
      description: "Типичная стоимость дневного сеанса.",
      value: 0.25,
      currency: "SUR",
      explanation: "Цена зависела от кинотеатра и времени сеанса.",
      sourceName: "editorial",
      confidence: "editorial",
      isApproved: true,
      isTestData: false,
    },
    {
      category: "salary",
      countryCode: "RU",
      yearFrom: 1960,
      yearTo: 1969,
      title: "Средняя месячная зарплата",
      value: 80,
      currency: "SUR",
      explanation: "Ориентир по средней заработной плате в СССР в 1960-е годы.",
      sourceName: "editorial",
      confidence: "editorial",
      isApproved: true,
      isTestData: false,
    },
    {
      category: "music",
      countryCode: "RU",
      yearFrom: 1960,
      yearTo: 1969,
      title: "«Подмосковные вечера»",
      description: "Одна из самых узнаваемых советских песен эпохи.",
      sourceName: "editorial",
      confidence: "editorial",
      isApproved: true,
      isTestData: false,
    },
    {
      category: "music",
      countryCode: "RU",
      yearFrom: 1960,
      yearTo: 1969,
      title: "«Лучший город Земли»",
      description: "Песня Арно Бабаджаняна на слова Леонида Дербенёва.",
      sourceName: "editorial",
      confidence: "editorial",
      isApproved: true,
      isTestData: false,
    },
    {
      category: "culture",
      countryCode: "RU",
      yearFrom: 1960,
      yearTo: 1969,
      title: "Оттепель",
      description: "Период культурных изменений в советском обществе 1960-х.",
      sourceName: "editorial",
      confidence: "editorial",
      isApproved: true,
      isTestData: false,
    },
    {
      category: "price",
      countryCode: "RU",
      yearFrom: 1960,
      yearTo: 1969,
      title: "Тестовая цена",
      value: 999,
      currency: "SUR",
      sourceName: "editorial",
      confidence: "editorial",
      isApproved: false,
      isTestData: true,
    },
  ];

  for (const entry of entries) {
    const existing = await prisma.curatedEntry.findFirst({
      where: {
        category: entry.category,
        countryCode: entry.countryCode,
        yearFrom: entry.yearFrom,
        yearTo: entry.yearTo,
        title: entry.title,
      },
    });

    if (!existing) {
      await prisma.curatedEntry.create({ data: entry });
    }
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
