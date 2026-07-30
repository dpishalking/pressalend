import type { SourceFact } from "@/types/source-fact";
import { fetchWithRetry } from "@/lib/providers/http";

type SeedMovie = { title: string; overview: string };

const seedByDecade: Record<string, SeedMovie[]> = {
  "1950": [
    { title: "Летописцы эпохи", overview: "В 1950-е зрители ходили в кинотеатры на большие послевоенные картины и первые цветные ленты." },
  ],
  "1960": [
    { title: "Берегись автомобиля", overview: "Один из заметных советских фильмов 1960-х — кинокомедия Эльдара Рязанова." },
    { title: "Андрей Рублёв", overview: "Фильм Андрея Тарковского, вышедший в конце десятилетия и ставший символом авторского кино." },
  ],
  "1970": [
    { title: "Ирония судьбы, или С лёгким паром!", overview: "Новогодняя классика Эльдара Рязанова — фильм, который смотрели всей семьёй." },
    { title: "Семнадцать мгновений весны", overview: "Телефильм о Штирлице стал культурным событием десятилетия." },
  ],
  "1980": [
    { title: "Москва слезам не верит", overview: "Картина Владимира Меньшова — один из самых известных советских фильмов эпохи." },
    { title: "Гостья из будущего", overview: "Популярный советский фантастический фильм, который смотрели дети и взрослые." },
    { title: "Назад в будущее", overview: "Американский фантастический фильм, вышедший в середине 1980-х и ставший мировым хитом." },
  ],
  "1990": [
    { title: "Терминатор 2: Судный день", overview: "Один из заметных фильмов начала 1990-х — научно-фантастический боевик Джеймса Кэмерона." },
    { title: "Один дома", overview: "Семейная комедия, вышедшая на рубеже 1990-х и ставшая частью новогодней культуры." },
    { title: "Интердевочка", overview: "Советский фильм конца 1980-х — начала 1990-х, отразивший перемены эпохи." },
  ],
  "2000": [
    { title: "Брат", overview: "Российский фильм 1990-х, который оставался культурным ориентиром и в следующем десятилетии." },
    { title: "Властелин колец: Братство Кольца", overview: "Один из заметных фильмов начала 2000-х." },
  ],
};

function decadeKey(year: number): string {
  return String(Math.floor(year / 10) * 10);
}

function seedForYear(year: number): SeedMovie[] {
  const exact: Record<number, SeedMovie[]> = {
    1966: [{ title: "Берегись автомобиля", overview: "Советская кинокомедия Эльдара Рязанова, вышедшая в этом году." }],
    1977: [{ title: "Служебный роман", overview: "Комедия Эльдара Рязанова — один из заметных фильмов года." }],
    1980: [{ title: "Москва слезам не верит", overview: "Фильм Владимира Меньшова, получивший широкую известность." }],
    1990: [
      { title: "Один дома", overview: "Семейная комедия, вышедшая в 1990 году." },
      { title: "Крестный отец 3", overview: "Продолжение криминальной саги, вышедшее в 1990 году." },
    ],
    1991: [{ title: "Терминатор 2: Судный день", overview: "Научно-фантастический боевик Джеймса Кэмерона." }],
  };
  if (exact[year]?.length) return exact[year];
  return seedByDecade[decadeKey(year)] ?? [
    {
      title: `Кино ${year}-х`,
      overview: `В эти годы люди ходили в кинотеатры и обсуждали новые фильмы сезона. Точный список премьер для выбранной страны лучше уточнять по локальным источникам.`,
    },
  ];
}

function toFact(
  movie: { id?: number; title?: string; name?: string; overview?: string; release_date?: string },
  year: number,
): SourceFact {
  const title = movie.title ?? movie.name ?? "Кинопремьера";
  return {
    id: `movie-${movie.id ?? `${year}-${title}`}`,
    category: "movie",
    title,
    summary: movie.overview?.trim() || `Фильм, вышедший около ${year} года.`,
    exactness: "same_year",
    sourceName: movie.id ? "TMDB" : "Редакционная подборка",
    sourceUrl: movie.id ? `https://www.themoviedb.org/movie/${movie.id}` : undefined,
    eventDate: movie.release_date ?? `${year}-01-01`,
    confidence: movie.id ? "high" : "editorial",
  };
}

export async function getMoviesByYear(year: number, language = "ru-RU"): Promise<SourceFact[]> {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) return seedForYear(year).slice(0, 4).map((movie) => toFact(movie, year));
  try {
    const params = new URLSearchParams({
      api_key: apiKey,
      language,
      primary_release_year: String(year),
      sort_by: "popularity.desc",
      include_adult: "false",
      page: "1",
    });
    const response = await fetchWithRetry(`https://api.themoviedb.org/3/discover/movie?${params}`, {
      timeoutMs: 8_000,
      retries: 1,
    });
    if (!response.ok) return seedForYear(year).map((movie) => toFact(movie, year));
    const data = (await response.json()) as {
      results?: Array<{ id: number; title?: string; overview?: string; release_date?: string }>;
    };
    const movies = (data.results ?? [])
      .filter((movie) => movie.title && (movie.overview?.trim().length ?? 0) > 20)
      .slice(0, 5)
      .map((movie) => toFact(movie, year));
    return movies.length ? movies : seedForYear(year).map((movie) => toFact(movie, year));
  } catch {
    return seedForYear(year).map((movie) => toFact(movie, year));
  }
}

export { seedByDecade as seedMovies };
