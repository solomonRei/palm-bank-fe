import { defineMessages } from '..'

/** Processing time and business hours of money movement. */
export const settlement = defineMessages({
  en: {
    closedTitle: 'Outside business hours',
    closed: (hours: string, next: string) =>
      `Money moves on business days, ${hours} (EOD cutoff). You can create and submit the order now — it will be processed from ${next}.`,
    openNote: (closes: string) => `Business window open until ${closes} (EOD). Journals take a few seconds.`,
    waitingTitle: 'Waiting for business hours',
    waiting: (next: string) => `Received outside the business window. Processing starts ${next}; nothing has moved yet.`,
    processingTitle: 'Moving the money',
    processing: (s: number) => (s > 0 ? `About ${s} s left` : 'Finishing…'),
    expectedAt: (at: string) => `Expected ${at}`,
    awaiting: 'waiting for business hours',
  },
  ro: {
    closedTitle: 'În afara programului',
    closed: (hours: string, next: string) =>
      `Banii se mișcă în zilele lucrătoare, ${hours} (limita EOD). Poți crea și trimite ordinul acum — va fi procesat începând cu ${next}.`,
    openNote: (closes: string) => `Fereastra de procesare este deschisă până la ${closes} (EOD). Jurnalele durează câteva secunde.`,
    waitingTitle: 'Se așteaptă programul de lucru',
    waiting: (next: string) => `Primit în afara programului. Procesarea începe ${next}; nimic nu s-a mișcat încă.`,
    processingTitle: 'Se transferă',
    processing: (s: number) => (s > 0 ? `Încă aproximativ ${s} s` : 'Se finalizează…'),
    expectedAt: (at: string) => `Estimat ${at}`,
    awaiting: 'așteaptă programul de lucru',
  },
  ru: {
    closedTitle: 'Нерабочее время',
    closed: (hours: string, next: string) =>
      `Деньги двигаются по рабочим дням, ${hours} (cutoff — EOD). Ордер можно создать и отправить сейчас — он будет обработан с ${next}.`,
    openNote: (closes: string) => `Окно обработки открыто до ${closes} (EOD). Journal занимает несколько секунд.`,
    waitingTitle: 'Ждёт рабочего времени',
    waiting: (next: string) => `Получен вне рабочего окна. Обработка начнётся ${next}; пока ничего не списано.`,
    processingTitle: 'Перевод выполняется',
    processing: (s: number) => (s > 0 ? `Осталось около ${s} с` : 'Завершаем…'),
    expectedAt: (at: string) => `Ожидается ${at}`,
    awaiting: 'ждёт рабочего времени',
  },
})
