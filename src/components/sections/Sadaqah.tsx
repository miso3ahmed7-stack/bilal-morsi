import { charities, hadith } from "@/config/memorial";
import { Icon } from "../ui/Icon";

export function Sadaqah() {
  return (
    <section id="sadaqah" className="band bg-ivory py-28 text-ink lg:py-36">
      <div className="wrap grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div>
          <h2 className="text-[clamp(2.4rem,5vw,4rem)] text-emerald">صدقة جارية عن بلال</h2>
          <blockquote className="mt-6 font-amiri text-[clamp(1.4rem,2.3vw,1.95rem)] leading-[2.1]">{hadith.text}</blockquote>
          <p className="mt-2 text-gold-ink">{hadith.source}</p>
        </div>
        <div>
          <p className="text-lg">تصدّق عنه مباشرة لدى إحدى هذه الجمعيات، وانوِ الثواب له:</p>
          <ul className="mt-4 border-t border-gold-ink/35">
            {charities.map((c) => (
              <li key={c.url} className="border-b border-gold-ink/35">
                <a
                  href={c.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-4 py-5 transition-colors hover:text-emerald"
                >
                  <span>
                    <span className="block font-amiri text-2xl font-bold">{c.name}</span>
                    <span className="text-ink/80">{c.about}</span>
                  </span>
                  <span className="flex items-center gap-2 text-gold-ink group-hover:text-emerald">
                    <span className="hidden sm:inline">افتح الموقع</span>
                    <Icon name="external" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-ink/75">الجمعيات مستقلة، وهذا الموقع لا يستقبل أي تبرعات.</p>
        </div>
      </div>
    </section>
  );
}
