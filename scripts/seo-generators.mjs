function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const SALON_INFO = {
  name: 'Салон цветов «София»',
  legalName: 'ИП Обручников Дмитрий Владимирович',
  inn: '165115143005',
  ogrnip: '324169000033624',
  city: 'Нижнекамск',
  region: 'Республика Татарстан',
  streetAddress: 'проспект Шинников, д. 13В',
  postalCode: '423570',
  lat: 55.647041,
  lon: 51.817377,
  phoneDisplay: '+7 (917) 256-32-35',
  phoneRaw: '+79172563235',
  hours: 'Ежедневно с 08:00 до 21:00',
  maxUrl: 'https://max.ru/u/f9LHodD0cOKG3_iDtqDpdmSTjHzJbBZW3_A7Z5AqjsHJp3XnDn_JixYJu6c',
  yandexMapsUrl: 'https://yandex.ru/maps/org/sofiya/105599949171',
  vkUrl: 'https://vk.com/sweetsofi_shariki_buketiki',
  instagramUrl: 'https://www.instagram.com/sofia_buket_nk/',
};

export const DELIVERY_ZONES = [
  {
    zone: 'Центр и жилые микрорайоны Нижнекамска',
    areas: 'пр. Шинников, пр. Мира, пр. Строителей, ул. Сююмбике, пр. Химиков',
    price: 0,
    time: '30-60 минут',
  },
  {
    zone: 'Пригородные посёлки',
    areas: 'Красный Ключ, Большое и Нижнее Афанасово, Дмитриевка, Ильинка',
    price: 400,
    time: '45-75 минут',
  },
  {
    zone: 'Промзона и предприятия',
    areas: 'БСИ, ТАНЕКО, НКНХ, ТАИФ-НК (к точному часу)',
    price: 400,
    time: '60-90 минут',
  },
];

export const FAQ_HOME = [
  {
    q: 'Сколько стоит доставка цветов по Нижнекамску?',
    a: 'Доставка по городу (пр. Шинников, Мира, Строителей, Сююмбике, Химиков) бесплатная (0 ₽) за 30-60 минут. Доставка в пригородные посёлки (Красный Ключ, Большое и Нижнее Афанасово, Дмитриевка, Ильинка) за 45-75 минут и в промзону (БСИ, ТАНЕКО, НКНХ, ТАИФ-НК) стоит 400 ₽.',
  },
  {
    q: 'Как быстро вы привозите букет?',
    a: 'Стандартная доставка готового букета по Нижнекамску занимает от 30 до 60 минут после подтверждения заказа. Можно выбрать удобный временной интервал или доставку в подарок.',
  },
  {
    q: 'Вы отправляете фото готового букета до выезда курьера?',
    a: 'Да. Перед передачей заказа курьеру флорист отправляет реальное фото собранного букета в мессенджер MAX.',
  },
  {
    q: 'Как можно оплатить заказ?',
    a: 'Онлайн через ЮKassa (банковские карты МИР, Visa, Mastercard, СБП, SberPay, T-Pay) с электронным чеком по 54-ФЗ, наличными при получении или по безналичному расчёту для юрлиц.',
  },
];

export const FAQ_DELIVERY = [
  {
    q: 'Какой график работы доставки?',
    a: 'Салон и курьерская доставка работают ежедневно с 08:00 до 21:00 без выходных.',
  },
  {
    q: 'Можно ли оформить доставку-сюрприз без звонка получателю или уточнить адрес?',
    a: 'Да. При оформлении заказа в корзине доступны опции «Отправляю в подарок»: можно попросить не звонить получателю заранее, доставить анонимно или уточнить адрес доставки у получателя по телефону.',
  },
  {
    q: 'Как цветы переносят дорогу зимой и в жару?',
    a: 'Каждый букет доставляется в вертикальном аквабоксе с водой, а в холодное время года дополнительно упаковывается в защитный термоконверт. К букету бесплатно прикладывается подкормка Chrysal.',
  },
  {
    q: 'Есть ли самовывоз из салона?',
    a: 'Да, бесплатный самовывоз доступен ежедневно с 08:00 до 21:00 по адресу: г. Нижнекамск, пр. Шинников, д. 13В.',
  },
];

