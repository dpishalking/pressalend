export const shareCardFormats = [
  "birthday_day",
  "world_when_born",
  "main_discovery",
] as const;

export type ShareCardFormat = (typeof shareCardFormats)[number];

export type ShareCardCopy = {
  format: ShareCardFormat;
  kicker: string;
  title: string;
  detail: string;
  footer: string;
};

export function buildShareCardCopy(input: {
  format: ShareCardFormat;
  detail: string;
  includeName?: boolean;
  displayName?: string;
}): ShareCardCopy {
  const name = input.includeName && input.displayName ? input.displayName : null;
  const detail = input.detail.trim().slice(0, 160) || "Один подтверждённый факт из личного выпуска.";

  if (input.format === "birthday_day") {
    return {
      format: input.format,
      kicker: "Retro Pressa",
      title: "В день моего рождения произошло…",
      detail,
      footer: "Соберите свой первый выпуск →",
    };
  }

  if (input.format === "world_when_born") {
    return {
      format: input.format,
      kicker: "Первый выпуск жизни",
      title: name
        ? `Вот каким был мир, когда появился на свет ${name}`
        : "Вот каким был мир, когда родился мой близкий",
      detail,
      footer: "Создать выпуск на retropresa.ru",
    };
  }

  return {
    format: input.format,
    kicker: "Главное открытие",
    title: "Главное открытие этого выпуска",
    detail,
    footer: name ? `Выпуск для ${name}` : "Личный газетный выпуск",
  };
}
