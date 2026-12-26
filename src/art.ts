export const portrait = (day: number, choice: number) =>
  `${import.meta.env.BASE_URL}assets/identities/${day}-${choice}.webp`;
export const puzzles = Array.from(
  { length: 7 },
  (_, i) => import.meta.env.BASE_URL + "assets/puzzles/" + (i + 1) + ".jpg",
);
export const cards = [
  import.meta.env.BASE_URL + "assets/memory/1.jpg",
  import.meta.env.BASE_URL + "assets/memory/2.jpg",
  import.meta.env.BASE_URL + "assets/memory/3.jpg",
  import.meta.env.BASE_URL + "assets/memory/4.jpg",
  import.meta.env.BASE_URL + "assets/memory/5.jpg",
  import.meta.env.BASE_URL + "assets/memory/6.jpg",
  import.meta.env.BASE_URL + "assets/memory/7.jpg",
  import.meta.env.BASE_URL + "assets/memory/8.jpg",
];