export const FAQ_GENERAL = [
  {
    q: 'Как быстро вы доставляете цветы по Нижнекамску?',
    a: 'Стандартное время доставки готового букета по Нижнекамску составляет от 30 до 60 минут с момента подтверждения заказа.',
  },
  {
    q: 'Присылаете ли вы фото букета до отправки?',
    a: 'Да, обязательно. Мы отправляем детальные фотографии собранной композиции в MAX перед передачей курьеру, чтобы вы могли оценить результат.',
  },
  {
    q: 'Что входит в стоимость букета?',
    a: 'В каждый заказ входит авторская флористическая сборка, защитная упаковка, бесплатная мини-открытка по запросу, пакетик подкормки Chrysal и фотоотчёт в MAX перед выездом курьера.',
  },
  {
    q: 'Сколько стоят букеты в салоне «София»?',
    a: 'Ассортимент включает как доступные комплименты и цветы поштучно, так и объёмные авторские букеты, коробки и корзины. Актуальные цены всегда указаны в каталоге на сайте.',
  },
];

export const BLOG_ARTICLES = [
  {
    slug: 'kak-prodlit-zhizn-buketu',
    title: 'Как продлить жизнь букету в вазе: инструкция флористов «Софии»',
    abstract:
      'Чтобы срезанные цветы стояли в вазе 10-14 дней, обновите косой срез стебля на 1-2 см, уберите листья ниже уровня воды, используйте подкормку Chrysal и меняйте воду каждые два дня. Держите вазу вдали от батарей, прямого солнца и фруктов.',
    datePublished: '2026-11-20',
    dateModified: '2026-12-25',
    readTime: '4 мин',
    relatedLinks: [
      { label: 'Розы в Нижнекамске', href: '/rozy/' },
      { label: 'Хризантемы (стойкость 14-21 день)', href: '/hrizantemy/' },
      { label: 'Монобукеты', href: '/monobukety/' },
    ],
    table: [
      ['Вид цветов', 'Температура воды', 'Частота замены', 'Средняя стойкость'],
      ['Эквадорские и кустовые розы', 'Прохладная (10-15 °C)', 'Каждые 2 дня', '10-14 дней'],
      ['Хризантемы (кустовые/одноголовые)', 'Чистая комнатная', 'Раз в 2-3 дня', '14-21 день'],
      ['Пионы', 'Прохладная', 'Каждые 1-2 дня', '5-8 дней'],
      ['Композиции в коробке/корзине', 'Полив губки 50-100 мл', 'Раз в 1-2 дня', '7-14 дней'],
    ],
    checklist: [
      'Сразу после получения снимите транспортировочную плёнку (дизайнерскую можно оставить).',
      'Острым ножом или секатором сделайте косой срез под углом 45 градусов.',
      'Удалите листья, которые окажутся под водой, чтобы не началось цветение бактерий.',
      'Растворите пакетик подкормки Chrysal (идёт в подарок к каждому букету салона «София»).',
      'Поставьте вазу в прохладное место без сквозняков и не рядом с яблоками или бананами.',
    ],
  },
  {
    slug: 'kak-vybrat-buket-na-den-rozhdeniya',
    title: 'Как выбрать букет на день рождения: по возрасту, стилю и бюджету',
    abstract:
      'Для подруги или девушки подойдут воздушные пионовидные розы и авторские сеты в пастельной палитре; для мамы и юбилея выбирают стойкие хризантемы, гортензии или статусные корзины; для делового поздравления лучше лаконичный монобукет в спокойной упаковке.',
    datePublished: '2026-12-01',
    dateModified: '2026-12-25',
    readTime: '5 мин',
    relatedLinks: [
      { label: 'Букеты на день рождения', href: '/na-den-rozhdeniya/' },
      { label: 'Авторские букеты', href: '/avtorskie-bukety/' },
      { label: 'Цветы в шляпной коробке', href: '/cvety-v-korobke/' },
    ],
    table: [
      ['Кому подарок', 'Удачный формат', 'Рекомендуемые цветы'],
      ['Девушке / жене', 'Букет или шляпная коробка', 'Розы Red Naomi, пионовидные розы, пионы'],
      ['Маме / бабушке', 'Пышный букет или корзина', 'Хризантемы, кустовые розы, альстромерии'],
      ['Коллеге / руководителю', 'Лаконичный монобукет или коробка', 'Спокойные кремовые, белые, бордовые тона'],
      ['В ресторан / офис', 'Коробка или корзина на оазисе', 'Не требует вазы при вручении'],
    ],
    checklist: [
      'Уточните, будет ли у получателя ваза под рукой (если нет, выбирайте коробку или корзину).',
      'Подумайте о резких ароматах (для аллергиков и офиса лучше хризантемы или розы без сильного запаха).',
      'Добавьте бесплатную мини-открытку с парой тёплых слов в корзине при оформлении.',
      'Если дарите на расстоянии, включите в корзине опцию «Отправляю в подарок» с уточнением адреса у получателя.',
    ],
  },
  {
    slug: 'dostavka-cvetov-nizhnekamsk-kak-rabotaet',
    title: 'Как работает доставка цветов в Нижнекамске зимой и летом',
    abstract:
      'В салоне «София» доставка по Нижнекамску бесплатная (0 ₽) и занимает 30-60 минут. Цветы едут в вертикальных аквабоксах с водой, а зимой дополнительно защищаются утеплителем; перед выездом курьера покупатель получает фото букета в MAX.',
    datePublished: '2026-12-10',
    dateModified: '2026-12-25',
    readTime: '3 мин',
    relatedLinks: [
      { label: 'Условия доставки и районы', href: '/dostavka/' },
      { label: 'Оплата, гарантия и возврат', href: '/vozvrat/' },
      { label: 'Контакты салона на Шинников, 13В', href: '/kontakty/' },
    ],
    table: [
      ['Зона доставки', 'Срок', 'Стоимость'],
      ['Нижнекамск (Шинников, Мира, Строителей, Сююмбике, Химиков)', '30-60 минут', '0 ₽'],
      ['Красный Ключ, Б. и Н. Афанасово', '60-90 минут', '400 ₽'],
      ['БСИ, ТАНЕКО, НКНХ, ТАИФ-НК', '60-90 минут (к часу)', '400 ₽'],
    ],
    checklist: [
      'Оформите заказ на сайте или напишите флористу в MAX по фото.',
      'Получите снимок готового букета до выезда курьера.',
      'Оплатите онлайн (МИР, СБП, SberPay, T-Pay, чек 54-ФЗ) или наличными при получении.',
      'При морозе не вынимайте цветы из утеплителя первые 10-15 минут после заноса в тепло.',
    ],
  },
];

