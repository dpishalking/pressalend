export const ru = {
  "common.continue": "Продолжить",
  "common.back": "Назад",
  "common.submit": "Отправить",
  "common.loading": "Загрузка...",
  "common.required": "Обязательное поле",
  "story.title": "Создайте личный выпуск",
  "story.recipientName": "Имя получателя",
  "story.birthDate": "Дата рождения",
  "story.city": "Город",
  "story.country": "Страна",
  "story.relationship": "Кем вам приходится получатель",
  "story.occasion": "Повод",
  "story.reaction": "Какое впечатление хотите оставить",
  "lead.title": "Оставьте контакты",
  "lead.consent": "Я согласен на обработку персональных данных",
  "gift.title": "Заказать подарок",
  "admin.login": "Вход для администратора",
  "error.generic": "Что-то пошло не так. Попробуйте ещё раз.",
  "error.requiredConsent": "Нужно согласие на обработку персональных данных.",
} as const;

export type TranslationKey = keyof typeof ru;
