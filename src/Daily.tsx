import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Mail, Gift, FolderLock, Heart, Disc3 } from "lucide-react";
import { db } from "./core";
import {
  letters,
  titles,
  powers,
  gifts,
  tracks,
  jokes,
  evidence,
  labels,
} from "./content";
import { portrait } from "./art";
export function Media({ src, type }: { src: string; type: string }) {
  const [fail, set] = useState(false);
  const props = {
    src,
    muted: !!db.get("muted"),
    onVolumeChange: (e: React.SyntheticEvent<HTMLMediaElement>) =>
      db.set("muted", Number(e.currentTarget.muted)),
    onError: () => set(true),
  };
  return fail ? (
    <p>Не удалось загрузить файл</p>
  ) : type === "audio" ? (
    <audio controls {...props} />
  ) : type === "video" ? (
    <video controls playsInline {...props} />
  ) : (
    <img alt="Иллюстрация" src={src} onError={props.onError} />
  );
}
export function Daily({ d, i }: { d: number; i: number }) {
  const key = "daily" + d + i;
  const [choice, set] = useState(db.get(key) <= 3 ? db.get(key) : 0);
  const [open, show] = useState(
    i === 3 || (i === 1 && !!choice) || (i === 2 && !!choice),
  );
  useEffect(() => {
    if (i === 3) db.set(key, 1);
  }, [i, key]);
  function reveal(n: number) {
    db.set(key, n);
    set(n);
    show(true);
  }
  const Icon = [Mail, Heart, Gift, Disc3, Heart, FolderLock][i],
    g = gifts[d],
    t = tracks[d];
  return (
    <section>
      <h2>{labels[i]}</h2>
      {i === 4 && <p>{jokes[d][0]}</p>}
      {i === 5 && (
        <small>
          Дело №1368 • {d === 6 ? "Окончательный вердикт" : `Аргумент защиты №0${d + 1}`}
        </small>
      )}
      {!open ? (
        i === 1 ? (
          <>
            <p>Выбери одну карту на весь день</p>
            <div className="row">
              {[1, 2, 3].map((n) => (
                <button
                  className="card"
                  aria-label={`Карта ${n}`}
                  key={n}
                  onClick={() => reveal(n)}
                >
                  ✧
                </button>
              ))}
            </div>
          </>
        ) : (
          <button className={"seal seal" + i} onClick={() => reveal(1)}>
            <Icon size={88} strokeWidth={1} />
            {
              [
                "Вскрыть письмо",
                "",
                "Снять ленту",
                "",
                "Показать концовку",
                "Рассекретить",
              ][i]
            }
          </button>
        )
      ) : (
        <motion.article
          initial={{ y: i === 2 ? 80 : 0, rotateX: 80, scale: 0.7, opacity: 0 }}
          animate={{ y: 0, rotateX: 0, scale: 1, opacity: 1 }}
          transition={{ duration: 0.48 }}
        >
          {i === 0 ? (
            <>
              <span style={{ whiteSpace: "pre-line" }}>{letters[d]}</span>
              {d === 4 && <h3>Твой раскаявшийся инквизитор.</h3>}
              {d === 6 && <h3>Печенег. ❤️</h3>}
            </>
          ) : i === 1 ? (
            <>
              <img
                className="identity"
                alt=""
                src={portrait(d + 1, choice)}
                onError={(event) => {
                  event.currentTarget.hidden = true;
                }}
              />
              <h3>{titles[d][choice - 1]}</h3>
              {powers[d][choice - 1]}
            </>
          ) : i === 2 ? (
            <>
              <h3>
                {
                  {
                    coupon: "Купон",
                    license: "Особый документ",
                    card: "Открытка",
                    text: "Секрет",
                    image: "Фото",
                    audio: "Голосовое",
                    video: "Видео",
                  }[g.kind]
                }
              </h3>
              {"src" in g && <Media type={g.kind} src={g.src} />}
              {g.text}
            </>
          ) : i === 3 ? (
            <>
              {t.cover ? (
                <Media src={t.cover} type="image" />
              ) : (
                <Disc3 size={84} />
              )}
              <h3>
                {t.title} · {t.artist}
              </h3>
              <p>{t.note}</p>
              <a target="_blank" rel="noopener noreferrer" href={t.url}>
                Слушать в Яндекс Музыке
              </a>
            </>
          ) : i === 4 ? (
            jokes[d][1]
          ) : (
            <>
              {evidence[d]}
              <p className="stamp">Рассекречено</p>
            </>
          )}
        </motion.article>
      )}
    </section>
  );
}