export const BLOG_TOPIC_PLAN = [
  'Что делать с букетом в первый час после доставки зимой в Татарстане',
  '11, 25, 51 или 101 роза: какой размер букета выбрать под бюджет и повод',
  'Розы Эквадор vs Кения vs кустовые: отличия в бутоне, аромате и стойкости',
  'Какие цветы не пахнут резко и подходят в офис, роддом и для аллергиков',
  'Шляпная коробка, корзина или букет в плёнке: что удобнее дарить в ресторане',
  'Как выбрать букет на свадьбу в Нижнекамске: сроки предзаказа и стойкие сорта',
  'Какие цветы подарить маме на юбилей: подборка стойких композиций',
  'Новогодние композиции из живой ели нобилис: как ухаживать, чтобы не осыпались',
  'Как выбрать цветы на 8 Марта и 14 Февраля заранее без спешки',
  'Букет на 1 сентября: компактные и лёгкие варианты для школьника',
  'Как организовать анонимный сюрприз-доставку цветов по Нижнекамску',
  'Корпоративные букеты и оплата по безналу для компаний Нижнекамска (НКНХ, ТАНЕКО, БСИ)',
];

function summarizeCatalog(bouquets) {
  const byCategory = new Map();
  let minPrice = Infinity;
  let maxPrice = 0;
  let inStockCount = 0;

  for (const b of bouquets) {
    const price = Number(b.price) || 0;
    if (price > 0) {
      if (price < minPrice) minPrice = price;
      if (price > maxPrice) maxPrice = price;
    }
    if (b.inStock) inStockCount++;
    const cat = String(b.category || 'Другое').trim();
    if (!byCategory.has(cat)) {
      byCategory.set(cat, { count: 0, inStock: 0, min: Infinity, max: 0 });
    }
    const stat = byCategory.get(cat);
    stat.count++;
    if (b.inStock) stat.inStock++;
    if (price > 0) {
      if (price < stat.min) stat.min = price;
      if (price > stat.max) stat.max = price;
    }
  }

  return {
    total: bouquets.length,
    inStockCount,
    minPrice: Number.isFinite(minPrice) ? minPrice : 0,
    maxPrice,
    categories: Array.from(byCategory.entries()).map(([name, s]) => ({
      name,
      count: s.count,
      inStock: s.inStock,
      min: Number.isFinite(s.min) ? s.min : 0,
      max: s.max,
    })),
  };
}

