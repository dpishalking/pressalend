import type { SourceFact } from "@/types/source-fact";

const decadeMusic: Record<string, SourceFact[]> = {
  "1960": [
    {
      id: "music-1960s-1",
      category: "music",
      title: "Эстрада и бит 1960-х",
      summary: "Музыка, звучавшая в середине 1960-х: эстрада, бит и новые ритмы, которые слушали по радио и на пластинках.",
      exactness: "era",
      sourceName: "Редакционная подборка",
      confidence: "editorial",
    },
  ],
  "1970": [
    {
      id: "music-1970s-1",
      category: "music",
      title: "Популярная музыка 1970-х",
      summary: "В это десятилетие звучали эстрада, рок и песни, которые часто крутили по радио и на танцах.",
      exactness: "era",
      sourceName: "Редакционная подборка",
      confidence: "editorial",
    },
  ],
  "1980": [
    {
      id: "music-1980s-1",
      category: "music",
      title: "Музыка 1980-х",
      summary: "Музыка, звучавшая в 1980-е: синти-поп, рок и эстрадные хиты, которые задавали фон эпохи.",
      exactness: "era",
      sourceName: "Редакционная подборка",
      confidence: "editorial",
    },
  ],
  "1990": [
    {
      id: "music-1990s-1",
      category: "music",
      title: "Музыка начала 1990-х",
      summary: "На рубеже десятилетий звучали поп, рок и новые танцевальные жанры — один из символов музыкальной эпохи.",
      exactness: "era",
      sourceName: "Редакционная подборка",
      confidence: "editorial",
    },
  ],
  "2000": [
    {
      id: "music-2000s-1",
      category: "music",
      title: "Популярная музыка 2000-х",
      summary: "В это время широко звучали поп, хип-хоп и электронная музыка в радиоэфире и на телевидении.",
      exactness: "era",
      sourceName: "Редакционная подборка",
      confidence: "editorial",
    },
  ],
};

export function getDecadeMusicFallback(year: number): SourceFact[] {
  const key = String(Math.floor(year / 10) * 10);
  return decadeMusic[key] ?? [
    {
      id: `music-era-${key}`,
      category: "music",
      title: `Музыкальная атмосфера ${key}-х`,
      summary: `В это время люди слушали радио, пластинки и кассеты. Точные чарты страны зависят от локальных источников.`,
      exactness: "era",
      sourceName: "Редакционная подборка",
      confidence: "editorial",
    },
  ];
}
