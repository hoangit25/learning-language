import { Link } from 'react-router-dom';

import { Card } from '../components/ui/Card';
import { buttonClassName } from '../components/ui/buttonStyles';

interface LanguageSummary {
  code: string;
  name: string;
  framework: string;
  description: string;
}

interface Pillar {
  title: string;
  description: string;
}

/**
 * Presentation copy only. Frameworks and language names come from PRD.md sections 1 and 4.
 * Published courses, levels and entitlements are served by the API in Phase 4 (P4-01/P4-02).
 */
const LANGUAGES: LanguageSummary[] = [
  {
    code: 'en',
    name: 'Tiếng Anh',
    framework: 'CEFR A1 – C2',
    description:
      'Luyện bốn kỹ năng theo từng bậc năng lực, chú trọng ngữ pháp và từ vựng học thuật.',
  },
  {
    code: 'ja',
    name: 'Tiếng Nhật',
    framework: 'JLPT N5 – N1',
    description: 'Học chữ Kanji, mẫu câu và đọc hiểu theo từng cấp độ JLPT.',
  },
  {
    code: 'zh',
    name: 'Tiếng Trung',
    framework: 'HSK',
    description: 'Luyện phát âm, chữ Hán và mẫu câu theo khung HSK hiện hành.',
  },
  {
    code: 'ko',
    name: 'Tiếng Hàn',
    framework: 'TOPIK I – II',
    description: 'Xây dựng nền tảng ngữ pháp và kỹ năng thi theo từng cấp TOPIK.',
  },
];

const PILLARS: Pillar[] = [
  {
    title: 'Lộ trình có cấu trúc',
    description: 'Khoá học chia theo ngôn ngữ, khung năng lực, chủ đề và mục tiêu học tập rõ ràng.',
  },
  {
    title: 'Bài tập và đánh giá',
    description: 'Nhiều dạng bài tập kèm bài kiểm tra, lưu lại lịch sử làm bài theo từng lần nộp.',
  },
  {
    title: 'Trợ lý học tập AI',
    description: 'Giải thích ngữ pháp, từ vựng và luyện tập thêm theo hạn mức của gói bạn chọn.',
  },
];

export function HomePage() {
  return (
    <>
      <section className="border-b border-slate-200 bg-surface">
        <div className="container-page py-16 sm:py-24">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary-700">
            Nền tảng học ngoại ngữ
          </p>
          <h1 className="mt-3 max-w-3xl text-3xl sm:text-4xl">
            Học ngoại ngữ theo chuẩn học thuật
          </h1>
          <p className="mt-4 max-w-2xl text-base text-ink-muted">
            Lộ trình học rõ ràng theo khung năng lực, bài học có cấu trúc, bài tập và đánh giá theo
            từng cấp độ.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/courses" className={buttonClassName('primary', 'lg')}>
              Xem khoá học
            </Link>
            <a href="#ngon-ngu" className={buttonClassName('secondary', 'lg')}>
              Bốn ngôn ngữ
            </a>
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        <h2 className="text-2xl">Vì sao chọn Polyglot Academy</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PILLARS.map((pillar) => (
            <Card key={pillar.title}>
              <h3 className="text-lg">{pillar.title}</h3>
              <p className="mt-2 text-sm text-ink-muted">{pillar.description}</p>
            </Card>
          ))}
        </div>
      </section>

      <section id="ngon-ngu" className="container-page scroll-mt-20 pb-16">
        <h2 className="text-2xl">Bốn ngôn ngữ, bốn khung năng lực</h2>
        <p className="mt-2 max-w-2xl text-sm text-ink-muted">
          Mỗi ngôn ngữ sử dụng khung năng lực riêng; không quy đổi trực tiếp giữa các khung.
        </p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {LANGUAGES.map((language) => (
            <li key={language.code}>
              <Card className="h-full">
                <p className="text-xs font-semibold uppercase tracking-wide text-primary-700">
                  {language.framework}
                </p>
                <h3 className="mt-1 text-lg">{language.name}</h3>
                <p className="mt-2 text-sm text-ink-muted">{language.description}</p>
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
