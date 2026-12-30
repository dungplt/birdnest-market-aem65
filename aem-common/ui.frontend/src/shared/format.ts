/** A price in VND for 100 grams, the same in all languages: 1.200.000 ₫ / 100 g. */
export function formatPrice(pricePer100g: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(pricePer100g)} ₫ / 100 g`;
}

/** The day of an ISO time in Vietnam, written in the language of the page. */
export function formatDate(isoTime: string, language: string): string {
  return new Intl.DateTimeFormat(language.replace('_', '-'), {
    dateStyle: 'long',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date(isoTime));
}