export function generateLlmsTxt(routes, bouquets, canonicalBase) {
  const stats = summarizeCatalog(bouquets);
  const catLines = stats.categories
    .map(
      (c) =>
        `- ${c.name}: ${c.count} поз. (в наличии ${c.inStock}), цены от ${c.min.toLocaleString('ru-RU')} до ${c.max.toLocaleString('ru-RU')} ₽`
    )
    .join('\n');

  const keyRoutes = routes
    .filter((r) => !['/privacy/', '/offer/'].includes(r.path))
    .map((r) => `- [${r.breadcrumbLabel}](${canonicalBase}${r.path}): ${r.description}`)
    .join('\n');

  return `# ${SALON_INFO.name} (Нижнекамск)

> Локальный салон цветов и быстрая курьерская доставка свежих букетов по Нижнекамску от 30 минут. Реальное фото готового букета в MAX до выезда курьера.

## Основные сведения (NAP)
- Название: ${SALON_INFO.name} (${SALON_INFO.legalName})
- ИНН / ОГРНИП: ${SALON_INFO.inn} / ${SALON_INFO.ogrnip}
- Адрес: ${SALON_INFO.postalCode}, ${SALON_INFO.region}, г. ${SALON_INFO.city}, ${SALON_INFO.streetAddress}
- Координаты: ${SALON_INFO.lat}, ${SALON_INFO.lon}
- Телефон: ${SALON_INFO.phoneDisplay}
- График работы: ${SALON_INFO.hours}
- Официальный сайт: https://цветы-софия.рф (${canonicalBase}/)
- Мессенджер MAX: ${SALON_INFO.maxUrl}
- Яндекс Карты: ${SALON_INFO.yandexMapsUrl}
- ВКонтакте: ${SALON_INFO.vkUrl}
- Instagram: ${SALON_INFO.instagramUrl}

## Доставка и оплата
- Нижнекамск (пр. Шинников, Мира, Строителей, Сююмбике, Химиков): **0 ₽ (бесплатно)**, 30-60 минут.
- Пригород (Красный Ключ, Б. и Н. Афанасово, Дмитриевка, Ильинка): **400 ₽**, 45-75 минут.
- Промзона (БСИ, ТАНЕКО, НКНХ, ТАИФ-НК): **400 ₽**, к точному часу.
- Новогодние заказы (30-31 декабря): рекомендуется предзаказ заранее; праздничный график 31.12-01.01 уточняется у флориста по телефону ${SALON_INFO.phoneDisplay} или в MAX.
- Самовывоз: бесплатно с пр. Шинников, 13В.
- Оплата: онлайн через ЮKassa (МИР, Visa, Mastercard, СБП, SberPay, T-Pay) с чеком по 54-ФЗ, наличными при получении, безнал для юрлиц.
- Опции подарка: анонимная доставка, без звонка получателю, уточнение адреса у получателя, бесплатная мини-открытка.

## Актуальный каталог (${stats.total} товаров, ${stats.minPrice.toLocaleString('ru-RU')} - ${stats.maxPrice.toLocaleString('ru-RU')} ₽)
${catLines}

## Ключевые разделы
${keyRoutes}

## Дополнительные машиночитаемые ресурсы
- Полная версия для LLM: ${canonicalBase}/llms-full.txt
- Карта сайта: ${canonicalBase}/sitemap.xml
- YML-фид (Яндекс Товары): ${canonicalBase}/yml.xml
- RSS-лента блога: ${canonicalBase}/rss.xml
- Политика ИИ-краулинга: ${canonicalBase}/.well-known/ai.txt
`;
}

export function generateLlmsFullTxt(routes, bouquets, canonicalBase) {
  const base = generateLlmsTxt(routes, bouquets, canonicalBase);
  const productLines = bouquets
    .filter((b) => b.price > 0)
    .map(
      (b) =>
        `- ${b.title} | ${b.category} | ${b.price} ₽ | ${b.inStock ? 'В наличии' : 'Под заказ'}`
    )
    .join('\n');

  const allFaq = [...FAQ_HOME, ...FAQ_DELIVERY, ...FAQ_GENERAL]
    .map((f) => `### ${f.q}\n${f.a}`)
    .join('\n\n');

  const articles = BLOG_ARTICLES.map(
    (a) =>
      `### ${a.title}\nКоротко: ${a.abstract}\nДата публикации: ${a.datePublished}\nЧек-лист:\n${a.checklist.map((c) => `- ${c}`).join('\n')}`
  ).join('\n\n');

  return `${base}

## Часто задаваемые вопросы (FAQ)
${allFaq}

## Статьи блога (GEO-формат)
${articles}

## Полный перечень позиций каталога
${productLines}
`;
}

