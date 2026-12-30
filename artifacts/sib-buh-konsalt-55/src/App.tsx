import { type FormEvent, type ReactNode, useEffect, useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  getGetAccountingConfigQueryKey,
  useGetAccountingConfig,
  useSendAccountingLead,
} from '@workspace/api-client-react';
import type { AccountingLeadInput } from '@workspace/api-client-react';
import {
  ArrowDownRight,
  ArrowRight,
  BadgeCheck,
  BookOpenCheck,
  Calculator,
  Check,
  Clock3,
  FileCheck2,
  FileSearch,
  Landmark,
  Mail,
  Menu,
  Phone,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  Link,
  Route,
  Switch,
  useLocation,
  Router as WouterRouter,
} from 'wouter';

const queryClient = new QueryClient();

type LegalForm = 'ИП' | 'ООО';
type TaxRegime = 'USN_6' | 'USN_15' | 'OSNO' | 'USN_VAT';
type PageProps = { config?: { phone: string | null; email: string | null; maxUrl: string | null; address: string | null; officeHours: string | null } | null; configLoading?: boolean; configError?: boolean };

const navItems = [
  { href: '/', label: 'Главная' },
  { href: '/services', label: 'Услуги' },
  { href: '/cases', label: 'Примеры' },
  { href: '/about', label: 'О нас' },
  { href: '/contacts', label: 'Контакты' },
];

