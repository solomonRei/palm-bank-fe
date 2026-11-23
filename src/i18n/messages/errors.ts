import { defineMessages } from '..'

export const errorPages = defineMessages({
  en: {
    back: 'Go back',
    home: 'Back to dashboard',
    401: { title: 'Unauthorized', text: 'Sign in with an account that has access to this page.' },
    403: { title: 'Access forbidden', text: 'Your user does not have the role needed to view this page.' },
    404: { title: 'Page not found', text: 'The page you are looking for does not exist or was moved.' },
    500: { title: 'Something went wrong', text: 'Sorry for the inconvenience. Please try again later.' },
    503: { title: 'Under maintenance', text: 'The console is not available right now. We will be back shortly.' },
  },
  ro: {
    back: 'Înapoi',
    home: 'La panou',
    401: { title: 'Neautorizat', text: 'Autentifică-te cu un cont care are acces la această pagină.' },
    403: { title: 'Acces interzis', text: 'Utilizatorul tău nu are rolul necesar pentru această pagină.' },
    404: { title: 'Pagina nu a fost găsită', text: 'Pagina căutată nu există sau a fost mutată.' },
    500: { title: 'Ceva n-a mers bine', text: 'Ne cerem scuze. Te rugăm să încerci mai târziu.' },
    503: { title: 'Lucrări de mentenanță', text: 'Consola nu este disponibilă acum. Revenim în curând.' },
  },
  ru: {
    back: 'Назад',
    home: 'На дашборд',
    401: { title: 'Требуется вход', text: 'Войдите под учётной записью с доступом к этой странице.' },
    403: { title: 'Доступ запрещён', text: 'У текущего пользователя нет роли для этой страницы.' },
    404: { title: 'Страница не найдена', text: 'Такой страницы нет или она была перемещена.' },
    500: { title: 'Что-то пошло не так', text: 'Приносим извинения. Попробуйте позже.' },
    503: { title: 'Технические работы', text: 'Консоль сейчас недоступна. Скоро вернёмся.' },
  },
})