export function generateSitemapXml(routes, canonicalBase) {
  const today = new Date().toISOString().slice(0, 10);
  const items = routes.map((r) => {
    let priority = '0.7';
    let changefreq = 'weekly';
    if (r.path === '/') {
      priority = '1.0';
      changefreq = 'daily';
    } else if (r.pageType === 'category') {
      priority = '0.9';
      changefreq = 'daily';
    } else if (r.pageType === 'occasion') {
      priority = '0.8';
      changefreq = 'weekly';
    } else if (['/privacy/', '/offer/', '/soglasie/'].includes(r.path)) {
      priority = '0.3';
      changefreq = 'yearly';
    } else if (['/dostavka/', '/kontakty/', '/otzyvy/', '/faq/', '/blog/', '/vozvrat/'].includes(r.path)) {
      priority = '0.8';
      changefreq = 'weekly';
    }
    return `  <url>
    <loc>${escapeXml(canonicalBase + r.path)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${items.join('\n')}
</urlset>
`;
}

export function generateRssXml(canonicalBase) {
  const items = BLOG_ARTICLES.map((a) => {
    const pubDate = new Date(`${a.datePublished}T09:00:00+03:00`).toUTCString();
    const link = `${canonicalBase}/blog/#${a.slug}`;
    return `    <item>
      <title>${escapeXml(a.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${escapeXml(pubDate)}</pubDate>
      <description>${escapeXml(a.abstract)}</description>
    </item>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${SALON_INFO.name} — блог о цветах в Нижнекамске`)}</title>
    <link>${escapeXml(`${canonicalBase}/blog/`)}</link>
    <description>Практические советы флористов по выбору, доставке и уходу за живыми цветами в Нижнекамске.</description>
    <language>ru</language>
    <atom:link href="${escapeXml(`${canonicalBase}/rss.xml`)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}

export function generateYmlXml(bouquets, canonicalBase) {
  const dateStr = new Date().toISOString().replace('T', ' ').slice(0, 16);
  const categoryIds = new Map();
  let nextCatId = 1;
  for (const b of bouquets) {
    const cat = String(b.category || 'Букеты').trim();
    if (!categoryIds.has(cat)) {
      categoryIds.set(cat, nextCatId++);
    }
  }

  const categoriesXml = Array.from(categoryIds.entries())
    .map(([name, id]) => `      <category id="${id}">${escapeXml(name)}</category>`)
    .join('\n');

  const offersXml = bouquets
    .filter((b) => Number(b.price) > 0 && b.title)
    .map((b) => {
      const cat = String(b.category || 'Букеты').trim();
      const catId = categoryIds.get(cat) || 1;
      const offerId = String(b.id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || String(catId);
      const imageUrl =
        typeof b.image === 'string' && b.image.startsWith('http')
          ? b.image
          : `${canonicalBase}${b.image || '/bouquet-1.jpg'}`;
      const desc = String(b.description || `${b.title}. Доставка по Нижнекамску от 30 минут, фото в MAX.`).slice(0, 3000);
      const oldPriceXml =
        Number(b.oldPrice) > Number(b.price) ? `\n        <oldprice>${Math.round(Number(b.oldPrice))}</oldprice>` : '';

      return `      <offer id="${escapeXml(offerId)}" available="${b.inStock ? 'true' : 'false'}">
        <url>${escapeXml(`${canonicalBase}/#product-${b.id}`)}</url>
        <price>${Math.round(Number(b.price))}</price>${oldPriceXml}
        <currencyId>RUR</currencyId>
        <categoryId>${catId}</categoryId>
        <picture>${escapeXml(imageUrl)}</picture>
        <delivery>true</delivery>
        <pickup>true</pickup>
        <name>${escapeXml(String(b.title).trim())}</name>
        <description>${escapeXml(desc)}</description>
      </offer>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<yml_catalog date="${dateStr}">
  <shop>
    <name>${escapeXml(SALON_INFO.name)}</name>
    <company>${escapeXml(SALON_INFO.legalName)}</company>
    <url>${escapeXml(`${canonicalBase}/`)}</url>
    <currencies>
      <currency id="RUR" rate="1"/>
    </currencies>
    <categories>
${categoriesXml}
    </categories>
    <delivery-options>
      <option cost="0" days="0" order-before="20"/>
    </delivery-options>
    <offers>
${offersXml}
    </offers>
  </shop>
</yml_catalog>
`;
}