function Metadata({ title, description }: { title: string; description: string }) {
  useEffect(() => {
    document.title = title;
    let descriptionTag = document.querySelector('meta[name="description"]');
    if (!descriptionTag) {
      descriptionTag = document.createElement('meta');
      descriptionTag.setAttribute('name', 'description');
      document.head.appendChild(descriptionTag);
    }
    descriptionTag.setAttribute('content', description);
    const meta = (property: string, content: string) => {
      let tag = document.querySelector(`meta[property="${property}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('property', property);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };
    meta('og:title', title);
    meta('og:description', description);
    meta('og:type', 'website');
  }, [title, description]);
  return null;
}

function Shell({ children, config, configLoading, configError }: PageProps & { children: ReactNode }) {
  const [location] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const configuredPhone = config?.phone?.trim();
  return (
    <div className="page-shell">
      <div className="demo-ribbon" role="note">ДЕМО-САЙТ · демонстрационные материалы, не оферта</div>
      <header className="site-header">
        <div className="header-inner">
          <Link href="/" className="brand" data-testid="link-home-brand" onClick={() => setMenuOpen(false)}>
            <span className="brand-mark" aria-hidden="true">СБ</span>
            <span><span className="brand-title">СибБухКонсалт 55</span><span className="brand-sub">БУХГАЛТЕРИЯ · ОМСК</span></span>
            <span className="demo-badge">ДЕМО</span>
          </Link>
          <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Основная навигация">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href} className={location === item.href ? 'active' : ''} data-testid={`link-nav-${item.href === '/' ? 'home' : item.href.slice(1)}`} onClick={() => setMenuOpen(false)}>{item.label}</Link>
            ))}
          </nav>
          <Link href="/contacts" className="header-cta" data-testid="link-header-audit">Запросить экспресс-аудит <ArrowRight size={15} /></Link>
          <button className="mobile-menu" type="button" aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'} aria-expanded={menuOpen} data-testid="button-mobile-menu" onClick={() => setMenuOpen((open) => !open)}>
            {menuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </header>
      <main className="main-content">{children}</main>
      <footer className="site-footer">
        <div className="container">
          <div className="footer-main">
            <div className="footer-brand">
              <Link href="/" className="brand" data-testid="link-footer-brand"><span className="brand-mark" aria-hidden="true">СБ</span><span><span className="brand-title">СибБухКонсалт 55</span><span className="brand-sub">ОМСК · ДЕМО-ПРЕЗЕНТАЦИЯ</span></span></Link>
              <p className="footer-copy">Информационная демонстрация сайта бухгалтерского сопровождения. Контент требует подтверждения перед публикацией.</p>
            </div>
            <nav className="footer-nav" aria-label="Навигация в подвале">
              {navItems.map((item) => <Link href={item.href} key={`foot-${item.href}`} data-testid={`link-footer-${item.href === '/' ? 'home' : item.href.slice(1)}`}>{item.label}</Link>)}
            </nav>
          </div>
          <div className="footer-bottom">
            <span>© СибБухКонсалт 55 · демонстрационный макет</span>
            <span className="footer-disclaimer">Все тарифы, примеры, команда, гарантии и результаты на этом сайте имеют исключительно демонстрационный характер и не являются подтверждёнными фактами.</span>
          </div>
        </div>
      </footer>
      {configError && <div className="config-note" role="status">Контактные данные пока не настроены. Используем только подтверждённые значения из конфигурации.</div>}
      {configLoading && <span className="sr-only" data-testid="status-config-loading">Загружаем публичные контакты</span>}
      {configuredPhone && <span className="sr-only" data-testid="text-config-phone">{configuredPhone}</span>}
    </div>
  );
}

function PageIntro({ eyebrow, title, description, note }: { eyebrow: string; title: string; description: string; note?: string }) {
  return <section className="page-intro"><div className="container page-intro-inner"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{note && <div className="intro-note"><span className="demo-badge">ДЕМО</span><div style={{ marginTop: 10 }}>{note}</div></div>}</div></section>;
}

function DemoLabel({ children = 'ДЕМО' }: { children?: ReactNode }) {
  return <span className="demo-badge">{children}</span>;
}

function ContactValue({ label, value, kind }: { label: string; value: string | null | undefined; kind: 'phone' | 'email' | 'max' | 'address' | 'hours' }) {
  if (!value?.trim()) return null;
  const Icon = kind === 'phone' ? Phone : kind === 'email' ? Mail : kind === 'hours' ? Clock3 : kind === 'address' ? Landmark : ArrowRight;
  const href = kind === 'phone' ? `tel:${value}` : kind === 'email' ? `mailto:${value}` : kind === 'max' ? value : undefined;
  return <div className="contact-item"><Icon size={17} /><div><small>{label}</small>{href ? <a href={href} target={kind === 'max' ? '_blank' : undefined} rel={kind === 'max' ? 'noreferrer' : undefined} data-testid={`link-config-${kind}`}>{value}</a> : <span data-testid={`text-config-${kind}`}>{value}</span>}</div></div>;
}

const basePrices: Record<LegalForm, Record<TaxRegime, number>> = {
  ИП: { USN_6: 3900, USN_15: 5900, OSNO: 9900, USN_VAT: 7900 },
  ООО: { USN_6: 6900, USN_15: 7900, OSNO: 12900, USN_VAT: 10900 },
};
const regimes: { value: TaxRegime; label: string }[] = [
  { value: 'USN_6', label: 'УСН · доходы 6%' },
  { value: 'USN_15', label: 'УСН · доходы минус расходы' },
  { value: 'OSNO', label: 'ОСНО' },
  { value: 'USN_VAT', label: 'УСН с НДС' },
];
const formatRub = (number: number) => new Intl.NumberFormat('ru-RU').format(number);
function calculate(form: LegalForm, regime: TaxRegime, employees: number, docs: number, marketplace: boolean) {
  const docsFee = docs <= 20 ? 0 : docs <= 60 ? 1500 : docs <= 150 ? 3500 : 6500;
  return { base: basePrices[form][regime], employeeFee: employees * 700, docsFee, marketplaceFee: marketplace ? 4000 : 0, total: basePrices[form][regime] + employees * 700 + docsFee + (marketplace ? 4000 : 0) };
}

function LeadStatus({ error, success }: { error: unknown; success: boolean }) {
  if (success) return <div className="form-success" role="status" data-testid="status-lead-success">Запрос отправлен. Спасибо — команда свяжется с вами по указанному контакту после обработки заявки.</div>;
  if (error) {
    const message = typeof error === 'object' && error && 'message' in error ? String(error.message) : 'Не удалось отправить запрос. Попробуйте ещё раз.';
    return <div className="form-error" role="alert" data-testid="status-lead-error">{message}</div>;
  }
  return null;
}

function CalculatorForm() {
  const [legalForm, setLegalForm] = useState<LegalForm>('ИП');
  const [taxRegime, setTaxRegime] = useState<TaxRegime>('USN_6');
  const [employees, setEmployees] = useState(0);
  const [monthlyDocuments, setMonthlyDocuments] = useState(20);
  const [marketplaceSeller, setMarketplaceSeller] = useState(false);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [validation, setValidation] = useState('');
  const lead = useSendAccountingLead();
  const amount = useMemo(() => calculate(legalForm, taxRegime, employees, monthlyDocuments, marketplaceSeller), [legalForm, taxRegime, employees, monthlyDocuments, marketplaceSeller]);
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidation('');
    if (!contact.trim() || contact.trim().length < 3) { setValidation('Укажите телефон, email или другой способ связи (не менее 3 символов).'); return; }
    if (!consent) { setValidation('Чтобы отправить заявку, подтвердите согласие на обработку персональных данных.'); return; }
    if (employees > 200 || monthlyDocuments > 5000) { setValidation('Проверьте значения: максимум 200 сотрудников и 5 000 документов в месяц.'); return; }
    const data: AccountingLeadInput = {
      kind: 'calculator', name: name.trim() || undefined, contact: contact.trim(),
      message: 'Заявка с калькулятора. Расчёт ориентировочный, демонстрационный и не является офертой.',
      legalForm, taxRegime, employees, monthlyDocuments, marketplaceSeller,
      monthlyEstimateRub: amount.total, consent: true, website,
    };
    lead.mutate({ data });
  };
  return (
    <div className="calculator-wrap" id="calculator">
      <form className="calc-form" onSubmit={onSubmit} noValidate data-testid="form-calculator-lead">
        <div className="eyebrow" style={{ color: '#e9a243' }}>Быстрый расчёт · ДЕМО</div>
        <h2 className="calc-title">Сколько стоит спокойный учёт?</h2>
        <p className="calc-hint">Настройте параметры бизнеса — калькулятор покажет демонстрационную оценку в месяц.</p>
        <div className="calc-grid">
          <div className="field"><label htmlFor="legal-form">Форма бизнеса</label><select id="legal-form" data-testid="select-legal-form" value={legalForm} onChange={(event) => setLegalForm(event.target.value as LegalForm)}><option value="ИП">ИП</option><option value="ООО">ООО</option></select></div>
          <div className="field"><label htmlFor="tax-regime">Налоговый режим</label><select id="tax-regime" data-testid="select-tax-regime" value={taxRegime} onChange={(event) => setTaxRegime(event.target.value as TaxRegime)}>{regimes.map((regime) => <option value={regime.value} key={regime.value}>{regime.label}</option>)}</select></div>
          <div className="field"><label htmlFor="employees">Сотрудники</label><input id="employees" type="number" min="0" max="200" value={employees} data-testid="input-employees" onChange={(event) => setEmployees(Math.max(0, Math.min(200, Number(event.target.value) || 0)))} /></div>
          <div className="field"><label htmlFor="monthly-documents">Документов в месяц</label><input id="monthly-documents" type="number" min="0" max="5000" value={monthlyDocuments} data-testid="input-monthly-documents" onChange={(event) => setMonthlyDocuments(Math.max(0, Math.min(5000, Number(event.target.value) || 0)))} /></div>
          <label className="toggle-line" style={{ gridColumn: '1 / -1' }}><input type="checkbox" checked={marketplaceSeller} data-testid="checkbox-marketplace-seller" onChange={(event) => setMarketplaceSeller(event.target.checked)} />Продаю на Wildberries или Ozon</label>
        </div>
        <div className="lead-form">
          <div className="field"><label htmlFor="calc-name">Как к вам обращаться</label><input id="calc-name" value={name} maxLength={120} placeholder="Имя — необязательно" data-testid="input-calculator-name" onChange={(event) => setName(event.target.value)} /></div>
          <div className="field"><label htmlFor="calc-contact">Телефон или email для связи *</label><input id="calc-contact" required value={contact} maxLength={250} placeholder="Укажите удобный контакт" data-testid="input-calculator-contact" onChange={(event) => setContact(event.target.value)} /></div>
          <label className="checkline"><input type="checkbox" checked={consent} data-testid="checkbox-calculator-consent" onChange={(event) => setConsent(event.target.checked)} />Согласен(на) на обработку персональных данных для ответа на заявку. *</label>
          <input className="honeypot" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={(event) => setWebsite(event.target.value)} data-testid="input-calculator-website" />
          {validation && <div className="form-error" role="alert" data-testid="status-calculator-validation">{validation}</div>}
          <LeadStatus error={lead.error} success={lead.isSuccess} />
          <button type="submit" className="btn-primary" disabled={lead.isPending} data-testid="button-submit-calculator">{lead.isPending ? 'Отправляем запрос…' : <>Получить расчёт и консультацию <ArrowRight size={15} /></>}</button>
        </div>
      </form>
      <aside className="calc-aside" aria-live="polite">
        <div><div className="calc-total-label">Оценка в месяц · демо</div><div className="calc-total tabular" data-testid="text-calculator-estimate">{formatRub(amount.total)} ₽</div><div className="calc-unit">ориентир по выбранным параметрам</div>
          <div className="calc-breakdown">
            <div><span>Базовый пакет · {legalForm}</span><b>{formatRub(amount.base)} ₽</b></div>
            <div><span>Сотрудники · {employees} × 700 ₽</span><b>{formatRub(amount.employeeFee)} ₽</b></div>
            <div><span>Документы · {monthlyDocuments}/мес.</span><b>{formatRub(amount.docsFee)} ₽</b></div>
            <div><span>Маркетплейсы</span><b>{formatRub(amount.marketplaceFee)} ₽</b></div>
          </div>
        </div>
        <div><p className="calc-notice">ДЕМО-ОЦЕНКА. Не является публичной офертой, коммерческим предложением или подтверждённым тарифом. Итоговая стоимость может зависеть от состава работ и требует согласования.</p><span className="demo-badge">Все ставки — демо</span></div>
      </aside>
    </div>
  );
}

function HomePage() {
  return <>
    <Metadata title="СибБухКонсалт 55 — бухгалтерское сопровождение · демо" description="Демонстрационный сайт бухгалтерского сопровождения и налогового консультирования для ИП и ООО в Омске. Тарифы и сведения не подтверждены." />
    <section className="hero">
      <div className="container hero-grid">
        <div className="hero-copy-block">
          <div className="eyebrow">Бухгалтерия для дела · Омск</div><DemoLabel />
          <h1>Порядок в цифрах.<br /><em>Опора</em> в решениях.</h1>
          <p className="hero-copy">Бухгалтерское сопровождение и налоговые консультации для ИП и ООО. Демонстрационный образ сервиса: аккуратно, прозрачно, без лишнего шума.</p>
          <div className="hero-actions"><a href="#calculator" className="btn-primary" data-testid="link-hero-calculator">Рассчитать стоимость <ArrowDownRight size={16} /></a><Link href="/services" className="btn-secondary" data-testid="link-hero-services">Посмотреть услуги <ArrowRight size={15} /></Link></div>
          <div className="hero-footnote">Материалы, расценки и сведения на сайте не подтверждены и показаны для презентации.</div>
        </div>
        <div className="hero-visual" aria-label="Графическая иллюстрация бухгалтерского учёта">
          <div className="orbital"><div className="ledger-card"><div className="ledger-top"><span>СЧЁТ / 01</span><span>●</span></div><div className="ledger-number">₽ 284 650</div><div className="ledger-label">оборот под контролем</div><div className="ledger-rule" /><div className="ledger-bottom"><span>СВОДКА · ДЕМО</span><span className="ledger-bars"><i style={{ height: 12 }} /><i style={{ height: 18 }} /><i style={{ height: 15 }} /><i style={{ height: 26 }} /><i style={{ height: 21 }} /><i style={{ height: 25 }} /></span></div></div></div>
          <div className="floating-note note-a"><strong>НАЛОГОВЫЙ КАЛЕНДАРЬ</strong>сроки и документы</div><div className="floating-note note-b"><strong>+ ДЕМО</strong>без выдуманных обещаний</div>
        </div>
      </div>
    </section>
    <section className="trust-strip"><div className="container trust-inner">
      <div className="trust-item"><ShieldCheck size={19} /><span><b>Аккуратный процесс</b>Демо-концепция сервиса</span></div>
      <div className="trust-item"><BookOpenCheck size={19} /><span><b>Учёт без суеты</b>Для ИП и ООО</span></div>
      <div className="trust-item"><FileCheck2 size={19} /><span><b>Понятная передача</b>Прозрачные шаги</span></div>
      <div className="trust-item"><BadgeCheck size={19} /><span><b>Демо-контент</b>Проверка перед запуском</span></div>
    </div></section>
    <section className="section"><div className="container">
      <div className="section-head"><div><div className="eyebrow">Что можно поручить</div><h2>Финансовый порядок<br />для повседневной работы</h2></div><p>Состав работ задаётся вместе с бизнесом: от первичной настройки до регулярного учёта. Здесь — демонстрация направлений, не публичное обещание услуги.</p></div>
      <div className="service-list">
        {[
          ['01','Бухгалтерское сопровождение','Учёт операций, отчётность и текущие вопросы в одном понятном процессе.'],
          ['02','Налоговое консультирование','Разбор режима налогообложения и календаря обязательств.'],
          ['03','Восстановление учёта','Последовательная сверка документов и данных за выбранный период.'],
          ['04','Экспресс-аудит 1С','Проверка структуры базы и списка вопросов для дальнейшей работы.'],
        ].map(([n,title,desc])=><div className="service-row" key={n}><span className="service-index">{n}</span><span className="service-name">{title}</span><span className="service-desc">{desc}</span><Link href="/services" className="text-link" data-testid={`link-home-service-${n}`}>Подробнее <ArrowRight size={14}/></Link></div>)}
      </div>
    </div></section>
    <section className="section section-tinted"><div className="container">
      <div className="section-head"><div><div className="eyebrow">Оценка без обязательств</div><h2>Начните с параметров<br />вашего бизнеса</h2></div><p>Калькулятор помогает увидеть логику демо-расчёта. Он не заменяет согласование состава работ и коммерческого предложения.</p></div>
      <CalculatorForm />
    </div></section>
    <section className="section"><div className="container"><div className="section-head"><div><div className="eyebrow">Как устроено</div><h2>Понятная работа.<br />С первого шага.</h2></div><Link href="/about" className="text-link" data-testid="link-home-about">О процессе и команде <ArrowRight size={15}/></Link></div>
      <div className="scenario-grid">
        {[['01','Сверяем контекст','Форма бизнеса, режим, текущий порядок и точки неопределённости.'],['02','Фиксируем границы','Согласуем состав работ, доступы, сроки и удобный формат связи.'],['03','Ведём процесс','Держим задачи и запросы документов в одном ясном ритме.']].map(([num,title,copy])=><article className="scenario" data-number={num} key={num}><span className="demo-badge">Модель процесса</span><h3>{title}</h3><p>{copy}</p></article>)}
      </div>
    </div></section>
    <section className="section section-tinted"><div className="container" style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:25,flexWrap:'wrap'}}><div><div className="eyebrow">Следующий шаг</div><h2 style={{font:'800 32px/1.15 var(--app-font-serif)',letterSpacing:'-.05em',margin:'13px 0 7px'}}>Обсудить задачу по делу</h2><p style={{color:'#73798a',fontSize:13,margin:0}}>Отправьте заявку на экспресс-аудит 1С — это демонстрационная форма запроса.</p></div><Link href="/contacts" className="btn-primary" data-testid="link-home-contacts">Запросить аудит <ArrowRight size={15}/></Link></div></section>
  </>;
}

const packages = [
  { title: 'Старт', price: '3 500', desc: 'Демо-пакет для простого ритма операций.', features: ['Базовый учёт операций', 'Календарь ближайших задач', 'Ответы на текущие вопросы'] },
  { title: 'Баланс', price: '5 900', desc: 'Больше документов — больше системности.', features: ['Регулярное отражение операций', 'Подготовка отчётности', 'Сверка ключевых показателей'], featured: true },
  { title: 'Команда', price: '12 900', desc: 'Для бизнеса с сотрудниками и регулярными процессами.', features: ['Учёт зарплатных событий', 'Отчётность и контроль сроков', 'Сопровождение текущих вопросов'] },
  { title: 'Контур', price: '24 900', desc: 'Расширенная модель взаимодействия для ООО.', features: ['Расширенный учётный контур', 'Плановые сверки и разборы', 'Согласованный формат связи'] },
];
const oneOffs = [
  ['Восстановление расчётного счёта по 115-ФЗ','Разбор запрошенных документов и подготовка следующего шага.','от 12 000 ₽'],
  ['Восстановление бухгалтерского учёта','Сверка исходных документов и выбранного периода.','от 25 000 ₽'],
  ['Регистрация ООО или ИП','Демонстрационная услуга подготовки к регистрации.','от 6 000 ₽'],
  ['Сверка расчётов с налоговой','Список расхождений и план их проверки.','от 5 000 ₽'],
];
function ServicesPage() {
  return <>
    <Metadata title="Услуги и тарифы — СибБухКонсалт 55 · ДЕМО" description="Демонстрационные пакеты бухгалтерского сопровождения и разовые услуги для ИП и ООО. Цены и состав не являются реальными предложениями." />
    <PageIntro eyebrow="Услуги и формат работы" title="Понятный состав. Ясная стоимость." description="Демонстрационная витрина пакетов для ИП и ООО. Реальный состав и стоимость услуг должны быть подтверждены до публикации." note="Все цены и описания услуг — ДЕМО. Это не оферта и не подтверждённый прайс." />
    <section className="section"><div className="container"><div className="section-head"><div><div className="eyebrow">Пакетное сопровождение</div><h2>Выберите отправную точку</h2></div><p>Пакеты показаны как демонстрационный сценарий. Фактический объём работ и стоимость не подтверждены.</p></div>
      <div className="package-grid">{packages.map((item, index)=><article className={`package ${item.featured ? 'featured' : ''}`} key={item.title} data-testid={`card-package-${index+1}`}><DemoLabel/><h3>{item.title}</h3><p>{item.desc}</p><div className="package-price tabular">{item.price} ₽<small> / мес.</small></div><ul>{item.features.map((feature)=><li key={feature}><Check size={13}/>{feature}</li>)}</ul><Link href="/contacts" className={item.featured ? 'btn-primary' : 'btn-secondary'} data-testid={`link-package-${index+1}`}>Обсудить пакет <ArrowRight size={14}/></Link></article>)}</div>
      <p className="scenario-disclaimer"><strong>ДЕМО:</strong> ставки 3 500 ₽, 5 900 ₽, 12 900 ₽ и 24 900 ₽ в месяц демонстрационные, не подтверждены владельцем бизнеса и не являются публичной офертой.</p>
    </div></section>
    <section className="section section-tinted"><div className="container"><div className="section-head"><div><div className="eyebrow">Точечные задачи</div><h2>Разовые услуги</h2></div><p>Ориентиры ниже представлены только для демонстрации структуры каталога.</p></div><div className="oneoff-grid">{oneOffs.map(([title,desc,price], index)=><article className="oneoff" key={title} data-testid={`card-oneoff-${index+1}`}><div><h3>{title}</h3><p>{desc}</p><span className="demo-badge" style={{marginTop:10}}>ДЕМО</span></div><div className="oneoff-price">{price}</div></article>)}</div><p className="scenario-disclaimer">Все цены разовых услуг — ДЕМО: 115-ФЗ от 12 000 ₽, восстановление учёта от 25 000 ₽, регистрация ООО/ИП от 6 000 ₽, сверка с налоговой от 5 000 ₽.</p></div></section>
    <section className="section"><div className="container" style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:24,flexWrap:'wrap'}}><div><div className="eyebrow">Не уверены с объёмом?</div><h2 style={{font:'800 31px var(--app-font-serif)',letterSpacing:'-.05em',margin:'12px 0'}}>Соберите оценку по своим вводным</h2></div><Link href="/#calculator" className="btn-primary" data-testid="link-services-calculator">Открыть калькулятор <Calculator size={15}/></Link></div></section>
  </>;
}

const scenarios = [
  { type: 'ИП · розница', title: 'Небольшая торговая точка', intro: 'Иллюстративный сценарий предпринимателя с ежедневной выручкой и регулярными закупками.', tags: ['ИП', 'УСН · демонстрация', 'Документы каждый день'], outcome: 'Демо-фокус: связать первичные документы, контроль поступлений и понятный налоговый календарь.' },
  { type: 'ООО · услуги', title: 'Команда проектных услуг', intro: 'Пример условного ООО, где важно аккуратно сводить акты, расходы и работу с сотрудниками.', tags: ['ООО', 'Сотрудники', 'Акты и расходы'], outcome: 'Демо-фокус: договориться о ритме передачи актов и вести единый список вопросов по учёту.' },
  { type: 'ИП · e-commerce', title: 'Продажи на маркетплейсах', intro: 'Условный продавец с несколькими каналами и разными отчётами площадок.', tags: ['ИП', 'WB / Ozon', 'Сверка отчётов'], outcome: 'Демо-фокус: сопоставить отчёты площадки, выплаты и возвраты перед формированием учётной картины.' },
];
function CasesPage() {
  return <>
    <Metadata title="Примеры задач — СибБухКонсалт 55 · демонстрация" description="Три иллюстративных сценария бизнеса в Омске. Это не клиентские кейсы и не подтверждённые результаты." />
    <PageIntro eyebrow="Иллюстративные сценарии" title="Разные процессы — один принцип порядка." description="Три условных бизнес-ситуации помогают показать, как может выглядеть структурный подход к учёту." note="Это сценарии для презентации, а не истории клиентов. Имена, результаты, цифры и отзывы не используются." />
    <section className="section"><div className="container"><div className="section-head"><div><div className="eyebrow">Омск · бизнес-сценарии</div><h2>Примеры задач, а не обещаний</h2></div><p>Каждый сценарий — демонстрационная модель возможного рабочего контекста. Он не описывает реального заказчика или результат.</p></div>
      <div className="scenario-grid">{scenarios.map((item,index)=><article className="scenario" data-number={`0${index+1}`} key={item.title} data-testid={`card-scenario-${index+1}`}><span className="demo-badge">{item.type} · ДЕМО</span><h3>{item.title}</h3><p>{item.intro}</p><div className="scenario-meta">{item.tags.map((tag)=><span key={tag}>{tag}</span>)}</div><p className="scenario-outcome"><strong>Возможный фокус:</strong> {item.outcome.replace('Демо-фокус: ','')}</p></article>)}</div>
      <div className="scenario-disclaimer"><strong>Важно:</strong> ни один пример не является клиентским кейсом, отзывом, подтверждённым налоговым результатом или гарантией. Сценарии придуманы только для демонстрации презентационного сайта.</div>
    </div></section>
    <section className="section section-tinted"><div className="container about-grid"><div className="about-copy"><div className="eyebrow">Ваша ситуация уникальна</div><h2>Сначала понять процессы. Потом предложить формат.</h2><p>Налоговый режим, документы, люди и каналы продаж меняют структуру учёта. Поэтому пример — только точка разговора, а не готовый вывод для бизнеса.</p><Link href="/contacts" className="btn-primary" data-testid="link-cases-audit">Запросить экспресс-аудит <ArrowRight size={15}/></Link></div><div className="guarantee-box"><span className="demo-badge">ДЕМО · принцип</span><h3>Без обещаний до разбора данных</h3><p>Не заявляем налоговую экономию, отсутствие претензий или гарантированный результат. Сначала проверяются факты и границы работ; любые реальные обязательства должны быть оформлены отдельно.</p></div></div></section>
  </>;
}

const demoTeam = [
  { initials: 'АБ', name: 'Анна Белова', role: 'Бухгалтер · ДЕМО', note: 'Демонстрационная роль. Опыт, образование и квалификация не подтверждены.' },
  { initials: 'МК', name: 'Мария Крылова', role: 'Налоговый консультант · ДЕМО', note: 'Демонстрационная роль. Экспертиза и профессиональные сведения не подтверждены.' },
  { initials: 'ИВ', name: 'Илья Воронцов', role: 'Специалист по 1С · ДЕМО', note: 'Демонстрационная роль. Сертификаты и стаж не подтверждены.' },
];
function AboutPage() {
  return <>
    <Metadata title="О компании — СибБухКонсалт 55 · демонстрация" description="Демонстрационная команда, концепция гарантий и передача дел для презентации. Персональные данные и квалификация не подтверждены." />
    <PageIntro eyebrow="О подходе" title="Спокойствие начинается с ясных договорённостей." description="Сайт показывает возможный характер и структуру бухгалтерского сервиса. Реальные сведения о компании пока не предоставлены." note="Команда, должности, профессиональные данные и все описания на странице демонстрационные." />
    <section className="section"><div className="container about-grid">
      <div className="about-copy"><div className="eyebrow">Рабочая философия</div><h2>Сначала порядок в процессе. Затем — уверенность в цифрах.</h2><p>Мы показываем модель взаимодействия, в которой у задач есть владелец, у документов — понятное место, а у вопроса — следующий шаг. Это концепция презентации, а не подтверждение фактических процессов бизнеса.</p><p>Никаких громких обещаний о налоговой экономии или гарантированном исходе. Только аккуратное изучение вводных и прозрачные границы работ.</p><span className="demo-badge">ДЕМО · описание подхода</span></div>
      <aside className="guarantee-box"><ShieldCheck size={23} color="#e39a39"/><span className="demo-badge">Концепция · не гарантия</span><h3>Ответственность должна быть конкретной</h3><p>Демонстрационный блок об ответственности. Страхование, юридические гарантии, лимиты, порядок возмещения и реальные обязательства не подтверждены. До публикации их следует проверить по документам и согласовать с владельцем бизнеса.</p><p><strong>Не является обещанием возместить ущерб или гарантией налогового результата.</strong></p></aside>
    </div></section>
    <section className="section section-tinted"><div className="container"><div className="section-head"><div><div className="eyebrow">Передача учёта</div><h2>Аккуратный переход без потери контекста</h2></div><p>Примерная схема при старте сотрудничества. Фактический порядок зависит от договора, инфраструктуры и доступов.</p></div>
      <div className="handover">
        {[['01','Знакомство с текущим учётом','Определяем форму бизнеса, налоговый режим, системы и перечень открытых вопросов.'],['02','Инвентаризация документов','Формируем согласованный список данных, периодов и исходных материалов.'],['03','Согласование рамок','Закрепляем объём услуг, сроки, ответственных и защищённый порядок передачи доступов.'],['04','Передача и запуск','Фиксируем стартовую точку, ритм документов и способ задавать вопросы.']].map(([num,title,desc])=><div className="handover-step" key={num} data-testid={`step-handover-${num}`}><span className="step-num">{num}</span><div><h3>{title}</h3><p>{desc}</p></div></div>)}
      </div>
      <p className="scenario-disclaimer">Этапы — демонстрационная модель. Реальные процедуры защиты данных, передача базы 1С и соглашения должны быть подтверждены до запуска сайта.</p>
    </div></section>
    <section className="section"><div className="container"><div className="section-head"><div><div className="eyebrow">Люди за процессом</div><h2>Демонстрационная команда</h2></div><p>Имена и роли ниже придуманы для макета. Квалификация, опыт, сертификаты и наличие этих специалистов не подтверждены.</p></div><div className="team-grid">{demoTeam.map((person,index)=><article className="team-card" key={person.name} data-testid={`card-team-${index+1}`}><div className="team-avatar" aria-hidden="true">{person.initials}</div><span className="demo-badge">ДЕМО</span><h3 style={{marginTop:14}}>{person.name}</h3><p style={{color:'#9f5a06',marginBottom:8}}>{person.role}</p><p>{person.note}</p></article>)}</div></div></section>
  </>;
}

function ContactsPage({ config, configLoading, configError }: PageProps) {
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [validation, setValidation] = useState('');
  const lead = useSendAccountingLead();
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidation('');
    if (contact.trim().length < 3) { setValidation('Укажите телефон, email или другой способ связи.'); return; }
    if (message.trim().length < 5) { setValidation('Коротко опишите, что нужно проверить в 1С (от 5 символов).'); return; }
    if (!consent) { setValidation('Подтвердите согласие на обработку персональных данных.'); return; }
    lead.mutate({ data: { kind: 'audit', name: name.trim() || undefined, contact: contact.trim(), message: message.trim(), consent: true, website } });
  };
  return <>
    <Metadata title="Контакты и аудит 1С — СибБухКонсалт 55 · ДЕМО" description="Демонстрационная форма запроса экспресс-аудита 1С. Контакты появятся после настройки публичной конфигурации." />
    <PageIntro eyebrow="Связаться" title="Начните с короткого разбора 1С." description="Опишите вопрос — запрос будет передан через защищённую форму. Контактные данные на странице выводятся только из настроенной публичной конфигурации." note="ДЕМО: форма работает через API. Передайте реальные контакты компании и подтвердите тексты перед запуском." />
    <section className="section"><div className="container contact-layout">
      <aside className="contact-panel"><span className="demo-badge">Публичные контакты</span><h2>На связи — по подтверждённым каналам</h2><p>Здесь показываются только значения, настроенные владельцем сайта. Демонстрационные телефон и адрес не подставляются.</p>
        {configLoading && <div className="loading-skeleton" style={{margin:'20px 0'}} data-testid="skeleton-contact-config" />}
        {configError && <div className="form-error" role="status" data-testid="status-contact-config-error">Не удалось загрузить контакты. Попробуйте позднее.</div>}
        {!configLoading && !configError && !config?.phone && !config?.email && !config?.maxUrl && !config?.address && !config?.officeHours && <p className="contact-empty" data-testid="text-no-configured-contacts">Публичные контакты ещё не настроены.</p>}
        <ContactValue label="Телефон" value={config?.phone} kind="phone" />
        <ContactValue label="Электронная почта" value={config?.email} kind="email" />
        <ContactValue label="MAX" value={config?.maxUrl} kind="max" />
        <ContactValue label="Адрес офиса" value={config?.address} kind="address" />
        <ContactValue label="Часы работы" value={config?.officeHours} kind="hours" />
        <div className="contact-item"><FileSearch size={17}/><div><small>Запрос на экспресс-аудит</small>Ответ после получения заявки</div></div>
      </aside>
      <form className="audit-form" onSubmit={onSubmit} noValidate data-testid="form-audit-request">
        <span className="demo-badge">ДЕМО · форма заявки</span><h2>Запросить экспресс-аудит 1С</h2><p>Расскажите о системе и вопросе, который хотите прояснить. Это форма запроса, а не подтверждение оказания услуги.</p>
        <div className="form-grid">
          <div className="field"><label htmlFor="audit-name">Имя</label><input id="audit-name" value={name} maxLength={120} placeholder="Как к вам обращаться" data-testid="input-audit-name" onChange={(event)=>setName(event.target.value)}/></div>
          <div className="field"><label htmlFor="audit-contact">Телефон или email *</label><input id="audit-contact" required value={contact} maxLength={250} placeholder="Удобный контакт" data-testid="input-audit-contact" onChange={(event)=>setContact(event.target.value)}/></div>
          <div className="field wide"><label htmlFor="audit-message">Что проверить в 1С? *</label><textarea id="audit-message" rows={5} maxLength={4000} value={message} placeholder="Например: давно не сверяли остатки, появились расхождения в отчётах…" data-testid="input-audit-message" onChange={(event)=>setMessage(event.target.value)}/></div>
          <label className="checkline wide"><input type="checkbox" checked={consent} data-testid="checkbox-audit-consent" onChange={(event)=>setConsent(event.target.checked)}/>Согласен(на) на обработку персональных данных для ответа на заявку. *</label>
          <input className="honeypot" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={(event)=>setWebsite(event.target.value)} data-testid="input-audit-website"/>
          {validation && <div className="form-error wide" role="alert" data-testid="status-audit-validation">{validation}</div>}
          <div className="wide"><LeadStatus error={lead.error} success={lead.isSuccess}/></div>
          <div className="wide"><button className="btn-primary" type="submit" disabled={lead.isPending} data-testid="button-submit-audit">{lead.isPending ? 'Отправляем запрос…' : <>Отправить запрос <ArrowRight size={15}/></>}</button></div>
        </div>
        <p style={{fontSize:10,margin:'18px 0 0'}}>Не указывайте пароли, ключи электронной подписи или иные секреты в сообщении.</p>
      </form>
    </div></section>
    <section className="section section-tinted"><div className="container" style={{display:'flex',gap:20,alignItems:'flex-start'}}><Sparkles size={20} color="#D97706"/><div><h2 style={{font:'700 20px var(--app-font-serif)',margin:'0 0 8px'}}>Что происходит после отправки</h2><p style={{color:'#6f7585',fontSize:12,lineHeight:1.7,maxWidth:730,margin:0}}>Заявка передаётся через API и при успешном ответе подтверждается на этой странице. Конкретный срок ответа и порядок дальнейшей работы не обещаются в демонстрационном макете.</p></div></div></section>
  </>;
}

function NotFoundPage() {
  return <><Metadata title="Страница не найдена — СибБухКонсалт 55 · ДЕМО" description="Запрашиваемая страница не найдена."/><div className="not-found"><div><span className="demo-badge">ДЕМО</span><h1>404</h1><p>Такой страницы в макете нет.</p><Link href="/" className="btn-primary" data-testid="link-not-found-home">На главную <ArrowRight size={15}/></Link></div></div></>;
}

function Router() {
  const { data: config, isLoading, isError } = useGetAccountingConfig({
    query: { queryKey: getGetAccountingConfigQueryKey() },
  });
  return (
    <RoutedErrorBoundary>
      <Shell config={config} configLoading={isLoading} configError={isError}>
        <Switch>
          <Route path="/" component={HomePage} />
          <Route path="/services" component={ServicesPage} />
          <Route path="/cases" component={CasesPage} />
          <Route path="/about" component={AboutPage} />
          <Route path="/contacts"><ContactsPage config={config} configLoading={isLoading} configError={isError} /></Route>
          <Route component={NotFoundPage} />
        </Switch>
      </Shell>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
